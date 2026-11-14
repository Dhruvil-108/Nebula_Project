from app.engines.anomaly import (
    calculate_mad,
    calculate_z_scores,
    detect_inventory_anomalies,
    detect_series_outliers,
)


def test_calculate_z_scores_and_mad():
    series = [10.0, 12.0, 11.0, 10.0, 50.0]  # 50 is an extreme outlier
    z = calculate_z_scores(series)
    assert len(z) == 5
    assert z[-1] > 1.5

    med, mad = calculate_mad(series)
    assert med == 11.0
    assert mad > 0

    outliers = detect_series_outliers(series, threshold=2.5)
    assert 4 in outliers  # Index 4 is 50.0


def test_detect_shrinkage_spike():
    items = [
        {"_id": "item1", "name": "Power Drill", "sku": "DRL-001", "currentStock": 50, "standardCost": 100.0},
    ]
    # A scrap adjustment of 25 units out of 50 is 33% (threshold > 15%), loss is $2500 (threshold > $500)
    ledgers = [
        {"itemId": "item1", "transactionType": "adjustment_out", "quantity": 25, "warehouseId": "w1"},
    ]
    anomalies = detect_inventory_anomalies(items, ledgers, [], tenant_today="2026-11-09")
    assert len(anomalies) == 1
    assert anomalies[0]["anomalyType"] == "shrinkage_spike"
    assert anomalies[0]["severity"] == "critical"
    assert anomalies[0]["metrics"]["estimatedLoss"] == 2500.0


def test_detect_dead_stock():
    items = [
        {"_id": "dead_item", "name": "Legacy Cable", "sku": "CBL-OLD", "currentStock": 200, "standardCost": 10.0},
    ]
    # Ledger movement from 120 days ago (older than 90d threshold)
    ledgers = [
        {"itemId": "dead_item", "transactionType": "issue", "quantity": 5, "createdAt": "2026-06-01"},
    ]
    anomalies = detect_inventory_anomalies(items, ledgers, [], tenant_today="2026-11-09")
    assert any(a["anomalyType"] == "dead_stock" for a in anomalies)
    dead_anomaly = next(a for a in anomalies if a["anomalyType"] == "dead_stock")
    assert dead_anomaly["metrics"]["capitalTiedUp"] == 2000.0


def test_detect_duplicate_grn_within_48h():
    grns = [
        {"_id": "grn_1", "supplierId": "sup_abc", "receivedDate": "2026-11-08", "createdAt": "2026-11-08"},
        {"_id": "grn_2", "supplierId": "sup_abc", "receivedDate": "2026-11-09", "createdAt": "2026-11-09"},
    ]
    anomalies = detect_inventory_anomalies([], [], grns, tenant_today="2026-11-09")
    assert any(a["anomalyType"] == "duplicate_receipt" for a in anomalies)

