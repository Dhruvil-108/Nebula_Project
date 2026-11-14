from app.schemas.analytics import (
    ExecutiveSummaryOutput,
    ExecutiveSummaryPayload,
    MetricAnomalyOutput,
    MetricAnomalyPayload,
    NaturalLanguageQueryOutput,
    NaturalLanguageQueryPayload,
)


def fallback_executive_summary(payload: ExecutiveSummaryPayload) -> ExecutiveSummaryOutput:
    """Deterministic executive performance digest generation."""
    m = payload.metrics or {}
    run_rate = m.get("monthlyRunRate", 0)
    operating_spend = m.get("totalOperatingSpend", 0)
    headcount = m.get("activeHeadcount", 0)
    open_pipeline = m.get("openPipelineValue", 0)
    health_score = m.get("enterpriseHealthScore", 75)

    if health_score >= 80:
        health_status = "Optimal"
    elif health_score >= 60:
        health_status = "Stable"
    else:
        health_status = "Attention Required"

    key_wins = [
        f"Active workforce of {headcount} employees across departments.",
        f"Sales pipeline holds ${open_pipeline:,.0f} in potential deal value.",
    ]
    if run_rate > operating_spend:
        key_wins.append(f"Positive monthly margin with ${run_rate - operating_spend:,.0f} net surplus.")

    risks = []
    if operating_spend > run_rate and run_rate > 0:
        risks.append(f"Operating burn (${operating_spend:,.0f}) exceeds monthly collections (${run_rate:,.0f}).")
    else:
        risks.append("Monitor pipeline stage velocity to ensure steady quarterly attainment.")

    recommendations = [
        "Focus sales efforts on high-probability deals in final negotiation.",
        "Review departmental budget adherence for upcoming cycle.",
    ]

    return ExecutiveSummaryOutput(
        title=f"Executive Performance Digest ({payload.scope.upper()} Scope)",
        summary=(
            f"Current run rate is ${run_rate:,.0f} with total operating spend of ${operating_spend:,.0f}. "
            f"Enterprise health index stands at {health_score}/100, reflecting {health_status.lower()} operational balance."
        ),
        keyWins=key_wins,
        risks=risks,
        recommendations=recommendations,
        enterpriseHealthAssessment=health_status,
    )


def fallback_natural_language_query(payload: NaturalLanguageQueryPayload) -> NaturalLanguageQueryOutput:
    """Deterministic question answering grounded in context metrics."""
    q = payload.query.lower()
    ctx = payload.contextMetrics or {}

    matches = {}
    for k, v in ctx.items():
        if any(term in k.lower() for term in q.split()):
            matches[k] = v

    if matches:
        answer_parts = [f"{k.replace('_', ' ').capitalize()}: {v}" for k, v in matches.items()]
        answer = f"Relevant metrics found: {'; '.join(answer_parts)}."
        confidence = 0.95
    else:
        answer = f"Found {len(ctx)} overall metrics in current scope context."
        confidence = 0.70

    return NaturalLanguageQueryOutput(
        answer=answer,
        supportingData=matches if matches else ctx,
        confidence=confidence,
    )


def fallback_metric_anomaly(payload: MetricAnomalyPayload) -> MetricAnomalyOutput:
    """Deterministic z-score calculation and anomaly classification."""
    diff = payload.currentValue - payload.baselineMean
    std = payload.baselineStd if payload.baselineStd > 0 else 1.0
    z_score = round(diff / std, 2)
    abs_z = abs(z_score)

    is_anomaly = abs_z >= 2.0
    if abs_z >= 3.5:
        severity = "critical"
    elif abs_z >= 2.5:
        severity = "high"
    elif abs_z >= 2.0:
        severity = "medium"
    else:
        severity = "low"

    direction = "above" if diff > 0 else "below"
    explanation = (
        f"Metric '{payload.metricName}' observed at {payload.currentValue}, which is {abs_z:.1f} standard deviations "
        f"{direction} historical mean ({payload.baselineMean})."
    )

    action = (
        f"Initiate audit into root drivers for {payload.metricName} deviation."
        if is_anomaly
        else "Metric remains within expected operating tolerance."
    )

    return MetricAnomalyOutput(
        anomalyDetected=is_anomaly,
        zScore=z_score,
        severity=severity,
        explanation=explanation,
        recommendedAction=action,
    )
