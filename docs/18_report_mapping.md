# Chapter 18: University Project Report Mapping Guide

**Document Reference:** `DOC-18-REPORT-MAPPING`  
**Classification:** Academic Final-Year Project Report Assembly Guide  
**Target Institution:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
**Program:** Bachelor of Technology (B.Tech) in Computer Science & Engineering  
**System Name:** Nebula HUB  

---

## 18.1 Master Chapter Mapping Table

This document provides a direct structural mapping between the modular documentation files located in `/docs` and the standard final-year B.Tech project report dissertation format prescribed by the university.

*Table 18.1: Documentation File to Academic Project Report Chapter Mapping.*

| Report Chapter Title | Standard Thesis Section | Source Documentation File in `/docs` | Primary Content & Technical Deliverables |
|---|---|---|---|
| **Chapter 1: Introduction** | 1.1 Abstract & Overview<br/>1.2 Problem Statement<br/>1.3 Objectives & Scope | `01_project_overview.md` | Formal project abstract, industrial problem statement, operational objectives, project limitations, target user personas, and architectural novelty. |
| **Chapter 2: Literature & Technology Review** | 2.1 Technology Stack<br/>2.2 Related Systems Review<br/>2.3 Architectural Comparison | `00_discovery_summary.md`<br/>`17_glossary_and_references.md` | Comprehensive tech stack inventory with package versions, review of enterprise ERP landscape, and formal academic citations. |
| **Chapter 3: Software Requirements Specification** | 3.1 Functional Requirements<br/>3.2 Non-Functional Requirements<br/>3.3 Actor & Role Directory | `02_requirements_specification.md` | IEEE 830-compliant functional requirements (`FR-CRM`, `FR-REC`, `FR-EXP`, `FR-INV`, `FR-AI`), performance/security NFRs, and dynamic permissions matrix. |
| **Chapter 4: System Architecture & Design** | 4.1 System Architecture<br/>4.2 Multi-Tenancy Design<br/>4.3 Inter-Service IPC Contract | `03_system_architecture.md`<br/>`04_database_design.md` | High-level topology, component diagrams, logical multi-tenant quarantine, Node-to-Python IPC contract, and complete system-wide ERDs with data dictionary. |
| **Chapter 5: Detailed Module Implementation** | 5.1 CRM & Sales Pipeline<br/>5.2 ATS & Recruitment<br/>5.3 Expenses & Spend<br/>5.4 Inventory & SCM | `06_module_recruitment.md`<br/>`07_module_expenses.md`<br/>`08_module_inventory.md`<br/>`09_module_crm.md` | Deep-dive module specifications: features list, use case diagrams, UI screen flows, backend sequence diagrams, state lifecycles, and business rules. |
| **Chapter 6: Artificial Intelligence & Cognitive Services** | 6.1 AI Architecture<br/>6.2 Feature Catalogue<br/>6.3 Hardware Acceleration & Telemetry | `10_ai_features.md` | Detailed catalogue of 35 verified AI endpoints, Groq LPU acceleration, local RapidOCR vision pipelines, JSON repair, and prompt engineering. |
| **Chapter 7: Security, Compliance & Governance** | 7.1 Authentication & RBAC<br/>7.2 E-Sign & Legal Compliance<br/>7.3 Security Audit & Hardening | `11_security_and_compliance.md` | Dual-token JWT auth, TOTP 2FA, `scopedFilter` multi-tenancy, digital e-signature SHA-256 integrity, sealed scorecards, and security vulnerability audit. |
| **Chapter 8: Cross-Module Automations & Workflows** | 8.1 Automated Event Triggers<br/>8.2 ATS-HRMS Onboarding Bridge<br/>8.3 Communication & Exports | `12_automation_and_integrations.md` | Event trigger-action tables, ATS-to-HRMS automated onboarding bridge, email notification workflows, and streaming CSV data exports. |
| **Chapter 9: Testing & Quality Assurance** | 9.1 Testing Strategy<br/>9.2 Automated Test Suites<br/>9.3 Manual Test Case Verification | `13_testing_and_quality.md` | Pytest unit/integration test suites, Node.js E2E verification suites, manual test case matrices, and resolved defects. |
| **Chapter 10: Setup, Deployment & Operational Guide** | 10.1 Installation Guide<br/>10.2 Environment Configuration<br/>10.3 Role-Wise User Manual | `14_setup_and_deployment.md`<br/>`16_user_manual.md` | Prerequisites, environment variable guide, execution steps, database seed scripts, troubleshooting table, and role-based user manual. |
| **Chapter 11: Conclusion & Future Scope** | 11.1 Project Achievements<br/>11.2 Engineering Challenges<br/>11.3 Future Enhancements | `15_results_challenges_future_scope.md` | Module completion results, engineering challenges and code solutions, system limitations, and planned future enhancements. |
| **Chapter 12: API Specification Reference** | 12.1 REST API Reference<br/>12.2 Request/Response Envelopes | `05_api_reference.md` | Complete REST API endpoint reference categorized by module with HTTP methods, route paths, RBAC action gates, payloads, and responses. |

---

## 18.2 Consolidated Master Figure Index

*Table 18.2: Master List of All Architectural Figures and Diagrams.*

| Figure Number | Figure Caption | Primary Architecture Concept | Source Document |
|---|---|---|---|
| **Figure 1.1** | Architectural Contrast between Traditional Disconnected SaaS Point Solutions and Nebula HUB Unified Ecosystem | Comparative System Context | `01_project_overview.md` |
| **Figure 3.1** | Complete High-Level Multi-Tier Architectural Topology of Nebula HUB | Multi-Tier System Topology | `03_system_architecture.md` |
| **Figure 3.2** | Cryptographic Tenant Isolation Sequence via `scopedFilter` | Multi-Tenant Data Scoping Sequence | `03_system_architecture.md` |
| **Figure 3.3** | Node.js to Python AI Microservice Inter-Process Communication Sequence | HTTP/JSON Inter-Process Communication | `03_system_architecture.md` |
| **Figure 3.4** | Production Container Deployment Topology | Container & Infrastructure Topology | `03_system_architecture.md` |
| **Figure 4.1** | Unified Cross-Module Entity-Relationship Diagram of Nebula HUB | Global Database Entity Relationships | `04_database_design.md` |
| **Figure 4.2** | CRM & Sales Pipeline Entity Relationships | CRM Domain Data Model | `04_database_design.md` |
| **Figure 4.3** | Recruitment & Applicant Tracking System Entity Relationships | ATS Domain Data Model | `04_database_design.md` |
| **Figure 4.4** | Expenses & Spend Management Entity Relationships | Expenses Domain Data Model | `04_database_design.md` |
| **Figure 4.5** | Inventory, Warehouse Bins & Procurement Lifecycle Relationships | Inventory & SCM Domain Data Model | `04_database_design.md` |
| **Figure 6.1** | Use Case Diagram for Recruitment & ATS Lifecycle | ATS Functional Use Cases | `06_module_recruitment.md` |
| **Figure 6.2** | Frontend UI Screen Hierarchy and Navigation Paths (ATS) | ATS User Interface Flow | `06_module_recruitment.md` |
| **Figure 6.3** | Candidate Offer to HRMS Employee Bridge Sequence | Automated Cross-Module Bridge Sequence | `06_module_recruitment.md` |
| **Figure 6.4** | Finite State Machine for Candidate Hiring Lifecycle | Candidate Stage Lifecycle | `06_module_recruitment.md` |
| **Figure 7.1** | Use Case Diagram for Expense Filing, Approval, and Reimbursement | Expenses Functional Use Cases | `07_module_expenses.md` |
| **Figure 7.2** | Expenses Module UI Hierarchy and Screen Transitions | Expenses User Interface Flow | `07_module_expenses.md` |
| **Figure 7.3** | Receipt OCR Ingestion and Policy Verification Sequence | Computer Vision OCR Ingestion Sequence | `07_module_expenses.md` |
| **Figure 7.4** | Finite State Machine for Corporate Expense Claim Lifecycle | Expense Approval Finite State Machine | `07_module_expenses.md` |
| **Figure 8.1** | Use Case Diagram for Procurement and Warehouse Stock Lifecycle | Inventory & SCM Functional Use Cases | `08_module_inventory.md` |
| **Figure 8.2** | Inventory and Supply Chain UI Hierarchy and Screen Transitions | Inventory User Interface Flow | `08_module_inventory.md` |
| **Figure 8.3** | Atomic Double-Entry Stock Ledger Transaction Sequence | Double-Entry Inventory Ledger Sequence | `08_module_inventory.md` |
| **Figure 8.4** | Finite State Machine for Procurement Order & Receiving Lifecycle | Procurement Lifecycle State Machine | `08_module_inventory.md` |
| **Figure 9.1** | Use Case Diagram for CRM Sales Opportunity and Quoting Lifecycle | CRM Functional Use Cases | `09_module_crm.md` |
| **Figure 9.2** | CRM Module UI Hierarchy and Screen Transitions | CRM User Interface Flow | `09_module_crm.md` |
| **Figure 9.3** | Atomic Lead-to-Deal Conversion Sequence | Lead Qualification & Conversion Sequence | `09_module_crm.md` |
| **Figure 9.4** | Finite State Machine for Sales Opportunity Lifecycle | Opportunity Stage Finite State Machine | `09_module_crm.md` |
| **Figure 10.1**| End-to-End Artificial Intelligence Subsystem Architecture | Cognitive Microservice Architecture | `10_ai_features.md` |
| **Figure 10.2**| Lead Qualification Scoring End-to-End Sequence | Groq Cloud AI Inference Sequence | `10_ai_features.md` |
| **Figure 11.1**| Defense-in-Depth Layered Security Architecture of Nebula HUB | Five-Perimeter Security Architecture | `11_security_and_compliance.md` |
| **Figure 12.1**| Automated Cross-Module Event-Trigger Execution Topology | Event-Driven Workflow Architecture | `12_automation_and_integrations.md` |
| **Figure 12.2**| Automated Data Transition via the Onboarding Bridge Service | ATS-to-HRMS State Transition Sequence | `12_automation_and_integrations.md` |
| **Figure 13.1**| Multi-Tiered Software Quality Assurance Pyramid | Testing & Quality Assurance Topology | `13_testing_and_quality.md` |
| **Figure 15.1**| Cumulative Module Implementation Completion Distribution | Project Achievement Pie Chart | `15_results_challenges_future_scope.md` |

---

## 18.3 Consolidated Master Table Index

*Table 18.3: Master List of All Analytical Tables.*

| Table Number | Table Caption | Source Document |
|---|---|---|
| **Table 2.1** | Default Baseline Role-to-Module Permissions Matrix | `02_requirements_specification.md` |
| **Table 11.1**| Security Posture Assessment and Hardening Recommendations | `11_security_and_compliance.md` |
| **Table 12.1**| Comprehensive Event Trigger to Automated Action Matrix | `12_automation_and_integrations.md` |
| **Table 13.1**| Manual Test Cases for Platform Core & Authentication | `13_testing_and_quality.md` |
| **Table 13.2**| Manual Test Cases for CRM Module | `13_testing_and_quality.md` |
| **Table 13.3**| Manual Test Cases for Recruitment & ATS | `13_testing_and_quality.md` |
| **Table 13.4**| Manual Test Cases for Expense Management | `13_testing_and_quality.md` |
| **Table 13.5**| Manual Test Cases for Inventory & Procurement | `13_testing_and_quality.md` |
| **Table 14.1**| Host Environment Prerequisites | `14_setup_and_deployment.md` |
| **Table 18.1**| Documentation File to Academic Project Report Chapter Mapping | `18_report_mapping.md` |
| **Table 18.2**| Master List of All Architectural Figures and Diagrams | `18_report_mapping.md` |
| **Table 18.3**| Master List of All Analytical Tables | `18_report_mapping.md` |
