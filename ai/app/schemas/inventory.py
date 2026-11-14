from typing import Any, Literal

from pydantic import BaseModel, Field

# ==============================================================================
# 1. Demand Forecasting (Task 22)
# ==============================================================================

class ForecastPoint(BaseModel):
    date: str
    predictedQuantity: float
    lowerBound: float
    upperBound: float


class DemandForecastPayload(BaseModel):
    itemId: str | None = None
    onHandStock: float = 0.0
    consumptionSeries: list[Any] = Field(default_factory=list)
    leadTimeDays: int = 14
    lookbackDays: int = 60
    forecastDays: int = 30
    standardCost: float = 0.0


class DemandForecastOutput(BaseModel):
    dailyRunRate: float
    daysOfSupply: int
    weeklyVelocity: float
    monthlyVelocity: float
    reorderQuantity: float
    reorderPoint: float
    safetyStock: float
    isStockoutRisk: bool
    recommendedAction: str
    modelUsed: str
    forecastPoints: list[ForecastPoint] = Field(default_factory=list)


# ==============================================================================
# 2. Requisition Builder from Forecast (Task 23)
# ==============================================================================

class RequisitionItem(BaseModel):
    itemId: str
    itemName: str
    sku: str
    quantity: float
    unitCost: float
    estimatedTotal: float
    reason: str


class RequisitionBuilderPayload(BaseModel):
    itemsToReorder: list[dict[str, Any]] = Field(default_factory=list)
    departmentId: str | None = None
    preferredSupplierId: str | None = None
    notes: str = ""


class RequisitionBuilderOutput(BaseModel):
    requisitionTitle: str
    departmentId: str | None = None
    lineItems: list[RequisitionItem] = Field(default_factory=list)
    estimatedTotalCost: float
    justification: str


# ==============================================================================
# 3. Document OCR: PO / Delivery Challan / GRN (Task 24)
# ==============================================================================

class DocLineItem(BaseModel):
    sku: str = ""
    description: str
    quantity: float
    unitPrice: float
    total: float


class DocOcrPayload(BaseModel):
    documentBase64: str | None = None
    rawText: str | None = None
    mimeType: str = "image/jpeg"
    fileName: str = "doc.jpg"
    expectedType: str | None = None


class DocOcrOutput(BaseModel):
    documentType: Literal["purchase_order", "delivery_challan", "goods_receipt_note", "invoice"]
    documentNumber: str
    documentDate: str
    vendorName: str
    lineItems: list[DocLineItem] = Field(default_factory=list)
    subtotal: float = 0.0
    taxAmount: float = 0.0
    grandTotal: float = 0.0
    isGroundingVerified: bool = True
    needsManualReview: bool = False
    confidenceScore: float = 0.85


# ==============================================================================
# 4. Stock Anomaly & Shrinkage Detection (Task 25)
# ==============================================================================

class AnomalyItem(BaseModel):
    anomalyType: Literal["shrinkage_spike", "dead_stock", "duplicate_receipt"]
    severity: Literal["critical", "warning", "info"]
    title: str
    description: str
    itemId: str | None = None
    warehouseId: str | None = None
    metrics: dict[str, Any] = Field(default_factory=dict)
    recommendedAction: str


class StockAnomalyPayload(BaseModel):
    items: list[dict[str, Any]] = Field(default_factory=list)
    ledgers: list[dict[str, Any]] = Field(default_factory=list)
    grns: list[dict[str, Any]] = Field(default_factory=list)


class StockAnomalyOutput(BaseModel):
    anomalies: list[AnomalyItem] = Field(default_factory=list)
    scannedCount: int
    totalTiedCapital: float = 0.0


# ==============================================================================
# 5. Supplier Scorecard & Performance (Task 26)
# ==============================================================================

class SupplierScorePayload(BaseModel):
    supplierId: str
    purchaseOrders: list[dict[str, Any]] = Field(default_factory=list)
    deliveries: list[dict[str, Any]] = Field(default_factory=list)
    qualityInspections: list[dict[str, Any]] = Field(default_factory=list)


class SupplierScoreOutput(BaseModel):
    compositeScore: int = Field(..., ge=0, le=100)
    grade: Literal["A", "B", "C", "D"]
    onTimeDeliveryRate: float
    qualityAcceptanceRate: float
    leadTimeVarianceDays: float
    pricingCompetitivenessScore: int
    status: Literal["preferred", "approved", "conditional", "probationary"]
    recommendations: list[str] = Field(default_factory=list)


# ==============================================================================
# 6. Natural Language Inventory Copilot (Task 27)
# ==============================================================================

class InventoryCopilotPayload(BaseModel):
    prompt: str = Field(..., min_length=2)
    items: list[dict[str, Any]] = Field(default_factory=list)
    anomalies: list[dict[str, Any]] = Field(default_factory=list)
    forecasts: list[dict[str, Any]] = Field(default_factory=list)


class InventoryCopilotOutput(BaseModel):
    answer: str
    data: Any | None = None
    suggestedActions: list[str] = Field(default_factory=list)
    suggestedFollowUps: list[str] = Field(default_factory=list)
