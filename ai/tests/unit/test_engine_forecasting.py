from app.engines.forecasting import calculate_demand_forecast


def test_forecast_empty_consumption():
    res = calculate_demand_forecast(
        consumption_series=[],
        current_stock=100,
        reorder_level=20,
        safety_stock=10,
        lead_time_days=7,
        standard_cost=5.0,
        lookback_days=30,
        tenant_today="2026-11-09",
    )
    assert res["dailyRunRate"] == 0.0
    assert res["daysOfSupply"] == 999
    assert res["stockoutProjectedDate"] is None
    assert res["urgency"] == "normal"


def test_forecast_zero_stock_critical():
    res = calculate_demand_forecast(
        consumption_series=[10, 10, 10, 10, 10],
        current_stock=0,
        reorder_level=20,
        safety_stock=10,
        lead_time_days=7,
        standard_cost=15.0,
        lookback_days=5,
        tenant_today="2026-11-09",
    )
    assert res["dailyRunRate"] == 10.0
    assert res["daysOfSupply"] == 0
    assert res["urgency"] == "critical"
    assert res["recommendedOrderQty"] >= 20


def test_forecast_holt_winters_model():
    # 28 days of synthetic weekly consumption with seasonal pattern
    pattern = [5, 8, 12, 10, 7, 2, 1] * 4  # 28 items
    res = calculate_demand_forecast(
        consumption_series=pattern,
        current_stock=80,
        reorder_level=30,
        safety_stock=15,
        lead_time_days=7,
        lookback_days=28,
        tenant_today="2026-11-09",
    )
    assert res["modelMethod"] == "holt_winters"
    assert res["dailyRunRate"] > 0
    assert res["suggestedReorderDate"] is not None
    assert res["recommendedOrderQty"] > 0


def test_forecast_simple_exp_smoothing():
    # 15 days of consumption (between 14 and 27 points)
    pattern = [5, 6, 4, 7, 5, 6, 5, 8, 4, 6, 5, 7, 6, 5, 6]
    res = calculate_demand_forecast(
        consumption_series=pattern,
        current_stock=100,
        reorder_level=25,
        safety_stock=10,
        lead_time_days=7,
        lookback_days=15,
        tenant_today="2026-11-09",
    )
    assert res["modelMethod"] == "simple_exponential_smoothing"
    assert res["dailyRunRate"] > 0

