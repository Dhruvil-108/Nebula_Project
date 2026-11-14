# Nebula HUB — Customer Relationship Management (CRM) Documentation Index

**Current Release:** Phase 8 Complete (Enterprise Architecture & Full Suite)  
**Target Platform:** Nebula Enterprise Hub (React 19 / Node.js / MongoDB)

---

## 1. Documentation Index & Map

| Document | Purpose & Content Scope |
|---|---|
| [FULL_MODULE_COMPREHENSIVE_GUIDE.md](FULL_MODULE_COMPREHENSIVE_GUIDE.md) | Master technical & functional blueprint covering all CRM capabilities, architectural decisions, and end-to-end specifications. |
| [../AI_FEATURES_DOCUMENTATION.md](../AI_FEATURES_DOCUMENTATION.md) | Comprehensive cross-module AI features guide, language analysis (Node.js vs Python), multi-provider architecture, and deterministic fallback specs. |
| [UI_FLOW_DOCUMENTATION.md](UI_FLOW_DOCUMENTATION.md) | Complete UI screen-by-screen walkthrough, design token system (Nebula Light 2.0), navigation tree, modal flows, and slide-over drawers. |
| [USE_CASE_DIAGRAMS.md](USE_CASE_DIAGRAMS.md) | Formal Mermaid UML use case diagrams partitioned by system actor: Sales Representative, Sales Manager, Finance Officer, Administrator, and AI Engine. |
| [BACKEND_FLOW.md](BACKEND_FLOW.md) | Complete Data Model ERD (14+ collections), comprehensive REST API reference, Quote $\to$ Order $\to$ Invoice sequence, workflow engine, AI service flow, and RBAC matrix. |
| [CRM_MODULE_FLOW_AND_ARCHITECTURE.md](CRM_MODULE_FLOW_AND_ARCHITECTURE.md) | Master high-level topology, state machines, dual-tier atomic conversion mechanics, deterministic fallback matrices, and cross-module bridges. |
| [BACKEND_ARCHITECTURE_DOCUMENTATION.md](BACKEND_ARCHITECTURE_DOCUMENTATION.md) | Deep-dive backend engineering specifications, Mongoose schema details, compound indexing strategies, and transactional rollback logic. |
| [USE_CASE_DIAGRAMS_AND_TEACHER_EXPLANATION.md](USE_CASE_DIAGRAMS_AND_TEACHER_EXPLANATION.md) | Academic presentation guide for Charusat CSPIT CSE Sem 7 viva defense, architectural justifications, design patterns, and oral response scripts. |

---

## 2. Executive Overview

The **Nebula CRM Module** is an enterprise-grade, multi-tenant revenue operations platform natively integrated into **Nebula HUB**. Spanning the entire sales cycle—from omnichannel inbound prospect capture and AI-augmented qualification to CPQ quoting, automated workflows, and executive forecasting—the CRM module guarantees strict multi-tenant isolation, real-time reactive drag-and-drop interfaces, and intelligent copilot assistance.

### Key Architecture Pillars

1. **Strict Multi-Tenancy**: Zero cross-tenant data leakage via automated query scoping (`organizationId` injection with `scopedFilter`).
2. **Dual-Tier Atomic Conversions**: Converts qualified leads into verified Contacts, Accounts, and Deals within a single MongoDB ACID transaction session (with sequential compensating rollbacks on standalone deployments).
3. **Interactive Drag-and-Drop Pipeline**: Sensor-driven Kanban board powered by `@dnd-kit/core` with optimistic UI updates and live stage-level aggregation counters.
4. **CPQ & Billing Lifecycle**: Full Configure, Price, Quote engine with line-item discounts, approval gates, inventory checks, and 1-click conversion to Sales Orders and Invoices.
5. **Account 360 & Health Metrics**: Real-time customer health scores calculated from deal history, activity frequency, and open support tickets.
6. **Reactive Workflow Engine**: Event-driven automation processor supporting trigger conditions, task generation, email dispatch, and webhook execution.
7. **Predictive Analytics & Forecasting**: Weighted pipeline modeling, sales quota attainment tracking, funnel velocity, and win/loss diagnostic analytics.
8. **Nebula CRM Copilot (AI Engine)**: 12 specialized AI features (lead scoring, deal risk, next-best-action, natural-language "Ask CRM", meeting summaries, and quote synthesis) backed by deterministic rules-based fallbacks.

---

## 3. Module Capabilities Matrix

| Entity / Domain | Functional Scope | Primary Key / Indexing | Key Capabilities |
|---|---|---|---|
| **Leads** | Inbound prospect capture & intake | `_id`, `{organizationId, status}`, `{organizationId, owner}` | 6 sources, BANT qualification, AI lead scoring with reasons, 1-click atomic conversion |
| **Kanban Pipeline** | Visual opportunity management | Kanban stage buckets (7 stages) | `@dnd-kit` drag-and-drop, optimistic state mutex, stage revenue rollups, automated `wonAt` revenue tagging |
| **Deals** | Sales opportunity tracking | `_id`, `{organizationId, stage}`, `{organizationId, salesperson}` | Probability weighting, close date forecasting, AI deal risk & stalled detection |
| **Contacts** | Decision makers & stakeholders | `_id`, `{organizationId, companyId}`, `{organizationId, owner}` | Primary stakeholder designation, reverse-linked deals, unified activity history |
| **Companies** | Corporate accounts & clients | `_id`, `{organizationId, name}` | Case-insensitive deduplication, multi-contact rollups, Account 360 overview, customer health scoring |
| **Quotes & CPQ** | Pricing & proposal builder | `_id`, `{organizationId, quoteNumber}`, `{organizationId, dealId}` | Line items, automated tax & discount calculation, discount approval threshold, AI natural-language builder |
| **Activities** | Omnichannel audit timeline | `{organizationId, relatedToType, relatedToId, createdAt: -1}` | Polymorphic relation (`lead`, `contact`, `company`, `deal`), interactive task checkboxes, meeting notes summarizer |
| **Workflows** | Event-driven automation | `{organizationId, triggerEvent}`, `{organizationId, isActive}` | Trigger on create/update, conditional criteria, auto-task creation, automated email notifications |
| **Analytics** | Forecasting & quota tracking | `{organizationId, period}`, `{organizationId, userId}` | Weighted pipeline calculation, rep quota leaderboard, win/loss cohort diagnostics, funnel stage velocity |
| **AI Copilot** | Cognitive sales assistance | `{organizationId, targetType, targetId}`, SHA-256 cache | Daily briefing widget, natural-language search ("Ask CRM"), email reply drafter, duplicate detector, rules fallback |

---

## 4. Technology Stack Alignment

| Layer | Technologies Used | Architecture Pattern |
|---|---|---|
| **Frontend Framework** | React 19 / Vite / TypeScript | Component-driven architecture, strictly typed API contracts |
| **Styling & Design Tokens** | Tailwind CSS / Framer Motion / Lucide Icons | Nebula Light 2.0 design tokens, glassmorphism, responsive drawers & modals |
| **Drag & Drop** | `@dnd-kit/core` / `@dnd-kit/utilities` | Sensor-based drag-and-drop with optimistic mutations |
| **Server State & Cache** | TanStack Query v5 (`@tanstack/react-query`) | Query key invalidation, cache hydration, background refetching |
| **Backend Runtime** | Node.js (v18+) / Express.js | Controller-Service-Repository architecture with middleware pipeline |
| **Database & ODM** | MongoDB / Mongoose | Multi-tenant compound indexes, aggregation pipelines, ACID transaction sessions |
| **Validation Layer** | Zod / Express Validator | Schema validation on API inputs and LLM structured outputs |
| **AI & LLM Services** | Google Gemini 2.5 Flash API | Structured JSON outputs, SHA-256 caching, per-tenant rate limits, deterministic rules fallback |
| **Security & RBAC** | JWT Access Tokens / RBAC Middleware | `requireAuth` + `requireModuleAccess('crm', action)` + `scopedFilter` |

---

## 5. Frontend Route Reference

Once the Nebula application is running, the CRM module routes are accessible under `/dashboard/crm/*`:

| Route Path | View / Component | Primary Actions |
|---|---|---|
| `/dashboard/crm/pipeline` | Pipeline Kanban | Drag-and-drop deals, inspect stage values, filter by rep/period |
| `/dashboard/crm/leads` | Leads Directory | Intake new leads, review AI scores, launch 1-click atomic conversion |
| `/dashboard/crm/deals` | Deals Table View | Filter by stage/amount, sort opportunities, inspect win probability |
| `/dashboard/crm/contacts` | Contacts Directory | Manage customer stakeholders, view associated accounts |
| `/dashboard/crm/companies` | Companies Directory | Company list, tier groupings, drill down into Account 360 |
| `/dashboard/crm/companies/:id` | Account 360 View | Customer health score, linked contacts, deal history, open tickets |
| `/dashboard/crm/quotes` | Quotes & CPQ View | Draft proposals, trigger AI natural language quote builder, convert to order |
| `/dashboard/crm/analytics` | Analytics & Forecasting | Weighted pipeline, rep quota attainment leaderboard, win/loss diagnostic |
| `/dashboard/crm/workflows` | Workflow Automation | Configure trigger-action automation rules, toggle active status |
| `/dashboard/crm/settings` | CRM Settings & Custom Fields | Configure custom attributes, define lead routing assignment rules |

---

## 6. Automated Test Suites & Verification

The CRM module includes comprehensive test runners verifying business logic, API integrity, and AI fallback behavior:

```bash
# Run Core Module Verification (Phases 1-6)
cd Backend
node src/verify_all_modules.js

# Run Phase 7 AI Service & Insights Verification Suite
cd Backend
node src/scripts/test_phase7_crm_ai.js

# Run Frontend Type-Check & Production Build
cd Frontend
npm run build
```
