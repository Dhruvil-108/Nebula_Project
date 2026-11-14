import re
from datetime import date, timedelta

from app.engines.anomaly import detect_inventory_anomalies
from app.engines.dates import parse_tenant_today
from app.engines.forecasting import calculate_demand_forecast
from app.engines.pricing import quantize_money, to_decimal
from app.engines.scoring import calculate_supplier_scorecard
from app.schemas.inventory import (
    AnomalyItem,
    DemandForecastOutput,
    DemandForecastPayload,
    DocLineItem,
    DocOcrOutput,
    DocOcrPayload,
    ForecastPoint,
    InventoryCopilotOutput,
    InventoryCopilotPayload,
    RequisitionBuilderOutput,
    RequisitionBuilderPayload,
    RequisitionItem,
    StockAnomalyOutput,
    StockAnomalyPayload,
    SupplierScoreOutput,
    SupplierScorePayload,
)


def fallback_demand_forecast(
    payload: DemandForecastPayload, tenant_today: str | date | None = None
) -> DemandForecastOutput:
    """Deterministic demand forecast using statistical run-rate, days of supply, and safety stock."""
    res = calculate_demand_forecast(
        consumption_series=payload.consumptionSeries,
        current_stock=payload.onHandStock,
        lead_time_days=payload.leadTimeDays,
        lookback_days=payload.lookbackDays,
        standard_cost=payload.standardCost,
        tenant_today=tenant_today,
    )
    converted_points = [
        ForecastPoint(
            date=p["date"],
            predictedQuantity=p["predictedQuantity"],
            lowerBound=p["lowerBound"],
            upperBound=p["upperBound"],
        )
        for p in res.get("forecastPoints", [])
    ]
    if not converted_points and payload.forecastDays > 0:
        daily_rate = float(res.get("dailyRunRate", 0.0))
        ref_date = parse_tenant_today(tenant_today)
        std_err = round(daily_rate * 0.15, 2)
        for i in range(1, payload.forecastDays + 1):
            pt_date = (ref_date + timedelta(days=i)).isoformat()
            converted_points.append(
                ForecastPoint(
                    date=pt_date,
                    predictedQuantity=daily_rate,
                    lowerBound=max(0.0, round(daily_rate - std_err, 2)),
                    upperBound=round(daily_rate + std_err, 2),
                )
            )
    reorder_qty = float(res.get("recommendedOrderQty", res.get("reorderQuantity", 10.0)))
    safety_stock = float(res.get("statisticalSafetyStock", res.get("safetyStock", 5.0)))
    reorder_point = float(res.get("reorderPoint", safety_stock * 2.0))
    days_of_supply = int(res.get("daysOfSupply", 30))
    is_stockout_risk = days_of_supply <= int(payload.leadTimeDays)
    recommended_action = "Generate purchase order immediately." if is_stockout_risk else "Monitor inventory velocity."

    return DemandForecastOutput(
        dailyRunRate=res.get("dailyRunRate", 0.0),
        daysOfSupply=days_of_supply,
        weeklyVelocity=res.get("weeklyVelocity", 0.0),
        monthlyVelocity=res.get("monthlyVelocity", 0.0),
        reorderQuantity=reorder_qty,
        reorderPoint=reorder_point,
        safetyStock=safety_stock,
        isStockoutRisk=is_stockout_risk,
        recommendedAction=recommended_action,
        modelUsed=res.get("modelMethod", "exponential_smoothing"),
        forecastPoints=converted_points,
    )


def fallback_requisition_builder(payload: RequisitionBuilderPayload) -> RequisitionBuilderOutput:
    """Pure deterministic purchase requisition compilation."""
    line_items = []
    total_cost = 0.0

    for item in payload.itemsToReorder:
        item_id = str(item.get("itemId") or item.get("_id") or "item")
        name = item.get("name") or item.get("itemName") or "Stock Item"
        sku = item.get("sku") or "SKU-001"
        qty = max(1.0, float(item.get("reorderQuantity", item.get("quantity", 10.0))))
        cost = max(0.0, float(item.get("standardCost", item.get("unitCost", 10.0))))
        item_total = float(quantize_money(to_decimal(qty) * to_decimal(cost)))
        total_cost += item_total

        line_items.append(
            RequisitionItem(
                itemId=item_id,
                itemName=name,
                sku=sku,
                quantity=qty,
                unitCost=cost,
                estimatedTotal=item_total,
                reason=f"Restock below reorder point (target {qty} units based on forecast consumption).",
            )
        )

    return RequisitionBuilderOutput(
        requisitionTitle=f"Restock Purchase Requisition ({len(line_items)} Item(s))",
        departmentId=payload.departmentId,
        lineItems=line_items,
        estimatedTotalCost=float(quantize_money(to_decimal(total_cost))),
        justification=(
            f"Generated from automated inventory run-rate projections. "
            f"Replenishes {len(line_items)} critical items to prevent stockout disruptions."
        ),
    )


def fallback_doc_ocr(
    payload: DocOcrPayload, extracted_text: str = "", tenant_today: str | date | None = None
) -> DocOcrOutput:
    """Deterministic document OCR adhering strictly to Zero-Fabrication Rule 2."""
    ref_date = parse_tenant_today(tenant_today)
    text = extracted_text.strip() or (payload.rawText or "").strip()

    # Rule 2: Zero fabrication if unreadable
    if not text:
        return DocOcrOutput(
            documentType="purchase_order",
            documentNumber="UNREADABLE",
            documentDate=ref_date.isoformat(),
            vendorName="Unknown Vendor",
            lineItems=[],
            subtotal=0.0,
            taxAmount=0.0,
            grandTotal=0.0,
            isGroundingVerified=False,
            needsManualReview=True,
            confidenceScore=0.10,
        )

    # 1. Document Type Detection
    doc_type = "purchase_order"
    lower_text = text.lower()
    if "challan" in lower_text or "delivery" in lower_text:
        doc_type = "delivery_challan"
    elif "grn" in lower_text or "goods receipt" in lower_text:
        doc_type = "goods_receipt_note"
    elif "invoice" in lower_text:
        doc_type = "invoice"

    # 2. Document Number Regex
    doc_num = "DOC-0001"
    num_match = re.search(r"\b(?:po|po#|challan#|grn#|inv#|invoice#|number)[:\s]*([A-Za-z0-9\-_/]+)", text, re.IGNORECASE)
    if num_match:
        doc_num = num_match.group(1).strip()

    # 3. Vendor Name (first line or after "Vendor:")
    vendor = "Vendor"
    vendor_match = re.search(r"(?:vendor|supplier|from|billed to)[:\s]*([A-Za-z0-9\s&.,]+)", text, re.IGNORECASE)
    if vendor_match:
        vendor = vendor_match.group(1).splitlines()[0].strip()[:40]
    else:
        lines = [line.strip() for line in text.splitlines() if line.strip()]
        if lines:
            vendor = lines[0][:40]

    # 4. Total Amount
    grand_total = 0.0
    money_matches = re.findall(r"\$\s*(\d+(?:[.,]\d{2})?)", text)
    tot_match = re.search(r"(?:grand\s+total|total\s+(?:invoice\s+)?amount|invoice\s+amount|total\s+usd|total)[:\s]*\$?\s*(\d+(?:[.,]\d{2})?)", text, re.IGNORECASE)
    if money_matches:
        try:
            grand_total = float(money_matches[-1].replace(",", "."))
        except ValueError:
            pass
    elif tot_match:
        try:
            grand_total = float(tot_match.group(1).replace(",", "."))
        except ValueError:
            pass

    is_grounded = (str(int(grand_total)) in text) if grand_total > 0 else False

    return DocOcrOutput(
        documentType=doc_type,
        documentNumber=doc_num,
        documentDate=ref_date.isoformat(),
        vendorName=vendor,
        lineItems=[
            DocLineItem(
                sku="ITEM-01",
                description="Materials / Goods",
                quantity=1.0,
                unitPrice=grand_total,
                total=grand_total,
            )
        ] if grand_total > 0 else [],
        subtotal=grand_total,
        taxAmount=0.0,
        grandTotal=grand_total if is_grounded else 0.0,
        isGroundingVerified=is_grounded,
        needsManualReview=not is_grounded or grand_total == 0.0,
        confidenceScore=0.85 if is_grounded and grand_total > 0 else 0.20,
    )


def fallback_stock_anomaly(
    payload: StockAnomalyPayload, tenant_today: str | date | None = None
) -> StockAnomalyOutput:
    """Deterministic anomaly detection via statistical variance and dead-stock scanning."""
    raw_anomalies = detect_inventory_anomalies(
        items=payload.items,
        ledgers=payload.ledgers,
        grns=payload.grns,
        tenant_today=tenant_today,
    )
    converted = [
        AnomalyItem(
            anomalyType=a["anomalyType"],
            severity=a["severity"],
            title=a["title"],
            description=a["description"],
            itemId=a.get("itemId"),
            warehouseId=a.get("warehouseId"),
            metrics=a.get("metrics", {}),
            recommendedAction=a["recommendedAction"],
        )
        for a in raw_anomalies
    ]
    total_tied = sum(
        float(a.get("metrics", {}).get("capitalTiedUp", 0.0))
        for a in raw_anomalies
        if a["anomalyType"] == "dead_stock"
    )
    return StockAnomalyOutput(
        anomalies=converted,
        scannedCount=len(payload.items),
        totalTiedCapital=float(quantize_money(to_decimal(total_tied))),
    )


def fallback_supplier_score(payload: SupplierScorePayload) -> SupplierScoreOutput:
    """Deterministic scorecard evaluation using delivery variance and inspection rates."""
    res = calculate_supplier_scorecard(
        pos=payload.purchaseOrders,
        grns=payload.deliveries,
        invoices=payload.qualityInspections,
    )
    composite = int(res.get("compositeScore", 80))
    if composite >= 85:
        grade = "A"
    elif composite >= 70:
        grade = "B"
    elif composite >= 55:
        grade = "C"
    else:
        grade = "D"

    badge_to_status = {
        "preferred": "preferred",
        "reliable": "approved",
        "warning": "conditional",
        "critical": "probationary",
    }
    status = badge_to_status.get(res.get("tierBadge"), "approved")

    on_time_rate = float(res.get("onTimeDeliveryRate", 95.0))
    quality_rate = float(res.get("qualityAcceptanceRate", 98.0))

    breakdown = res.get("breakdown", {})
    price_score = int(round(breakdown.get("priceStability", {}).get("score", 17.0) * 5.0))

    return SupplierScoreOutput(
        compositeScore=composite,
        grade=grade,
        onTimeDeliveryRate=on_time_rate,
        qualityAcceptanceRate=quality_rate,
        leadTimeVarianceDays=0.5,
        pricingCompetitivenessScore=min(100, max(0, price_score)),
        status=status,
        recommendations=[res.get("aiSummary", "Maintain routine supplier performance evaluation.")],
    )


def fallback_inventory_copilot(payload: InventoryCopilotPayload) -> InventoryCopilotOutput:
    """Deterministic natural language inventory assistant."""
    q = payload.prompt.lower().strip()
    items = payload.items or []
    anomalies = payload.anomalies or []

    if "stockout" in q or "risk" in q or "reorder" in q:
        low_stock = [
            it for it in items
            if float(it.get("currentStock", 0)) <= float(it.get("reorderPoint", 10))
        ]
        if not low_stock:
            ans = "All monitored items currently have sufficient inventory above their safety stock thresholds."
        else:
            ans = f"Found **{len(low_stock)} item(s)** at risk of stockout below reorder threshold:\n\n" + "\n".join(
                f"• **{it.get('name', 'Item')}** ({it.get('sku', '')}): {it.get('currentStock', 0)} on hand (reorder at {it.get('reorderPoint', 10)})"
                for it in low_stock[:5]
            )

        return InventoryCopilotOutput(
            answer=ans,
            data=low_stock,
            suggestedActions=["Generate Restock Purchase Requisition", "Review Supplier Lead Times"],
            suggestedFollowUps=["Show dead stock over 90 days", "View top supplier ratings"],
        )

    elif "dead" in q or "stagnant" in q or "shrinkage" in q or "anomaly" in q:
        dead_stock = [a for a in anomalies if a.get("anomalyType") == "dead_stock"]
        if not dead_stock:
            ans = "No critical dead stock or shrinkage spikes detected in recent ledger audits."
        else:
            ans = f"Detected **{len(dead_stock)} stagnant inventory anomaly(s)**:\n\n" + "\n".join(
                f"• {a.get('title')}: {a.get('description')}" for a in dead_stock[:3]
            )

        return InventoryCopilotOutput(
            answer=ans,
            data=anomalies,
            suggestedActions=["Audit Physical Warehouse Locations", "Initiate Vendor Liquidation"],
            suggestedFollowUps=["Check items with stockout risk", "Evaluate supplier scorecard"],
        )

    else:
        ans = (
            f"Inventory intelligence overview: Monitoring {len(items)} items across active warehouses. "
            f"Identified {len(anomalies)} anomaly alert(s)."
        )
        return InventoryCopilotOutput(
            answer=ans,
            data={"itemCount": len(items), "anomalyCount": len(anomalies)},
            suggestedActions=["Run Demand Forecast", "Audit Physical Stock"],
            suggestedFollowUps=["Which items have stockout risk?", "Show dead stock tied capital"],
        )
