import json
from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.deps import verify_internal_key
from app.modules.expenses import service
from app.schemas.common import BaseRequest, BaseResponse
from app.schemas.expenses import (
    ExpenseNlParseOutput,
    ExpenseNlParsePayload,
    ReceiptOcrOutput,
    ReceiptOcrPayload,
    SpendCopilotOutput,
    SpendCopilotPayload,
)

router = APIRouter(
    prefix="/v1/expenses",
    tags=["Expenses"],
    dependencies=[Depends(verify_internal_key)],
)


@router.post("/receipt-ocr", response_model=BaseResponse[ReceiptOcrOutput])
async def receipt_ocr_endpoint(
    req: BaseRequest[ReceiptOcrPayload],
) -> BaseResponse[ReceiptOcrOutput]:
    """Scan receipt image/PDF with RapidOCR and ground-verify financial data."""
    data, meta = await service.scan_receipt(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/nl-parse", response_model=BaseResponse[ExpenseNlParseOutput])
async def expense_nl_parse_endpoint(
    req: BaseRequest[ExpenseNlParsePayload],
) -> BaseResponse[ExpenseNlParseOutput]:
    """Parse natural language expense entry into structured fields with date resolution."""
    data, meta = await service.parse_nl_expense(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/copilot", response_model=BaseResponse[SpendCopilotOutput])
async def spend_copilot_endpoint(
    req: BaseRequest[SpendCopilotPayload],
) -> BaseResponse[SpendCopilotOutput]:
    """Query natural language Spend Copilot for vendor analytics, budget burn, and claims."""
    data, meta = await service.run_spend_copilot(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/copilot/stream")
async def spend_copilot_stream_endpoint(
    req: BaseRequest[SpendCopilotPayload],
) -> StreamingResponse:
    """Stream Spend Copilot answer via Server-Sent Events (SSE)."""
    data, meta = await service.run_spend_copilot(req.tenant, req.payload)

    async def event_generator() -> AsyncGenerator[str, None]:
        yield f"event: meta\ndata: {json.dumps(meta.model_dump())}\n\n"
        yield f"event: answer\ndata: {json.dumps({'text': data.answer})}\n\n"
        if data.data is not None:
            yield f"event: data\ndata: {json.dumps({'payload': data.data})}\n\n"
        yield f"event: followups\ndata: {json.dumps({'items': data.suggestedFollowUps})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
