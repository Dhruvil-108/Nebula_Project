from datetime import date
from typing import Any

import numpy as np

from app.engines.dates import calculate_days_between, parse_tenant_today


def calculate_z_scores(values: list[float]) -> np.ndarray:
    """Compute standard Z-scores for a numeric series."""
    if len(values) < 2:
        return np.zeros(len(values))
    arr = np.array(values, dtype=float)
    mean = np.mean(arr)
    std = np.std(arr)
    if std == 0:
        return np.zeros(len(values))
    return (arr - mean) / std


def calculate_mad(values: list[float]) -> tuple[float, float]:
    """Compute Median and Median Absolute Deviation (MAD) for robust outlier detection."""
    if not values:
        return 0.0, 0.0
    arr = np.array(values, dtype=float)
    median = float(np.median(arr))
    mad = float(np.median(np.abs(arr - median)))
    return median, mad


def detect_series_outliers(values: list[float], threshold: float = 3.0) -> list[int]:
    """Return indices of values that exceed robust MAD z-score threshold."""
    if len(values) < 3:
        return []
    median, mad = calculate_mad(values)
    if mad == 0:
        return []
    # Standard 0.6745 normal consistency scaling for MAD
    modified_z = [0.6745 * abs(x - median) / mad for x in values]
    return [i for i, z in enumerate(modified_z) if z > threshold]


def detect_inventory_anomalies(
    items: list[dict[str, Any]],
    ledgers: list[dict[str, Any]],
    grns: list[dict[str, Any]] | None = None,
    tenant_today: str | date | None = None,
) -> list[dict[str, Any]]:
    """Scan inventory items and transaction records for shrinkage, dead stock, and duplicates."""
    ref_date = parse_tenant_today(tenant_today)
    anomalies: list[dict[str, Any]] = []
    item_map = {str(it.get("_id", it.get("id"))): it for it in items}

    # 1. Shrinkage & Unusual Write-Offs from Ledgers
    for ledger in ledgers:
        tx_type = (ledger.get("transactionType") or "").lower()
        if tx_type in ("adjustment_out", "cycle_count_variance", "scrap"):
            item_id = str(ledger.get("itemId", ""))
            item = item_map.get(item_id)
            if not item:
                continue

            qty = abs(float(ledger.get("quantity", 0.0)))
            current_stock = float(item.get("currentStock", 0.0))
            cost = float(item.get("standardCost", 0.0))
            loss_value = qty * cost

            is_high_pct = current_stock > 0 and (qty / (current_stock + qty)) > 0.15
            is_high_val = loss_value > 500.0

            if is_high_pct or is_high_val:
                anomalies.append({
                    "anomalyType": "shrinkage_spike",
                    "severity": "critical" if is_high_val else "warning",
                    "title": f"Unusual Stock Shrinkage: {item.get('name')} ({item.get('sku')})",
                    "description": (
                        f"Recorded {tx_type} of {qty} units ({loss_value:.2f} est. loss) "
                        f"representing {(qty / (current_stock + qty) * 100):.1f}% of inventory."
                    ),
                    "itemId": item.get("_id"),
                    "warehouseId": ledger.get("warehouseId"),
                    "metrics": {
                        "quantity": qty,
                        "standardCost": cost,
                        "estimatedLoss": loss_value,
                        "transactionType": tx_type,
                    },
                    "recommendedAction": "Conduct physical cycle count audit and review audit log for this adjustment.",
                })

    # 2. Dead / Stagnant Stock (> 90 days with zero movement and positive stock)
    active_item_ids_with_recent_tx = set()
    for ledger in ledgers:
        created_at = ledger.get("createdAt")
        if created_at:
            days_ago = calculate_days_between(created_at, ref_date)
            if days_ago <= 90:
                active_item_ids_with_recent_tx.add(str(ledger.get("itemId", "")))
        else:
            # If no date on ledger, assume it is recent activity
            active_item_ids_with_recent_tx.add(str(ledger.get("itemId", "")))

    for it in items:
        it_id = str(it.get("_id", it.get("id")))
        stock = float(it.get("currentStock", 0.0))
        cost = float(it.get("standardCost", 0.0))
        tied_capital = stock * cost

        if stock > 0 and it_id not in active_item_ids_with_recent_tx:
            anomalies.append({
                "anomalyType": "dead_stock",
                "severity": "warning" if tied_capital > 1000.0 else "info",
                "title": f"Stagnant Working Capital: {it.get('name')} ({it.get('sku')})",
                "description": (
                    f"No ledger movement recorded in 90+ days. Holding {stock} units "
                    f"tying up ${tied_capital:.2f} in working capital."
                ),
                "itemId": it.get("_id"),
                "warehouseId": None,
                "metrics": {
                    "currentStock": stock,
                    "standardCost": cost,
                    "capitalTiedUp": tied_capital,
                    "daysSinceMovement": 90,
                },
                "recommendedAction": "Consider promotional clearance, vendor return, or liquidation to recover working capital.",
            })

    # 3. Duplicate GRN Look-Alike within 48 Hours
    grn_list = grns or []
    for i in range(len(grn_list)):
        for j in range(i + 1, len(grn_list)):
            g1 = grn_list[i]
            g2 = grn_list[j]
            s1 = str(g1.get("supplierId", ""))
            s2 = str(g2.get("supplierId", ""))
            if s1 and s1 == s2:
                d1 = g1.get("receivedDate", g1.get("createdAt"))
                d2 = g2.get("receivedDate", g2.get("createdAt"))
                if d1 and d2:
                    diff_days = abs(calculate_days_between(d1, d2))
                    if diff_days <= 2:
                        anomalies.append({
                            "anomalyType": "duplicate_receipt",
                            "severity": "warning",
                            "title": f"Potential Duplicate Goods Receipt for Supplier {s1}",
                            "description": f"Two receipts logged within 48h for supplier {s1}. Verify physical delivery.",
                            "itemId": None,
                            "warehouseId": None,
                            "metrics": {"grn1": g1.get("_id"), "grn2": g2.get("_id"), "diffDays": diff_days},
                            "recommendedAction": "Verify delivery challan numbers and cross-reference bill of lading with gate pass.",
                        })

    return anomalies
