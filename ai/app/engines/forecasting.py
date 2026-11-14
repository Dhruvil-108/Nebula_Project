import math
from datetime import date, timedelta
from typing import Any

import numpy as np

from app.engines.dates import parse_tenant_today


def calculate_demand_forecast(
    consumption_series: list[float] | list[int] | list[dict[str, Any]],
    current_stock: float | int,
    reorder_level: float | int = 10,
    safety_stock: float | int = 5,
    lead_time_days: int = 7,
    standard_cost: float = 0.0,
    lookback_days: int = 60,
    tenant_today: str | date | None = None,
) -> dict[str, Any]:
    """Calculate statistical inventory demand, Days of Supply, stockout timing, and recommended replenishment."""
    ref_date = parse_tenant_today(tenant_today)
    on_hand = max(0.0, float(current_stock))
    reorder_pt = max(1.0, float(reorder_level))
    safety = max(0.0, float(safety_stock))
    lead_time = max(1, int(lead_time_days))
    cost = max(0.0, float(standard_cost))

    # 1. Normalize consumption series to list of daily floats
    raw_values: list[float] = []
    if consumption_series:
        for item in consumption_series:
            if isinstance(item, int | float):
                raw_values.append(max(0.0, float(item)))
            elif isinstance(item, dict):
                qty = item.get("quantity", item.get("qty", 0.0))
                raw_values.append(max(0.0, abs(float(qty))))

    total_consumed = sum(raw_values)
    effective_lookback = max(1, lookback_days if lookback_days > 0 else len(raw_values))

    # 2. Daily Run-Rate and Velocities
    daily_run_rate = total_consumed / effective_lookback

    # 3. Days of Supply
    if daily_run_rate > 0.0001:
        days_of_supply = int(math.floor(on_hand / daily_run_rate))
    else:
        days_of_supply = 999 if on_hand > 0 else 0

    # 4. Dates Projection
    buffer_days = max(0, days_of_supply - lead_time)
    suggested_reorder_date = (ref_date + timedelta(days=buffer_days)).isoformat()

    if daily_run_rate > 0.0001 and days_of_supply < 999:
        stockout_projected_date = (ref_date + timedelta(days=days_of_supply)).isoformat()
    else:
        stockout_projected_date = None

    # 5. Advanced Statistical Modeling (Holt-Winters or Simple Exponential Smoothing)
    forecast_method = "daily_run_rate"
    forecast_daily = daily_run_rate

    if len(raw_values) >= 14:
        try:
            arr = np.array(raw_values, dtype=float)
            # Check if sufficient length for Holt-Winters with weekly seasonality (>= 14 data points)
            if len(arr) >= 28:
                from statsmodels.tsa.holtwinters import ExponentialSmoothing

                model = ExponentialSmoothing(
                    arr,
                    seasonal_periods=7,
                    trend="add",
                    seasonal="add",
                    initialization_method="estimated",
                ).fit(optimized=True)
                hw_preds = model.forecast(steps=30)
                forecast_daily = max(0.0, float(np.mean(hw_preds)))
                forecast_method = "holt_winters"
            else:
                from statsmodels.tsa.holtwinters import SimpleExpSmoothing

                model = SimpleExpSmoothing(arr, initialization_method="estimated").fit()
                ses_preds = model.forecast(steps=30)
                forecast_daily = max(0.0, float(np.mean(ses_preds)))
                forecast_method = "simple_exponential_smoothing"
        except Exception:
            forecast_daily = daily_run_rate
            forecast_method = "moving_average"

    # 6. Safety Stock & EOQ Buffer (z * sigma * sqrt(lead_time))
    # Using 95% service level factor (z = 1.65)
    std_dev = float(np.std(raw_values)) if len(raw_values) >= 3 else (forecast_daily * 0.25)
    z_factor = 1.65
    statistical_safety = math.ceil(z_factor * std_dev * math.sqrt(lead_time))
    effective_safety = max(safety, float(statistical_safety))

    # Recommended replenishment target: 30 days of forward demand + safety buffer
    target_stock = max(reorder_pt * 2.0, (forecast_daily * 30.0) + effective_safety)
    deficit = target_stock - on_hand
    recommended_qty = int(math.ceil(max(reorder_pt, deficit if deficit > 0 else reorder_pt)))

    # 7. Urgency Assessment
    if on_hand <= effective_safety or days_of_supply <= lead_time:
        urgency = "critical"
    elif on_hand <= reorder_pt or days_of_supply <= (lead_time * 1.5):
        urgency = "high"
    elif days_of_supply <= 30:
        urgency = "medium"
    else:
        urgency = "normal"

    return {
        "lookbackDays": effective_lookback,
        "totalConsumed": round(total_consumed, 2),
        "dailyRunRate": round(forecast_daily, 2),
        "weeklyVelocity": round(forecast_daily * 7.0, 2),
        "monthlyVelocity": round(forecast_daily * 30.0, 2),
        "daysOfSupply": days_of_supply,
        "suggestedReorderDate": suggested_reorder_date,
        "stockoutProjectedDate": stockout_projected_date,
        "recommendedOrderQty": recommended_qty,
        "urgency": urgency,
        "estimatedCost": round(recommended_qty * cost, 2),
        "modelMethod": forecast_method,
        "statisticalSafetyStock": int(effective_safety),
    }

