from typing import Any

from pydantic import BaseModel, Field

# ==============================================================================
# 1. Receipt OCR & Grounding Verification (Task 20)
# ==============================================================================

class ExtractedReceiptData(BaseModel):
    merchant: str = "Vendor"
    expenseDate: str = ""
    amount: float = 0.0
    taxAmount: float = 0.0
    currency: str = "USD"
    description: str = "General expense"
    suggestedCategory: str = "General"
    confidence: float = Field(default=0.85, ge=0.0, le=1.0)
    isReconciled: bool = True
    needsManualReview: bool = False
    isGroundingVerified: bool = True
    lineItems: list[dict[str, Any]] = Field(default_factory=list)


class ReceiptOcrPayload(BaseModel):
    receiptBase64: str | None = None
    rawText: str | None = None
    mimeType: str = "image/jpeg"
    fileName: str = "receipt.jpg"
    categoryNames: list[str] = Field(default_factory=list)


class ReceiptOcrOutput(BaseModel):
    extractedData: ExtractedReceiptData
    fileName: str = "receipt.jpg"


# ==============================================================================
# 2. Natural Language Expense Parser (Task 21)
# ==============================================================================

class ParsedExpenseData(BaseModel):
    merchant: str = "Vendor"
    amount: float = 0.0
    currency: str = "USD"
    expenseDate: str = ""
    description: str = ""
    suggestedCategory: str = "General"
    isBillable: bool = False
    clientName: str = ""
    confidence: float = Field(default=0.90, ge=0.0, le=1.0)


class ExpenseNlParsePayload(BaseModel):
    text: str = Field(..., min_length=2)
    categoryNames: list[str] = Field(default_factory=list)


class ExpenseNlParseOutput(BaseModel):
    parsedData: ParsedExpenseData


# ==============================================================================
# 3. Spend Copilot (Task 28)
# ==============================================================================

class SpendCopilotPayload(BaseModel):
    prompt: str = Field(..., min_length=2)
    claims: list[dict[str, Any]] = Field(default_factory=list)
    budgets: list[dict[str, Any]] = Field(default_factory=list)


class SpendCopilotOutput(BaseModel):
    answer: str
    data: Any | None = None
    suggestedFollowUps: list[str] = Field(default_factory=list)
