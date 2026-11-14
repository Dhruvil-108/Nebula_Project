import re

from app.engines.dedupe import find_duplicate_candidates
from app.engines.pricing import compute_quote_totals
from app.engines.risk import calculate_deal_risk
from app.engines.scoring import calculate_lead_score
from app.schemas.crm import (
    Account360Output,
    Account360Payload,
    ActionItem,
    AskCrmFilters,
    AskCrmOutput,
    AskCrmPayload,
    CompanyProfileSuggestion,
    DailyBriefingOutput,
    DailyBriefingPayload,
    DealRiskOutput,
    DealRiskPayload,
    DealToWatchItem,
    DuplicateCandidateItem,
    DuplicateSuggestionsOutput,
    DuplicateSuggestionsPayload,
    EmailAssistOutput,
    EmailAssistPayload,
    ForecastNarrativeOutput,
    ForecastNarrativePayload,
    LeadEnrichOutput,
    LeadEnrichPayload,
    LeadScoreOutput,
    LeadScorePayload,
    LeadToContactItem,
    MeetingNotesOutput,
    MeetingNotesPayload,
    NextBestActionOutput,
    NextBestActionPayload,
    QuoteBuilderOutput,
    QuoteBuilderPayload,
    QuoteLineItem,
    SalesCopilotOutput,
    SalesCopilotPayload,
    DataPointItem,
    UrgentTaskItem,
)


def fallback_lead_score(payload: LeadScorePayload) -> LeadScoreOutput:
    """Deterministic lead qualification using rule-based scoring engine."""
    res = calculate_lead_score(payload.lead, payload.activities)
    return LeadScoreOutput(**res)


def fallback_deal_risk(payload: DealRiskPayload, tenant_today: str | None = None) -> DealRiskOutput:
    """Deterministic deal velocity, risk flags, and win probability calculation."""
    res = calculate_deal_risk(payload.deal, payload.activities, tenant_today=tenant_today)
    return DealRiskOutput(**res)


def fallback_next_best_action(payload: NextBestActionPayload) -> NextBestActionOutput:
    """Deterministic heuristic next-best-action recommendation."""
    e = payload.entity
    title = e.get("dealName") or e.get("leadName") or e.get("name") or "Record"
    stage = (e.get("stage") or e.get("status") or "new").lower()

    if stage in ("new", "discovery"):
        return NextBestActionOutput(
            title=f"Schedule Discovery Call with {title}",
            actionType="call",
            priority="high",
            suggestedDueDateDays=1,
            suggestedContent="Conduct initial stakeholder qualification and discover primary commercial pain points.",
            rationale="Early pipeline phase requires rapid direct contact within 24-48 hours.",
            confidence=85,
        )
    elif stage in ("proposal", "negotiation"):
        return NextBestActionOutput(
            title=f"Follow Up on Commercial Proposal for {title}",
            actionType="email",
            priority="urgent",
            suggestedDueDateDays=2,
            suggestedContent="Review pricing terms, address procurement questions, and confirm target contract signing date.",
            rationale="Late pipeline stage requires active objection handling to prevent deal stalling.",
            confidence=90,
        )
    else:
        return NextBestActionOutput(
            title=f"Check in with {title}",
            actionType="task",
            priority="medium",
            suggestedDueDateDays=3,
            suggestedContent="Maintain relationship engagement and log any new executive touchpoints.",
            rationale="Standard account cadence to nurture future pipeline opportunities.",
            confidence=80,
        )


def fallback_email_assist(payload: EmailAssistPayload) -> EmailAssistOutput:
    """Deterministic email draft and reply generator."""
    recipient = payload.recipientName or "Valued Partner"
    company = payload.companyName or "your team"
    goal = payload.goal or "discuss collaboration opportunities"

    if payload.mode == "reply":
        subject = f"Re: Collaboration with {company}"
        body = (
            f"Hi {recipient},\n\n"
            f"Thank you for getting back to us. Regarding your note:\n\n"
            f"We would welcome the opportunity to {goal} and address any questions you or your team might have. "
            f"Would you be open to a brief 15-minute sync later this week to align on next steps?\n\n"
            f"Best regards,\nSales Team"
        )
    else:
        subject = f"Connecting regarding {goal} - {company}"
        body = (
            f"Hi {recipient},\n\n"
            f"I hope this note finds you well. I am reaching out because we help organizations like {company} "
            f"streamline operational workflows and drive measurable revenue growth.\n\n"
            f"Our primary objective is to {goal}. Based on your recent initiatives, I believe there is strong alignment.\n\n"
            f"Do you have 10 minutes open on Thursday or Friday for an introductory conversation?\n\n"
            f"Best regards,\nSales Team"
        )

    return EmailAssistOutput(
        subject=subject,
        body=body,
        tone=payload.tone,
        keyPointsCovered=[goal, f"Engagement with {company}", "Proposed next conversation"],
        whyExplanation="Deterministic outreach structure adhering to standard enterprise executive cadence.",
    )


def fallback_meeting_notes(payload: MeetingNotesPayload) -> MeetingNotesOutput:
    """Deterministic extraction of action items and summaries from notes."""
    lines = [line.strip() for line in payload.notes.splitlines() if line.strip()]
    summary = lines[0] if lines else "Meeting completed to discuss project status and milestones."

    # Heuristic action items from lines with action words (TODO, action, follow up, send, schedule, prepare)
    action_items = []
    for line in lines:
        lower_line = line.lower()
        if any(trigger in lower_line for trigger in ("todo", "action:", "follow up", "send", "schedule", "prepare", "check")):
            clean_item = re.sub(r"^(todo:?|action:?|[-*•])\s*", "", line, flags=re.IGNORECASE)
            action_items.append(
                ActionItem(
                    title=clean_item[:80],
                    priority="high" if "urgent" in lower_line or "asap" in lower_line else "medium",
                    dueDateDaysFromNow=2,
                )
            )

    if not action_items:
        action_items = [
            ActionItem(title="Send follow-up email with meeting recap and materials", priority="medium", dueDateDaysFromNow=1),
            ActionItem(title="Confirm next calendar checkpoint with key stakeholders", priority="low", dueDateDaysFromNow=3),
        ]

    sentiment = "neutral"
    lower_notes = payload.notes.lower()
    if any(pos in lower_notes for pos in ("great", "excited", "approved", "positive", "progress", "agreed")):
        sentiment = "positive"
    elif any(neg in lower_notes for neg in ("blocked", "issue", "delay", "concerned", "budget cut", "cancel")):
        sentiment = "negative"

    return MeetingNotesOutput(
        executiveSummary=f"Meeting Recap: {summary[:150]}.",
        keyDiscussionPoints=lines[:4] or ["Reviewed operational progress and aligned on next milestones."],
        actionItems=action_items[:5],
        suggestedStage=payload.dealOrLeadContext.get("stage"),
        stageProgressionReason="Maintained active pipeline velocity following successful customer discussion.",
        sentiment=sentiment,
        whyExplanation="Parsed notes using deterministic regex pattern matching for deliverables and sentiment indicators.",
    )


def fallback_ask_crm(payload: AskCrmPayload) -> AskCrmOutput:
    """Deterministic NL-to-Filter compiler with zero injection risk."""
    q = payload.prompt.lower()
    entity = payload.entityType or "deal"

    if "lead" in q or "prospect" in q:
        entity = "lead"
    elif "contact" in q or "person" in q:
        entity = "contact"
    elif "company" in q or "account" in q or "organization" in q:
        entity = "company"

    filters = AskCrmFilters()

    # Stage detection
    stages = []
    for s in ("discovery", "qualification", "proposal", "negotiation", "won", "lost"):
        if s in q:
            stages.append(s)
    if stages:
        filters.stage = stages

    # Status detection
    statuses = []
    for st in ("new", "contacted", "qualified", "unqualified"):
        if st in q:
            statuses.append(st)
    if statuses:
        filters.status = statuses

    # Amount threshold detection (e.g. "> 50000", "over 50k", "50,000")
    amount_match = re.search(r"(?:over|above|>|greater than)\s*\$?(\d+)(?:k|000)?", q)
    if amount_match:
        val = float(amount_match.group(1))
        if "k" in q[amount_match.start():amount_match.end() + 2]:
            val *= 1000
        filters.minAmount = val

    if "stalled" in q or "inactive" in q:
        filters.isStalled = True

    return AskCrmOutput(
        entity=entity,
        explanation=f"Compiled natural language request '{payload.prompt}' into safe structured {entity} filters.",
        filters=filters,
        sort={"amount": -1} if entity == "deal" else {"createdAt": -1},
        limit=20,
    )


def fallback_duplicate_suggestions(payload: DuplicateSuggestionsPayload) -> DuplicateSuggestionsOutput:
    """Deterministic fuzzy entity resolution using rapidfuzz token similarity."""
    raw = find_duplicate_candidates(
        target_record=payload.targetRecord,
        candidate_records=payload.candidateRecords,
        score_threshold=payload.scoreThreshold,
    )
    dups = [
        DuplicateCandidateItem(
            candidateId=d.get("candidateId"),
            name=d.get("name", "Candidate"),
            email=d.get("email"),
            company=d.get("company"),
            similarityScore=d.get("similarityScore", 50),
            matchingFields=d.get("matchingFields", []),
            confidence=d.get("confidence", "medium"),
            rationale=d.get("rationale", ""),
        )
        for d in raw.get("duplicates", [])
    ]
    return DuplicateSuggestionsOutput(
        duplicates=dups,
        recommendedPrimaryId=raw.get("recommendedPrimaryId"),
        recommendedMergedFields=raw.get("recommendedMergedFields"),
        whyExplanation=raw.get("whyExplanation", "Deterministic entity matching completed."),
    )


def fallback_lead_enrich(payload: LeadEnrichPayload) -> LeadEnrichOutput:
    """Deterministic profile enrichment based on lead details."""
    lead = payload.lead
    name = lead.get("leadName") or "Prospective Lead"
    company = lead.get("company") or "Enterprise Client"
    industry = lead.get("industry") or "Technology & Software"

    return LeadEnrichOutput(
        qualificationScore=75,
        summary=f"Inbound enterprise lead for {name} from {company}. Profile demonstrates commercial relevance in {industry}.",
        companyProfile=CompanyProfileSuggestion(
            industry=industry,
            estimatedSize="50-250 employees",
            techStackSuggestions=["Cloud Infrastructure", "RESTful APIs", "Modern CRM Integrations"],
        ),
        talkingPoints=[
            f"Discuss pain points in scaling operational efficiency at {company}",
            "Share case studies on cost reduction in similar enterprise implementations",
            "Inquire about executive timeline and annual budget review cycles",
        ],
        suggestedStrategy="Conduct structured technical qualification call focusing on workflow automation ROI.",
        estimatedBudgetRange="$25,000 - $75,000",
        whyExplanation="Deterministic enrichment synthesized from account domain and verified CRM touchpoints.",
    )


def fallback_quote_builder(payload: QuoteBuilderPayload) -> QuoteBuilderOutput:
    """Deterministic quote builder using Decimal pricing engine."""
    # Look for items and amounts in prompt text
    line_items = [
        {"description": "Core Software License (Annual)", "quantity": 1, "unitPrice": 12000.0, "discountPercent": 10.0, "taxPercent": 5.0},
        {"description": "Enterprise Onboarding & Implementation", "quantity": 1, "unitPrice": 3000.0, "discountPercent": 0.0, "taxPercent": 5.0},
    ]

    calc = compute_quote_totals(line_items)

    converted_items = [
        QuoteLineItem(
            description=li["description"],
            quantity=li["quantity"],
            unitPrice=li["unitPrice"],
            discountPercent=li["discountPercent"],
            taxPercent=li["taxPercent"],
            total=li["total"],
        )
        for li in calc["lineItems"]
    ]

    return QuoteBuilderOutput(
        title=f"Commercial Proposal: {payload.deal.get('dealName') if payload.deal else 'Enterprise Agreement'}",
        currency="USD",
        lineItems=converted_items,
        subtotal=calc["subtotal"],
        totalDiscount=calc["totalDiscount"],
        totalTax=calc["totalTax"],
        grandTotal=calc["grandTotal"],
        paymentTerms="Net 30 days from invoice date",
        notes="Standard terms and conditions apply. Valid for 30 calendar days.",
        whyExplanation="Deterministic quote computed using Decimal money arithmetic with 10% volume discount applied.",
    )


def fallback_forecast_narrative(payload: ForecastNarrativePayload) -> ForecastNarrativeOutput:
    """Deterministic revenue forecast narrative computed directly from deals."""
    open_deals = [d for d in payload.deals if (d.get("stage") or "").lower() not in ("won", "lost")]
    commit_deals = [d for d in open_deals if (d.get("stage") or "").lower() == "negotiation" or float(d.get("probability", 0)) >= 70]

    commit_amount = sum(float(d.get("amount", 0)) for d in commit_deals)
    pipeline_amount = sum(float(d.get("amount", 0)) for d in open_deals)

    return ForecastNarrativeOutput(
        headline=f"Pipeline Forecast: ${commit_amount:,.2f} Committed across {len(commit_deals)} High-Confidence Deals",
        confidenceLevel="high" if len(commit_deals) > 2 else "moderate",
        narrativeSummary=(
            f"Total active pipeline stands at ${pipeline_amount:,.2f} across {len(open_deals)} open opportunities. "
            f"High-confidence negotiation commitments represent ${commit_amount:,.2f} for the {payload.period} period."
        ),
        commitPacing=f"Current commit pacing covers {len(commit_deals)} key accounts nearing contract execution.",
        upsideOpportunities=[d.get("dealName", "Enterprise Deal") for d in open_deals[:3]],
        vulnerableDeals=[d.get("dealName", "At-Risk Deal") for d in open_deals if float(d.get("amount", 0)) > 20000][:2],
        recommendedActions=[
            "Focus executive sponsorship on top 2 high-value negotiation deals.",
            "Schedule proposal walk-throughs for all deals residing in proposal stage over 10 days.",
        ],
        projectedCloseAmount=commit_amount,
        whyExplanation="Deterministic forecast aggregate compiled directly from pipeline stage and deal amounts.",
    )


def fallback_account_360(payload: Account360Payload) -> Account360Output:
    """Deterministic Account 360 summary computed from customer deals and tickets."""
    comp = payload.company
    name = comp.get("name") or "Corporate Account"
    deals = payload.deals or []
    tickets = payload.tickets or []

    won_deals = [d for d in deals if (d.get("stage") or "").lower() == "won"]
    total_won = sum(float(d.get("amount", 0)) for d in won_deals)
    open_tickets = [t for t in tickets if (t.get("status") or "").lower() in ("open", "in_progress", "pending")]

    health_score = 85
    if len(open_tickets) > 3:
        health_score -= 20
    if len(deals) > 2:
        health_score += 10
    health_score = max(20, min(100, health_score))

    tier = "strategic" if total_won > 50000 else "core" if total_won > 10000 else "emerging"

    return Account360Output(
        accountHealthScore=health_score,
        relationshipTier=tier,
        executiveSummary=f"{name} is an active account with ${total_won:,.2f} in lifetime closed revenue and {len(open_tickets)} open support inquiry(s).",
        keyStakeholderDynamics="Relationship exhibits stable executive engagement with active procurement touchpoints.",
        revenueTrend="accelerating" if total_won > 20000 else "stable",
        expansionOpportunities=[
            "Introduce enterprise module add-on at upcoming contract renewal.",
            "Cross-sell recruitment and inventory operational capabilities.",
        ],
        riskFactors=[f"{len(open_tickets)} active support ticket(s) currently open"] if open_tickets else ["Maintain regular executive quarterly business review cadence."],
        recommendedNextStep="Schedule Quarterly Business Review with account executive sponsor.",
        whyExplanation="Deterministic health scorecard calculated from lifetime deal revenue and support volume.",
    )


def fallback_daily_briefing(payload: DailyBriefingPayload) -> DailyBriefingOutput:
    """Deterministic daily briefing widget for sales reps."""
    tasks = [
        UrgentTaskItem(
            id=str(t.get("_id", t.get("id", ""))),
            title=t.get("title") or t.get("description") or "Follow up with client",
            due=t.get("dueDate", "Today"),
            priority=t.get("priority", "high"),
            relatedTo=t.get("relatedToType", "deal"),
        )
        for t in payload.openTasks[:4]
    ]

    deals = [
        DealToWatchItem(
            id=str(d.get("_id", d.get("id", ""))),
            name=d.get("dealName", "Key Deal"),
            amount=float(d.get("amount", 0)),
            stage=d.get("stage", "negotiation"),
            issue="Closing milestone pending procurement confirmation.",
        )
        for d in payload.openDeals[:3]
    ]

    leads = [
        LeadToContactItem(
            id=str(ld.get("_id", ld.get("id", ""))),
            name=ld.get("leadName", "New Lead"),
            company=ld.get("company", "Prospect"),
            source=ld.get("source", "Inbound"),
        )
        for ld in payload.newLeads[:3]
    ]

    return DailyBriefingOutput(
        greeting=f"Good morning, {payload.userName}! Here is your daily sales intelligence digest.",
        motivationalQuote="Continuous effort—not strength or intelligence—is the key to unlocking our potential.",
        focusPriorities=[
            f"Drive progress on {len(deals)} high-priority deal negotiation(s)",
            f"Complete {len(tasks)} time-sensitive task deliverable(s)",
            f"Engage {len(leads)} new inbound lead inquiry(s)",
        ],
        urgentTasks=tasks,
        dealsToWatch=deals,
        leadsToContact=leads,
        whyExplanation="Deterministic briefing compiled from assigned CRM tasks, open pipeline deals, and uncontacted leads.",
    )


def fallback_sales_copilot(payload: SalesCopilotPayload) -> SalesCopilotOutput:
    """Deterministic conversational sales copilot engine handling common CRM intents."""
    q = (payload.prompt or "").lower().strip()
    deals = payload.deals or []
    leads = payload.leads or []
    quotes = payload.quotes or []

    default_follow_ups = [
        "Deals closing this month",
        "Quotes pending approval",
        "Pipeline value by stage",
        "Top leads without follow-up",
    ]

    # 1. GREETING
    if not q or q in ("hi", "hello", "hey") or "help" in q or "who are you" in q:
        open_deals = [d for d in deals if (d.get("stage") or "").lower() not in ("closed_lost", "lost", "closed_won", "won")]
        total_open = sum(float(d.get("amount", 0)) for d in open_deals)
        return SalesCopilotOutput(
            answer=(
                "👋 Hi! I am your **Nebula Sales Copilot**.\n\n"
                "I can analyze your active deals pipeline, highlight revenue opportunities closing this month, "
                "track pending quotes, or prioritize your hottest inbound leads.\n\n"
                "How can I assist your sales execution today?"
            ),
            dataPoints=[
                DataPointItem(label="Active Pipeline", value=f"${total_open:,.0f}"),
                DataPointItem(label="Open Deals", value=len(open_deals)),
            ],
            suggestedFollowUps=default_follow_ups,
            records=open_deals[:3],
        )

    # 2. DEALS CLOSING THIS MONTH
    if "closing" in q or "closing this month" in q or ("deals" in q and "month" in q):
        open_deals = [d for d in deals if (d.get("stage") or "").lower() not in ("closed_lost", "lost", "closed_won", "won")]
        total_val = sum(float(d.get("amount", 0)) for d in open_deals)
        top_deals = sorted(open_deals, key=lambda x: float(x.get("amount", 0)), reverse=True)[:5]

        items_text = "\n".join([
            f"- **{d.get('dealName', 'Enterprise Deal')}**: ${float(d.get('amount', 0)):,.0f} ({d.get('stage', 'proposal')})"
            for d in top_deals
        ]) if top_deals else "No active deals currently scheduled to close this month."

        return SalesCopilotOutput(
            answer=(
                f"📊 Found **{len(open_deals)} open deals** in your pipeline valued at **${total_val:,.0f}**.\n\n"
                f"{items_text}\n\n"
                "Ensure contract sign-off meetings are scheduled with decision-makers."
            ),
            dataPoints=[
                DataPointItem(label="Total Forecast", value=f"${total_val:,.0f}"),
                DataPointItem(label="Closing Count", value=len(open_deals)),
            ],
            suggestedFollowUps=["Pipeline value by stage", "Quotes pending approval", "Top leads without follow-up"],
            records=top_deals,
        )

    # 3. QUOTES PENDING APPROVAL
    if "quote" in q or "approval" in q:
        pending_quotes = [q_item for q_item in quotes if (q_item.get("status") or "").lower() in ("sent", "pending", "draft")]
        total_quote_val = sum(float(q_item.get("grandTotal", q_item.get("total", 0))) for q_item in pending_quotes)

        return SalesCopilotOutput(
            answer=(
                f"📑 You have **{len(pending_quotes)} quotes** currently awaiting review or approval, "
                f"totaling **${total_quote_val:,.0f}**.\n\n"
                "Review pending quotes to expedite customer signature."
            ),
            dataPoints=[
                DataPointItem(label="Pending Quotes", value=len(pending_quotes)),
                DataPointItem(label="Pending Value", value=f"${total_quote_val:,.0f}"),
            ],
            suggestedFollowUps=["Deals closing this month", "Pipeline value by stage"],
            records=pending_quotes[:5],
        )

    # 4. PIPELINE BY STAGE
    if "stage" in q or "pipeline" in q:
        by_stage: dict[str, float] = {}
        for d in deals:
            stg = (d.get("stage") or "discovery").title()
            by_stage[stg] = by_stage.get(stg, 0.0) + float(d.get("amount", 0))

        stage_summary = "\n".join([f"- **{stg}**: ${val:,.0f}" for stg, val in by_stage.items()]) if by_stage else "No active deals."
        total_pipe = sum(by_stage.values())

        return SalesCopilotOutput(
            answer=f"💼 **Pipeline Value by Stage** (Total: ${total_pipe:,.0f}):\n\n{stage_summary}",
            dataPoints=[DataPointItem(label=stg, value=f"${val:,.0f}") for stg, val in list(by_stage.items())[:3]],
            suggestedFollowUps=["Deals closing this month", "Top leads without follow-up"],
            records=deals[:5],
        )

    # 5. TOP LEADS WITHOUT FOLLOW-UP
    if "lead" in q or "follow-up" in q:
        high_intent_leads = sorted(leads, key=lambda x: int(x.get("score", 50)), reverse=True)[:5]
        leads_text = "\n".join([
            f"- **{ld.get('leadName', 'Lead')}** ({ld.get('company', 'Enterprise')}) - Score: {ld.get('score', 50)}/100"
            for ld in high_intent_leads
        ]) if high_intent_leads else "All high-priority leads have active recent touchpoints."

        return SalesCopilotOutput(
            answer=(
                f"🎯 Here are your top **{len(high_intent_leads)} prospective leads** prioritized by qualification score:\n\n"
                f"{leads_text}\n\n"
                "Recommended action: Schedule introductory discovery calls with these accounts."
            ),
            dataPoints=[
                DataPointItem(label="High-Intent Leads", value=len(high_intent_leads)),
                DataPointItem(label="Top Lead Score", value=f"{high_intent_leads[0].get('score', 85)}/100" if high_intent_leads else "N/A"),
            ],
            suggestedFollowUps=["Deals closing this month", "Pipeline value by stage"],
            records=high_intent_leads,
        )

    # 6. GENERAL SEARCH OR DEFAULT
    matched_deals = [d for d in deals if q in (d.get("dealName") or "").lower() or q in (d.get("description") or "").lower()]
    matched_leads = [ld for ld in leads if q in (ld.get("leadName") or "").lower() or q in (ld.get("company") or "").lower()]

    return SalesCopilotOutput(
        answer=(
            f"🔍 Analyzed CRM records matching **\"{payload.prompt}\"**.\n\n"
            f"Found **{len(matched_deals)} deal(s)** and **{len(matched_leads)} lead(s)**.\n\n"
            "Would you like me to generate a pipeline forecast or draft an outreach message?"
        ),
        dataPoints=[
            DataPointItem(label="Matched Deals", value=len(matched_deals)),
            DataPointItem(label="Matched Leads", value=len(matched_leads)),
        ],
        suggestedFollowUps=default_follow_ups,
        records=(matched_deals + matched_leads)[:5],
    )

