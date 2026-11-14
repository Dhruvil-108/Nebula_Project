from typing import Any

from app.core.gateway import run_task
from app.engines.anomaly import detect_inventory_anomalies
from app.engines.forecasting import calculate_demand_forecast
from app.engines.scoring import calculate_supplier_scorecard
from app.modules.expenses.ocr_reader import extract_receipt_text_from_payload
from app.modules.inventory.fallbacks import (
    fallback_demand_forecast,
    fallback_doc_ocr,
    fallback_inventory_copilot,
    fallback_requisition_builder,
    fallback_stock_anomaly,
    fallback_supplier_score,
)
from app.schemas.common import Meta, TenantContext
from app.schemas.inventory import (
    DemandForecastOutput,
    DemandForecastPayload,
    DocOcrOutput,
    DocOcrPayload,
    InventoryCopilotOutput,
    InventoryCopilotPayload,
    RequisitionBuilderOutput,
    RequisitionBuilderPayload,
    StockAnomalyOutput,
    StockAnomalyPayload,
    SupplierScoreOutput,
    SupplierScorePayload,
)


async def forecast_demand(
    tenant: TenantContext, payload: DemandForecastPayload
) -> tuple[DemandForecastOutput, Meta]:
    """Forecast item demand using statistical run-rates and Exponential Smoothing."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_demand_forecast(DemandForecastPayload(**p), tenant_today=tenant.today)
        return res.model_dump()

    def _business_validator(result: dict[str, Any], raw_input: dict[str, Any]) -> dict[str, Any]:
        # Rule 1: Code computes run-rate, days of supply, and reorder point; LLM narrates
        computed = calculate_demand_forecast(
            consumption_series=raw_input.get("consumptionSeries", []),
            current_stock=float(raw_input.get("onHandStock", 0.0)),
            lead_time_days=int(raw_input.get("leadTimeDays", 14)),
            lookback_days=int(raw_input.get("lookbackDays", 60)),
            standard_cost=float(raw_input.get("standardCost", 0.0)),
            tenant_today=tenant.today,
        )
        result["dailyRunRate"] = computed["dailyRunRate"]
        result["daysOfSupply"] = computed["daysOfSupply"]
        result["reorderQuantity"] = float(computed.get("recommendedOrderQty", computed.get("reorderQuantity", 10.0)))
        result["reorderPoint"] = float(computed.get("reorderPoint", computed.get("statisticalSafetyStock", 5.0) * 2.0))
        result["safetyStock"] = float(computed.get("statisticalSafetyStock", 5.0))
        result["isStockoutRisk"] = computed["daysOfSupply"] <= int(raw_input.get("leadTimeDays", 14))
        result["modelUsed"] = computed.get("modelMethod", "exponential_smoothing")
        return result

    data_dict, meta = await run_task(
        task="demand_forecast",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=DemandForecastOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return DemandForecastOutput(**data_dict), meta


def build_requisition_from_forecast(
    _tenant: TenantContext, payload: RequisitionBuilderPayload
) -> tuple[RequisitionBuilderOutput, Meta]:
    """Pure deterministic purchase requisition compilation."""
    res = fallback_requisition_builder(payload)
    meta = Meta(
        provider="deterministic_engine",
        model="pricing_reconciliation",
        isFallback=False,
    )
    return res, meta


async def extract_doc_ocr(
    tenant: TenantContext, payload: DocOcrPayload
) -> tuple[DocOcrOutput, Meta]:
    """Extract PO/Challan document with RapidOCR and ground-verify totals (Rule 2)."""
    extracted_text = extract_receipt_text_from_payload(
        payload.documentBase64, payload.rawText, payload.mimeType
    )
    task_payload = payload.model_dump()
    task_payload["extractedText"] = extracted_text

    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_doc_ocr(DocOcrPayload(**p), extracted_text=extracted_text, tenant_today=tenant.today)
        return res.model_dump()

    def _business_validator(result: dict[str, Any], _raw_input: dict[str, Any]) -> dict[str, Any]:
        # Enforce Rule 2: Zero-fabrication on financial totals
        grand_total = float(result.get("grandTotal", 0.0))
        text = extracted_text.lower()
        is_grounded = (str(int(grand_total)) in text) if grand_total > 0 else False
        if not is_grounded:
            result["grandTotal"] = 0.0
            result["isGroundingVerified"] = False
            result["needsManualReview"] = True
            result["confidenceScore"] = 0.20
        else:
            result["isGroundingVerified"] = True
        return result

    data_dict, meta = await run_task(
        task="doc_ocr",
        tenant=tenant,
        payload=task_payload,
        output_schema=DocOcrOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return DocOcrOutput(**data_dict), meta


async def scan_stock_anomalies(
    tenant: TenantContext, payload: StockAnomalyPayload
) -> tuple[StockAnomalyOutput, Meta]:
    """Scan inventory items and transaction records for shrinkage and dead stock."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_stock_anomaly(StockAnomalyPayload(**p), tenant_today=tenant.today)
        return res.model_dump()

    def _business_validator(result: dict[str, Any], raw_input: dict[str, Any]) -> dict[str, Any]:
        # Rule 1: Code computes statistical anomalies
        computed = detect_inventory_anomalies(
            items=raw_input.get("items", []),
            ledgers=raw_input.get("ledgers", []),
            grns=raw_input.get("grns", []),
            tenant_today=tenant.today,
        )
        if not result.get("anomalies"):
            result["anomalies"] = computed
        result["scannedCount"] = len(raw_input.get("items", []))
        return result

    data_dict, meta = await run_task(
        task="stock_anomaly",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=StockAnomalyOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return StockAnomalyOutput(**data_dict), meta


async def score_supplier(
    tenant: TenantContext, payload: SupplierScorePayload
) -> tuple[SupplierScoreOutput, Meta]:
    """Calculate multi-dimensional supplier scorecard with deterministic quality and delivery metrics."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_supplier_score(SupplierScorePayload(**p))
        return res.model_dump()

    def _business_validator(result: dict[str, Any], raw_input: dict[str, Any]) -> dict[str, Any]:
        computed = calculate_supplier_scorecard(
            pos=raw_input.get("purchaseOrders", []),
            grns=raw_input.get("deliveries", []),
            invoices=raw_input.get("qualityInspections", []),
        )
        composite = int(computed.get("compositeScore", 80))
        result["compositeScore"] = composite
        if composite >= 85:
            result["grade"] = "A"
        elif composite >= 70:
            result["grade"] = "B"
        elif composite >= 55:
            result["grade"] = "C"
        else:
            result["grade"] = "D"

        vol = computed.get("volumeMetrics", {})
        total_deliv = vol.get("totalDeliveries", 0)
        on_time_count = vol.get("onTimeDeliveries", 0)
        result["onTimeDeliveryRate"] = round((on_time_count / total_deliv * 100.0) if total_deliv > 0 else 95.0, 1)
        result["qualityAcceptanceRate"] = round(float(vol.get("acceptanceRatePct", 98.0)), 1)
        return result

    data_dict, meta = await run_task(
        task="supplier_score",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=SupplierScoreOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return SupplierScoreOutput(**data_dict), meta


async def run_inventory_copilot(
    tenant: TenantContext, payload: InventoryCopilotPayload
) -> tuple[InventoryCopilotOutput, Meta]:
    """Natural language inventory assistant for stockout alerts, dead stock, and reorder advice."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_inventory_copilot(InventoryCopilotPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="inventory_copilot",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=InventoryCopilotOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return InventoryCopilotOutput(**data_dict), meta
