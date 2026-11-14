from typing import Any

from app.core.gateway import run_task
from app.engines.pricing import reconcile_receipt_amounts
from app.modules.expenses.fallbacks import (
    fallback_expense_nl_parse,
    fallback_receipt_ocr,
    fallback_spend_copilot,
)
from app.modules.expenses.ocr_reader import extract_receipt_text_from_payload
from app.schemas.common import Meta, TenantContext
from app.schemas.expenses import (
    ExpenseNlParseOutput,
    ExpenseNlParsePayload,
    ReceiptOcrOutput,
    ReceiptOcrPayload,
    SpendCopilotOutput,
    SpendCopilotPayload,
)


async def scan_receipt(
    tenant: TenantContext, payload: ReceiptOcrPayload
) -> tuple[ReceiptOcrOutput, Meta]:
    """Scan receipt image/PDF via RapidOCR, structure via Groq, and enforce Grounding Verification (Rule 2)."""
    # 1. Local OCR extraction via RapidOCR + PyMuPDF
    extracted_text = extract_receipt_text_from_payload(
        payload.receiptBase64, payload.rawText, payload.mimeType
    )

    # 2. Prepare payload for gateway
    task_payload = payload.model_dump()
    task_payload["extractedText"] = extracted_text

    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_receipt_ocr(ReceiptOcrPayload(**p), extracted_text=extracted_text, tenant_today=tenant.today)
        return res.model_dump()

    def _business_validator(result: dict[str, Any], _raw_input: dict[str, Any]) -> dict[str, Any]:
        # Non-negotiable Rule 2: Zero-fabrication on financial data.
        # Any amount/merchant the LLM returns must be verified to appear in the source text.
        extracted_data = result.get("extractedData", {})
        amt = float(extracted_data.get("amount", 0.0))
        text = extracted_text.lower()

        # Check grounding
        amt_int_str = str(int(amt)) if amt > 0 else "0"
        amt_float_str = f"{amt:.2f}"
        is_grounded = (amt > 0 and (amt_int_str in text or amt_float_str in text)) or amt == 0.0

        if not is_grounded:
            extracted_data["amount"] = 0.0
            extracted_data["isGroundingVerified"] = False
            extracted_data["needsManualReview"] = True
            extracted_data["confidence"] = 0.20
        else:
            extracted_data["isGroundingVerified"] = True

        # Non-negotiable Rule 1: Code computes money reconciliation
        line_items = extracted_data.get("lineItems", [])
        if line_items:
            tax = extracted_data.get("taxAmount", 0.0)
            is_reconciled, diff = reconcile_receipt_amounts(line_items, tax_amount=tax, grand_total=amt)
            extracted_data["isReconciled"] = is_reconciled
            if not is_reconciled and diff > 1.0:
                extracted_data["needsManualReview"] = True

        result["extractedData"] = extracted_data
        return result

    data_dict, meta = await run_task(
        task="receipt_ocr",
        tenant=tenant,
        payload=task_payload,
        output_schema=ReceiptOcrOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return ReceiptOcrOutput(**data_dict), meta


async def parse_nl_expense(
    tenant: TenantContext, payload: ExpenseNlParsePayload
) -> tuple[ExpenseNlParseOutput, Meta]:
    """Parse natural language expense description with tenant relative date resolution."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_expense_nl_parse(ExpenseNlParsePayload(**p), tenant_today=tenant.today)
        return res.model_dump()

    data_dict, meta = await run_task(
        task="expense_nl_parse",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=ExpenseNlParseOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return ExpenseNlParseOutput(**data_dict), meta


async def run_spend_copilot(
    tenant: TenantContext, payload: SpendCopilotPayload
) -> tuple[SpendCopilotOutput, Meta]:
    """Natural language spend assistant with multi-tenant budget and vendor analytics."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_spend_copilot(SpendCopilotPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="spend_copilot",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=SpendCopilotOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return SpendCopilotOutput(**data_dict), meta
