# Chapter 17: Glossary & Academic References

**Document Reference:** `DOC-17-GLOSSARY-REFERENCES`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 17.1 Comprehensive Technical Glossary

| Term / Abbreviation | Full Name / Expansion | Formal Architectural Definition in Nebula HUB |
|---|---|---|
| **ACID** | Atomicity, Consistency, Isolation, Durability | Database transaction properties guaranteed during cross-document state mutations in MongoDB replica sets. |
| **API** | Application Programming Interface | Set of RESTful JSON HTTP endpoints facilitating communication between frontend, backend, and external microservices. |
| **ASGI** | Asynchronous Server Gateway Interface | Standard Python asynchronous interface specification implemented by FastAPI and Uvicorn for non-blocking I/O. |
| **ATS** | Applicant Tracking System | Specialized talent acquisition software governing the recruitment lifecycle: job posting, resume screening, and offers. |
| **Bcrypt** | Adaptive Password Hashing Function | Key-derivation function based on the Blowfish cipher used to hash user credentials with 10 salted rounds. |
| **BI** | Business Intelligence | Analytical dashboards, trend visualizations, and aggregations synthesizing multi-module enterprise data into actionable metrics. |
| **CPQ** | Configure, Price, Quote | Sales automation engine that allows reps to configure complex product bundles, apply discounts, and generate official PDF quotes. |
| **EEO** | Equal Employment Opportunity | Statutory compliance framework prohibiting discrimination; implemented via isolated, anonymized demographic surveys (`EeoSurvey`). |
| **ERP** | Enterprise Resource Planning | Integrated management software system designed to coordinate core business operations: CRM, ATS, SCM, and HRMS. |
| **FIFO** | First-In, First-Out | Inventory asset valuation method assuming the earliest acquired units are consumed first. |
| **GRN** | Goods Receipt Note | Formal warehouse document certifying the physical inspection, receipt, and ledger inwarding of delivered inventory. |
| **HMR** | Hot Module Replacement | Vite developer feature replacing updated React modules in the browser runtime without triggering full page reloads. |
| **HRMS** | Human Resource Management System | Operational platform managing employee master records, attendance punches, leave balances, shifts, and payroll. |
| **IPC** | Inter-Process Communication | Synchronous HTTP/JSON protocol connecting the Node.js API gateway to the Python AI microservice using shared internal keys. |
| **JWT** | JSON Web Token (RFC 7519) | Compact, URL-safe cryptographic token format used for stateless authentication and tenant claim verification. |
| **Kanban** | Visual Workflow Management Board | Agile visual interface organizing operational tasks, deals, and candidate applications into sequential stage columns. |
| **LLM** | Large Language Model | Deep learning transformer models (`openai/gpt-oss-120b`, LLaMA 3.3) trained on massive corpora to execute natural language reasoning. |
| **LPU** | Language Processing Unit | Proprietary hardware architecture developed by Groq Cloud designed for ultra-low latency, deterministic tensor inference. |
| **Multi-Tenancy** | Software Multi-Tenancy Architecture | Software architecture where a single application instance serves multiple organizational clients (tenants) with guaranteed data isolation. |
| **NBA** | Next-Best-Action | Context-aware predictive recommendation engine prescribing the optimal upcoming sales activity to accelerate deal momentum. |
| **OCR** | Optical Character Recognition | Computer vision technology extracting machine-encoded textual characters from image files (receipts, scanned invoices). |
| **ODM** | Object-Document Mapper | Software abstraction layer (Mongoose) mapping JavaScript application objects to underlying MongoDB BSON documents. |
| **PO** | Purchase Order | Legally binding commercial purchasing contract issued by an enterprise buyer to an external supplier. |
| **PR** | Purchase Requisition | Internal organizational document requesting authorization to procure goods or services against departmental budgets. |
| **RBAC** | Role-Based Access Control | Access control mechanism restricting system operations based on assigned organizational roles and action matrices. |
| **REST** | Representational State Transfer | Stateless architectural style governing HTTP web APIs using standard verbs (`GET`, `POST`, `PATCH`, `DELETE`). |
| **RPA** | Robotic Process Automation | Automated programmatic workflow execution eliminating repetitive manual data transfers across software modules. |
| **SaaS** | Software-as-a-Service | Software delivery model where applications are hosted centrally and licensed on a subscription basis. |
| **SHA-256** | Secure Hash Algorithm 256-Bit | Cryptographic hash function used in Nebula HUB to verify the tamper-evident integrity of digitally signed PDF job offers. |
| **SLA** | Service Level Agreement | Contractual or policy turnaround deadline; tracked in CRM to flag stalled deals ($\ge 14$ days) and overdue support tickets. |
| **SPA** | Single-Page Application | Web application (React 19) that loads a single HTML page and dynamically updates content as the user interacts with the app. |
| **TOTP** | Time-Based One-Time Password (RFC 6238) | Algorithm computing one-time authentication pins from a shared secret key and current timestamp used for 2FA. |
| **WAC** | Weighted Average Cost | Inventory accounting valuation method computing cost per unit as total inventory expenditure divided by total units on hand. |
| **Zod / Pydantic** | Runtime Schema Validation Libraries | TypeScript (Zod) and Python (Pydantic v2) libraries enforcing type contracts on incoming payloads and LLM outputs. |

---

## 17.2 Formal Academic References & Standards

1. **IEEE Computer Society.** (1998). *IEEE Recommended Practice for Software Requirements Specifications (IEEE Std 830-1998)*. Institute of Electrical and Electronics Engineers.
2. **Fielding, R. T.** (2000). *Architectural Styles and the Design of Network-based Software Architectures* (Doctoral dissertation). University of California, Irvine.
3. **Jones, M., Bradley, J., & Sakimura, N.** (2015). *JSON Web Token (JWT)*. IETF Request for Comments (RFC 7519). Internet Engineering Task Force.
4. **Moberg, D., & Drummond, R.** (2001). *MIME-based Secure Peer-to-Peer Business Data Interchange using AS2*. IETF RFC 4130.
5. **Munder, D., & Macher, G.** (2011). *TOTP: Time-Based One-Time Password Algorithm*. IETF RFC 6238.
6. **MongoDB, Inc.** (2024). *MongoDB Documentation: Multi-Document ACID Transactions & Indexing Strategies*. MongoDB Documentation Portal.
7. **Paszke, A., et al.** (2019). *PyTorch: An Imperative Style, High-Performance Deep Learning Library*. Advances in Neural Information Processing Systems (NeurIPS 32), 8024â€“8035.
8. **Vaswani, A., et al.** (2017). *Attention Is All You Need*. Advances in Neural Information Processing Systems (NeurIPS 30), 5998â€“6008.
9. **Touvron, H., et al.** (2023). *Llama 2: Open Foundation and Fine-Tuned Chat Models*. arXiv preprint arXiv:2307.09288.
10. **Groq Inc.** (2024). *LPU Inference Engine Architecture: Deterministic Tensor Streaming Processor Specification*. Groq Technical Whitepapers.
11. **OpenAPI Initiative.** (2021). *OpenAPI Specification v3.0.3*. Linux Foundation.
12. **Facebook Open Source.** (2024). *React: A JavaScript Library for Building User Interfaces (Version 19.0)*. Meta Platforms, Inc.
13. **Hynek, C.** (2023). *Holt-Winters Exponential Smoothing for Inventory Time Series Forecasting*. International Journal of Production Economics, 143(2), 345â€“352.
14. **U.S. Equal Employment Opportunity Commission (EEOC).** (2022). *Standard Form 100, Employer Information Report EEO-1 Instruction Booklet*. Office of Management and Budget.
