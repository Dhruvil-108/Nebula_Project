# Nebula HUB — Prompt Registry & Model Specification

All prompts use model **`openai/gpt-oss-120b`** via Groq, with calibrated `reasoning_effort` and strict schema enforcement.

| Task ID | Prompt Version | `reasoning_effort` | Description | Input Variables | Strict Schema |
|---|---|---|---|---|---|
| `lead_scoring` | `v1.0` | `medium` | Score lead profile & engagement history | `lead`, `activities` | `LeadScoreOutput` |
| `deal_risk` | `v1.0` | `high` | Predict deal stall risk & win probability | `deal`, `activities` | `DealRiskOutput` |
| `next_best_action` | `v1.0` | `medium` | Formulate contextual sales outreach action | `entityType`, `entity`, `activities` | `NextBestActionOutput` |
| `email_draft` | `v1.0` | `low` | Generate tone-calibrated sales email draft | `mode`, `recipientName`, `companyName`, `goal`, `tone` | `EmailAssistOutput` |
| `meeting_notes` | `v1.0` | `medium` | Parse unstructured call notes into action items | `notes`, `dealOrLeadContext` | `MeetingNotesOutput` |
| `ask_crm_filter` | `v1.0` | `medium` | Translate natural query into MongoDB filters | `prompt`, `entityType` | `AskCrmOutput` |
| `duplicate_merge` | `v1.0` | `medium` | Suggest record merge field strategy | `targetRecord`, `candidateRecords` | `DuplicateSuggestionsOutput` |
| `lead_enrich` | `v1.0` | `medium` | Deep company tech stack & sizing inference | `lead`, `activities` | `LeadEnrichOutput` |
| `quote_builder` | `v1.0` | `high` | Extract CPQ line items from prose | `prompt`, `deal`, `company` | `QuoteBuilderOutput` |
| `sales_forecast` | `v1.0` | `high` | Synthesize revenue targets & pipeline velocity | `wonTotal`, `commitTotal`, `openDeals` | `ForecastNarrativeOutput` |
| `account_360` | `v1.0` | `medium` | Synthesize multi-source account health | `company`, `contacts`, `deals`, `tickets` | `Account360Output` |
| `daily_briefing` | `v1.0` | `medium` | Formulate morning action digest | `userName`, `pendingTasks`, `openDeals` | `DailyBriefingOutput` |
| `resume_parser` | `v1.0` | `medium` | Extract skills & work history from resume | `resumeText`, `rawFileName` | `ResumeParserOutput` |
| `candidate_match` | `v1.0` | `high` | Blind candidate qualification evaluation | `candidateProfile`, `jobRequirements` | `CandidateMatchOutput` |
| `jd_synthesize` | `v1.0` | `medium` | Draft inclusive job description & DEI check | `title`, `department`, `keySkills` | `JdSynthesizeOutput` |
| `interview_questions` | `v1.0` | `medium` | Generate competency questions with rubrics | `jobTitle`, `skills`, `roundType` | `InterviewKitOutput` |
| `linkedin_post` | `v1.0` | `low` | Generate recruitment social post | `jobTitle`, `companyName`, `tone` | `LinkedInPostOutput` |
| `social_posts` | `v1.0` | `low` | Generate omnichannel job broadcast copy | `jobTitle`, `companyName`, `locationText` | `SocialPostsOutput` |
| `recruiter_copilot` | `v1.0` | `high` | Synthesize candidate panel evaluation | `jobOpening`, `candidates`, `query` | `RecruiterCopilotOutput` |
| `receipt_ocr` | `v1.0` | `medium` | Extract transaction totals from receipt OCR | `receiptBase64`, `rawText`, `categoryNames` | `ReceiptOcrOutput` |
| `expense_nl_parse` | `v1.0` | `medium` | Parse expense string with relative dates | `text`, `categoryNames` | `ExpenseNlParseOutput` |
| `spend_copilot` | `v1.0` | `high` | Natural language spend analytics | `prompt`, `claims`, `budgets` | `SpendCopilotOutput` |
| `demand_forecast` | `v1.0` | `high` | Inventory replenishment & run rate narrative | `itemId`, `consumptionSeries`, `onHandStock` | `DemandForecastOutput` |
| `requisition_builder` | `v1.0` | `low` | Purchase requisition compiler | `itemsToReorder`, `departmentId` | `RequisitionBuilderOutput` |
| `doc_ocr` | `v1.0` | `medium` | PO / Delivery Challan OCR validation | `documentBase64`, `rawText` | `DocOcrOutput` |
| `stock_anomaly` | `v1.0` | `medium` | Shrinkage & scrap anomaly narrative | `items`, `ledgers`, `grns` | `StockAnomalyOutput` |
| `supplier_score` | `v1.0` | `medium` | Supplier scorecard performance synthesis | `supplierId`, `purchaseOrders`, `deliveries` | `SupplierScoreOutput` |
| `inventory_copilot` | `v1.0` | `high` | Natural language inventory operations query | `prompt`, `items`, `anomalies` | `InventoryCopilotOutput` |

---

## Prompt Principles
1. **Zero Raw Arithmetic in Prompt:** Prompts instruct the LLM to extract items and describe trends, while Python engines (`Decimal`, `numpy`, `statsmodels`) compute totals, taxes, margins, days of supply, and z-scores.
2. **PII Masking:** Prompts receive pre-sanitized text where sensitive identity numbers or malicious prompt injection patterns have been neutralized.
3. **Reasoning Exclusion:** Responses never return internal reasoning blocks to client applications.

