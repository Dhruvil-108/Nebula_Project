from typing import Any
from pydantic import BaseModel, Field


class ExecutiveSummaryPayload(BaseModel):
    metrics: dict[str, Any] = Field(default_factory=dict, description="Structured KPI aggregates")
    scope: str = Field(default="tenant", description="Analytics scope (tenant | company | user)")


class ExecutiveSummaryOutput(BaseModel):
    title: str = Field(..., description="Digest title")
    summary: str = Field(..., description="High-level narrative executive synthesis")
    keyWins: list[str] = Field(default_factory=list, description="Top positive trends and milestones")
    risks: list[str] = Field(default_factory=list, description="Key operational or financial risks identified")
    recommendations: list[str] = Field(default_factory=list, description="Actionable tactical recommendations")
    enterpriseHealthAssessment: str = Field(default="Stable", description="Health classification")


class NaturalLanguageQueryPayload(BaseModel):
    query: str = Field(..., min_length=2, description="Natural language analytical question")
    contextMetrics: dict[str, Any] = Field(default_factory=dict, description="Current metric context")


class NaturalLanguageQueryOutput(BaseModel):
    answer: str = Field(..., description="Concise, verified analytical answer")
    supportingData: dict[str, Any] = Field(default_factory=dict, description="Numerical evidence")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Confidence score")


class MetricAnomalyPayload(BaseModel):
    metricName: str = Field(..., description="Name of the metric evaluated")
    currentValue: float = Field(..., description="Observed current value")
    baselineMean: float = Field(..., description="Historical mean")
    baselineStd: float = Field(..., description="Historical standard deviation")
    metadata: dict[str, Any] = Field(default_factory=dict, description="Contextual tags")


class MetricAnomalyOutput(BaseModel):
    anomalyDetected: bool = Field(..., description="Whether deviation is statistically significant")
    zScore: float = Field(..., description="Computed z-score")
    severity: str = Field(default="low", description="Severity (low | medium | high | critical)")
    explanation: str = Field(..., description="Root-cause hypothesis")
    recommendedAction: str = Field(..., description="Corrective action recommendation")
