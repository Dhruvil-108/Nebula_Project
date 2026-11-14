import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.core.errors import RateLimitExceededError, TenantMissingError
from app.routers import analytics, crm, expenses, health, inventory, recruitment


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan context manager for startup and shutdown hooks."""
    settings = get_settings()
    # Startup validation
    print(f"🚀 Nebula HUB AI Microservice starting up in {settings.AI_MODE.upper()} mode...")
    print(f"   Model: {settings.GROQ_MODEL}")
    print(f"   Listening on: http://{settings.HOST}:{settings.PORT}")
    yield
    print("🛑 Nebula HUB AI Microservice shutting down...")


def create_app() -> FastAPI:
    """FastAPI application factory."""
    settings = get_settings()

    is_dev = settings.ENVIRONMENT == "development"

    app = FastAPI(
        title="Nebula HUB AI Microservice",
        version="1.0.0",
        description="High-performance AI Microservice for CRM, ATS, Expenses & Inventory powered by Groq gpt-oss-120b",
        docs_url="/docs" if is_dev else None,
        redoc_url="/redoc" if is_dev else None,
        openapi_url="/openapi.json" if is_dev else None,
        lifespan=lifespan,
    )

    # CORS configuration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Exception Handlers (RFC-7807 Problem Details) ──

    @app.exception_handler(RateLimitExceededError)
    async def rate_limit_handler(request: Request, exc: RateLimitExceededError):
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={
                "type": "https://api.nebulahub.internal/errors/rate-limit-exceeded",
                "title": "Rate Limit Exceeded",
                "status": 429,
                "detail": exc.message,
                "instance": str(request.url),
            },
            headers={"Retry-After": str(exc.retry_after)},
        )

    @app.exception_handler(TenantMissingError)
    async def tenant_missing_handler(request: Request, exc: TenantMissingError):
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={
                "type": "https://api.nebulahub.internal/errors/missing-tenant",
                "title": "Missing Tenant Context",
                "status": 400,
                "detail": exc.message,
                "instance": str(request.url),
            },
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        errors = [
            {"field": ".".join(str(loc) for loc in err["loc"]), "message": err["msg"]}
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "type": "https://api.nebulahub.internal/errors/validation-error",
                "title": "Request Validation Failed",
                "status": 422,
                "detail": "One or more payload fields failed schema validation.",
                "errors": errors,
                "instance": str(request.url),
            },
        )

    # ── Middleware: Request Latency & Cache Headers ──
    @app.middleware("http")
    async def add_process_time_header(request: Request, call_next):
        start_time = time.time()
        response = await call_next(request)
        process_time_ms = int((time.time() - start_time) * 1000)
        response.headers["X-Response-Time-Ms"] = str(process_time_ms)
        return response

    # ── Register Routers ──
    app.include_router(health.router)
    app.include_router(recruitment.router)
    app.include_router(crm.router)
    app.include_router(expenses.router)
    app.include_router(inventory.router)
    app.include_router(analytics.router)

    return app


app = create_app()

