import re
from datetime import date

from app.engines.dates import parse_tenant_today, resolve_relative_date
from app.engines.pricing import quantize_money, to_decimal
from app.schemas.expenses import (
    ExpenseNlParseOutput,
    ExpenseNlParsePayload,
    ExtractedReceiptData,
    ParsedExpenseData,
    ReceiptOcrOutput,
    ReceiptOcrPayload,
    SpendCopilotOutput,
    SpendCopilotPayload,
)


def fallback_receipt_ocr(
    payload: ReceiptOcrPayload,
    extracted_text: str = "",
    tenant_today: str | date | None = None,
) -> ReceiptOcrOutput:
    """Deterministic receipt extraction adhering strictly to Zero-Fabrication Rule 2."""
    ref_date = parse_tenant_today(tenant_today)
    text = extracted_text.strip() or (payload.rawText or "").strip()

    # Rule 2: Zero-fabrication on financial data.
    # If text is empty or extraction is unreliable, return amount: 0, needsManualReview: True.
    if not text:
        return ReceiptOcrOutput(
            extractedData=ExtractedReceiptData(
                merchant="Unreadable Receipt",
                expenseDate=ref_date.isoformat(),
                amount=0.0,
                taxAmount=0.0,
                currency="USD",
                description="Unable to extract legible text from receipt document.",
                suggestedCategory=payload.categoryNames[0] if payload.categoryNames else "General",
                confidence=0.10,
                isReconciled=False,
                needsManualReview=True,
                isGroundingVerified=False,
                lineItems=[],
            ),
            fileName=payload.fileName,
        )

    lines = [line.strip() for line in text.splitlines() if line.strip()]

    # 1. Merchant name heuristic (first clean line)
    merchant = "Vendor"
    for line in lines[:4]:
        if not re.search(r"\b(receipt|invoice|bill|tax|date|tel|phone|order)\b", line, re.IGNORECASE):
            if len(line) < 50:
                merchant = line
                break

    # 2. Amount Extraction (search for Grand Total first, then Total excluding Subtotal)
    amount = 0.0
    tax_amount = 0.0
    total_patterns = [
        r"(?:grand\s+total|total\s+amount|amount\s+due|balance\s+due|net\s+total|total\s+usd)[:\s]*\$?\s*(\d+(?:[.,]\d{2})?)",
        r"(?<!sub)total[:\s]*\$?\s*(\d+(?:[.,]\d{2})?)",
        r"\$\s*(\d+(?:\.\d{2}))",
    ]

    for pat in total_patterns:
        match = re.search(pat, text, re.IGNORECASE)
        if match:
            try:
                raw_amt = match.group(1).replace(",", ".")
                amount = float(raw_amt)
                break
            except ValueError:
                continue

    # Tax Extraction
    tax_match = re.search(r"(?:tax|vat|gst|sales tax)[:\s]*\$?\s*(\d+(?:[.,]\d{2})?)", text, re.IGNORECASE)
    if tax_match:
        try:
            tax_amount = float(tax_match.group(1).replace(",", "."))
        except ValueError:
            pass

    # 3. Date Extraction
    date_str = ref_date.isoformat()
    date_match = re.search(r"\b(20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]20\d{2})\b", text)
    if date_match:
        raw_date = date_match.group(1).replace("/", "-").replace(".", "-")
        # Normalize MM-DD-YYYY to YYYY-MM-DD if needed
        parts = raw_date.split("-")
        if len(parts[0]) == 4:
            date_str = f"{parts[0]}-{int(parts[1]):02d}-{int(parts[2]):02d}"
        elif len(parts[2]) == 4:
            date_str = f"{parts[2]}-{int(parts[0]):02d}-{int(parts[1]):02d}"

    # 4. Grounding verification: Amount MUST appear in source text
    is_grounded = str(int(amount)) in text or f"{amount:.2f}" in text
    needs_review = amount == 0.0 or not is_grounded

    # 5. Category suggestion
    category = payload.categoryNames[0] if payload.categoryNames else "General"
    lower_text = text.lower()
    for cat in payload.categoryNames:
        if cat.lower() in lower_text:
            category = cat
            break

    return ReceiptOcrOutput(
        extractedData=ExtractedReceiptData(
            merchant=merchant,
            expenseDate=date_str,
            amount=amount if is_grounded else 0.0,
            taxAmount=tax_amount,
            currency="USD",
            description=f"Expense at {merchant}",
            suggestedCategory=category,
            confidence=0.85 if is_grounded and amount > 0 else 0.30,
            isReconciled=True,
            needsManualReview=needs_review,
            isGroundingVerified=is_grounded,
            lineItems=[],
        ),
        fileName=payload.fileName,
    )


def fallback_expense_nl_parse(
    payload: ExpenseNlParsePayload,
    tenant_today: str | date | None = None,
) -> ExpenseNlParseOutput:
    """Deterministic natural language expense parser."""
    text = payload.text
    ref_date = parse_tenant_today(tenant_today)

    # 1. Extract Amount
    amount = 0.0
    amt_match = re.search(r"\$?\s*(\d+(?:\.\d{1,2})?)\b", text)
    if amt_match:
        try:
            amount = float(amt_match.group(1))
        except ValueError:
            pass

    # 2. Extract Merchant ("at X", "from Y", "with Z")
    merchant = "Vendor"
    merchant_match = re.search(r"\b(?:at|from|with|to)\s+([A-Z][a-zA-Z0-9\s&]+?)(?:\s+for|\s+on|\s+dated|\s*\$|\.|$)", text)
    if merchant_match:
        merchant = merchant_match.group(1).strip()

    # 3. Resolve Relative Date ("yesterday", "last Friday", etc.)
    resolved_date = resolve_relative_date(text, ref_date)

    # 4. Category matching
    category = payload.categoryNames[0] if payload.categoryNames else "General"
    lower_text = text.lower()
    for cat in payload.categoryNames:
        if cat.lower() in lower_text:
            category = cat
            break

    # 5. Billable & Client Detection
    is_billable = "billable" in lower_text or "client" in lower_text or "customer" in lower_text
    client_name = ""
    client_match = re.search(r"\b(?:client|project|account)\s+([A-Z][a-zA-Z0-9\s]+?)(?:\s+for|\s+on|\.|$)", text)
    if client_match:
        client_name = client_match.group(1).strip()

    # 6. Currency Detection
    currency = "USD"
    if "€" in text or "eur" in lower_text:
        currency = "EUR"
    elif "£" in text or "gbp" in lower_text:
        currency = "GBP"
    elif "₹" in text or "inr" in lower_text:
        currency = "INR"

    return ExpenseNlParseOutput(
        parsedData=ParsedExpenseData(
            merchant=merchant,
            amount=amount,
            currency=currency,
            expenseDate=resolved_date,
            description=text,
            suggestedCategory=category,
            isBillable=is_billable,
            clientName=client_name,
            confidence=0.90 if amount > 0 else 0.40,
        )
    )


def fallback_spend_copilot(payload: SpendCopilotPayload) -> SpendCopilotOutput:
    """Deterministic natural language spend assistant and analytics query."""
    q = payload.prompt.lower().strip()
    claims = payload.claims or []
    budgets = payload.budgets or []

    # 1. Intent: Vendors / Merchants
    if "vendor" in q or "merchant" in q:
        vendor_spend: dict[str, float] = {}
        for c in claims:
            for it in c.get("items", []):
                m = (it.get("merchant") or "General").strip()
                vendor_spend[m] = vendor_spend.get(m, 0.0) + float(it.get("amount", 0.0))

        top_vendors = sorted(
            [{"name": k, "spend": float(quantize_money(to_decimal(v)))} for k, v in vendor_spend.items()],
            key=lambda x: x["spend"],
            reverse=True,
        )[:5]

        if not top_vendors:
            ans = "No merchant spend records found for the requested period."
        else:
            ans = "Here are the top vendors by spend:\n\n" + "\n".join(
                f"{i + 1}. **{v['name']}**: ${v['spend']:,.2f}" for i, v in enumerate(top_vendors)
            )

        return SpendCopilotOutput(
            answer=ans,
            data=top_vendors,
            suggestedFollowUps=["Department budget utilization", "Pending expense claims over 3 days"],
        )

    # 2. Intent: Budget Utilization
    elif "budget" in q or "utilization" in q or "burn" in q:
        budget_data = []
        for b in budgets:
            alloc = float(b.get("allocatedAmount", 0.0))
            spent = float(b.get("spentAmount", 0.0))
            pct = (spent / alloc * 100.0) if alloc > 0 else 0.0
            budget_data.append({
                "department": b.get("departmentName") or b.get("name") or "Department",
                "allocated": alloc,
                "spent": spent,
                "utilizationPct": round(pct, 1),
            })

        if not budget_data:
            ans = "No active departmental budget records configured for this fiscal period."
        else:
            ans = "Current departmental budget utilization:\n\n" + "\n".join(
                f"• **{d['department']}**: ${d['spent']:,.2f} / ${d['allocated']:,.2f} ({d['utilizationPct']}%)"
                for d in budget_data
            )

        return SpendCopilotOutput(
            answer=ans,
            data=budget_data,
            suggestedFollowUps=["Top vendors by spend", "Flagged expense anomalies"],
        )

    # 3. Intent: Pending / Stalled Claims
    else:
        pending = [
            c for c in claims
            if (c.get("status") or "").lower() in ("submitted", "manager_approved")
        ]
        total_pending = sum(float(c.get("totalAmount", 0.0)) for c in pending)

        ans = (
            f"There are currently **{len(pending)} expense claims** awaiting approval "
            f"representing ${total_pending:,.2f} in reimbursable expenses."
        )

        return SpendCopilotOutput(
            answer=ans,
            data={"count": len(pending), "totalPendingAmount": total_pending},
            suggestedFollowUps=["Top 5 vendors by spend", "Department budget utilization"],
        )
