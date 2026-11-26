# Chapter 8: Inventory, Supply Chain & Procurement Module

**Document Reference:** `DOC-08-MODULE-INVENTORY`  
**Classification:** Academic Final-Year Project Report Specification  
**System Module:** Inventory Control, Warehousing & Procurement Operations  
**System Name:** Nebula HUB  

---

## 8.1 Purpose & Business Value

The Inventory, Supply Chain & Procurement module provides end-to-end governance over physical stock, multi-warehouse storage, procurement lifecycles, and supplier relationships. It enforces an immutable double-entry stock ledger that guarantees absolute synchronization between physical inventory on the warehouse floor and financial valuation on the general ledger.

### Business Value
1. **Eliminates Stockouts & Overstocking:** Combines statistical demand forecasting (Holt-Winters) with real-time stock levels to compute optimal reorder points and automate purchase requisitions.
2. **Guarantees Financial Accounting Integrity:** Implements double-entry inventory tracking where every unit increase or decrease is backed by an immutable ledger transaction linked to an authorized business document (e.g., PO, GRN, or Sales Order).
3. **Full Batch & Serial Traceability:** Tracks individual manufacturing batches, serial numbers, and expiration dates to satisfy enterprise quality standards and facilitate targeted product recalls.
4. **Optimizes Supplier Procurement:** Tracks supplier lead times, delivery fulfillment rates, and unit pricing trends to score and benchmark vendor reliability.

---

## 8.2 Features Inventory & Implementation Status

| Feature ID | Feature Name | Status | Key Source Files | Description |
|---|---|---|---|---|
| `INV-FEAT-01` | SKU Catalog Master Data | **[Implemented]** | `inventoryItemController.js`, `Item.js`, `InventoryItemsPage.tsx` | Master catalog of raw materials, assemblies, and finished SKUs. |
| `INV-FEAT-02` | Multi-Warehouse & Bin Architecture | **[Implemented]** | `inventoryWarehouseController.js`, `Warehouse.js`, `WarehouseBin.js` | Hierarchical site tracking: Warehouse $\rightarrow$ Zone $\rightarrow$ Bin. |
| `INV-FEAT-03` | Immutable Double-Entry Stock Ledger | **[Implemented]** | `inventoryStockController.js`, `StockLedger.js`, `stockLedgerService.js` | Transactional audit log recording all unit changes and valuations. |
| `INV-FEAT-04` | Stock Movements Engine | **[Implemented]** | `inventoryStockController.js`, `StockMovement.js`, `InventoryMovementsPage.tsx` | Authorized execution of Receipts, Issues, Transfers, and Scraps. |
| `INV-FEAT-05` | Batch & Serial Number Tracking | **[Implemented]** | `inventoryStockController.js`, `StockBatch.js`, `StockSerial.js` | Lot-level tracking with manufacture/expiry dates and warranty serials. |
| `INV-FEAT-06` | Purchase Requisitions (PR) | **[Implemented]** | `procurementController.js`, `PurchaseRequisition.js` | Internal demand requests requiring managerial authorization. |
| `INV-FEAT-07` | Purchase Orders (PO) | **[Implemented]** | `procurementController.js`, `PurchaseOrder.js`, `InventoryProcurementPage.tsx` | Formal commercial purchasing contracts issued to suppliers. |
| `INV-FEAT-08` | Goods Receipt Notes (GRN) | **[Implemented]** | `procurementController.js`, `GoodsReceiptNote.js` | Physical warehouse inspection, inwarding, and ledger posting. |
| `INV-FEAT-09` | Supplier Master & Performance Scoring| **[Implemented]** | `inventorySupplierController.js`, `Supplier.js`, `supplierScoringService.js` | Vendor profiles with automated fulfillment and quality ratings. |
| `INV-FEAT-10` | Automated Stock Valuation (WAC/FIFO)| **[Implemented]** | `stockValuationService.js` | Real-time calculation of inventory asset value on hand. |
| `INV-FEAT-11` | Predictive Demand Forecasting | **[Implemented]** | `inventoryAiController.js`, `inventoryForecastService.js`, `ai/app/modules/inventory/` | Time-series forecasting predicting future stockouts and reorders. |
| `INV-FEAT-12` | Automated Requisition Builder | **[Implemented]** | `inventoryAiController.js`, `ai/app/routers/inventory.py` | Direct conversion of demand forecasts into formal purchase orders. |
| `INV-FEAT-13` | Barcode / RFID Hardware Scanner Sync | **[Planned]** | `Backend/src/services/hardwareScanService.js` | Direct serial scanner and Bluetooth zebra printer integrations. |

---

## 8.3 Actors and Roles

- **Inventory Manager (`inventory_manager`):** Supervises multi-warehouse operations, authorizes scrap disposals, manages item catalog definitions, and reviews asset valuation reports.
- **Warehouse Manager (`warehouse_manager`):** Authorizes inter-warehouse transfers, oversees bin slotting, and validates incoming Goods Receipt Notes (GRN).
- **Storekeeper (`storekeeper`):** Executes physical scanning, records inward receipts, and logs inventory consumption or picking.
- **Procurement Officer (`procurement_officer`):** Manages supplier catalogs, issues Requests for Quotation (RFQs), generates purchase orders, and audits supplier invoices.
- **Finance Auditor (`finance` / `auditor`):** Inspects stock valuation reports, reconciles GRN with supplier invoices, and audits physical inventory balances.

---

## 8.4 Use Case Specifications

```mermaid
flowchart TD
    Procurement((Procurement Officer))
    Warehouse((Warehouse Manager))
    Storekeeper((Storekeeper))
    AI((AI Engine))

    subgraph InventoryUseCases["Inventory & Procurement Lifecycle"]
        UC1[Run Predictive Demand Forecast (AI)]
        UC2[Auto-Generate Purchase Requisition]
        UC3[Approve PR & Issue Purchase Order]
        UC4[Supplier Ships Goods]
        UC5[Inspect & Create Goods Receipt Note (GRN)]
        UC6[Post Inward Stock to Double-Entry Ledger]
        UC7[Assign Warehouse Bin & Batch Lot]
        UC8[Issue Stock for Operations]
    end

    AI --> UC1
    UC1 --> UC2
    Procurement --> UC3
    UC3 --> UC4
    Storekeeper --> UC5
    UC5 --> UC6
    Warehouse --> UC7
    Storekeeper --> UC8
```

*Figure 8.1: Use Case Diagram for Procurement and Warehouse Stock Lifecycle.*

### Detailed Use Case: Goods Receipt Note (GRN) Inwarding (`UC-INV-05`)
- **Primary Actor:** Storekeeper (`storekeeper`) & Warehouse Manager (`warehouse_manager`)
- **Preconditions:** Supplier has delivered goods corresponding to an authorized, open `PurchaseOrder`.
- **Main Flow:**
  1. Storekeeper selects the open Purchase Order (`PO-2026-0042`) in the receiving workbench.
  2. The system loads ordered line items, expected quantities, and unit purchase rates.
  3. Storekeeper physically inspects items, inputting accepted quantities, rejected quantities (if damaged), and supplier batch/serial numbers.
  4. Storekeeper designates the target destination bin (`Warehouse 1, Zone B, Bin 04`).
  5. The system creates a `GoodsReceiptNote` (GRN) record in `received` status.
  6. The system commits atomic transactions to the `StockLedger`:
     - Creates positive quantity entries for accepted items.
     - Recalculates the Weighted Average Cost (WAC) for each transacted SKU.
     - Increments the item's `currentStock` count.
  7. The system updates the parent `PurchaseOrder` status to `partially_received` or `fulfilled`.
- **Alternate Flow:**
  - *Quality Rejection:* Items damaged during transit are flagged as rejected. The system generates a `ReturnToVendor` (RTV) debit note and skips ledger inwarding for those units.
- **Postconditions:** Stock is immediately available for operations; inventory ledger reflects updated asset valuation.

---

## 8.5 User Interface Navigation Flow

```mermaid
flowchart LR
    InvNav[Inventory Hub] --> Overview[Stock Overview & Valuation]
    InvNav --> Catalog[Items Catalog]
    InvNav --> Warehouses[Warehouses & Bins]
    InvNav --> Movements[Movements & Ledger]
    InvNav --> Procurement[Procurement & Orders]
    InvNav --> Suppliers[Supplier Management]
    InvNav --> Copilot[Inventory AI Copilot]

    Catalog --> ItemModal[Create / Edit Item Modal]
    Movements --> NewMoveModal[Execute Stock Movement Modal]
    Procurement --> NewPOModal[Create Purchase Order Modal]
    Procurement --> GRNModal[Process Inward GRN Modal]
    Copilot --> ForecastView[Demand Forecast & Reorder Trigger]
```

*Figure 8.2: Inventory and Supply Chain UI Hierarchy and Screen Transitions.*

### UI Screen Directory
| Screen Route | React Component File | Primary User Actions |
|---|---|---|
| `/dashboard/inventory` | `InventoryOverviewPage.tsx` | High-level stock metrics, low-stock alerts, total asset valuation. |
| `/dashboard/inventory/items` | `InventoryItemsPage.tsx` | Search, filter, edit items, inspect batch details, configure reorder levels. |
| `/dashboard/inventory/warehouses`| `InventoryWarehousesPage.tsx` | Configure multi-site warehouses, zones, storage bins, and capacity. |
| `/dashboard/inventory/movements` | `InventoryMovementsPage.tsx` | Log receipts, issues, transfers, and view the immutable StockLedger. |
| `/dashboard/inventory/procurement`| `InventoryProcurementPage.tsx`| Manage Purchase Requisitions, issue Purchase Orders, process GRNs. |
| `/dashboard/inventory/suppliers` | `InventorySuppliersPage.tsx` | Manage vendor directory, contact details, payment terms, and ratings. |
| `/dashboard/inventory/analytics` | `InventoryAnalyticsPage.tsx` | Inventory turnover ratios, aging analysis, carrying cost metrics. |
| `/dashboard/inventory/ai-copilot`| `InventoryAiCopilotPage.tsx` | Launch predictive demand forecasts and automated PR synthesizers. |

---

## 8.6 Backend Workflows & Sequence Diagrams

### 8.6.1 Double-Entry Stock Ledger Posting Workflow
Figure 8.3 illustrates the atomic posting flow when stock is transacted.

```mermaid
sequenceDiagram
    autonumber
    actor User as Warehouse User
    participant Ctr as inventoryStockController.js
    participant Svc as stockLedgerService.js
    participant ValSvc as stockValuationService.js
    participant Ledger as StockLedger Model
    participant Item as Item Model

    User->>Ctr: POST /api/v1/inventory/movements { itemId, warehouseId, type: "RECEIPT", quantity: 50, unitCost: 12.50 }
    Ctr->>Svc: postStockTransaction(payload)
    
    Svc->>Item: findById(itemId)
    Item-->>Svc: Current Item Record (currentStock = 100, currentWac = 10.00)
    
    Note over Svc: Calculate New Balance & Valuation:<br/>New Stock = 100 + 50 = 150<br/>New WAC = ((100*10) + (50*12.50)) / 150 = $10.83
    
    Svc->>Ledger: StockLedger.create({ organizationId, itemId, warehouseId, transactionType: "RECEIPT", quantity: 50, balanceAfter: 150, unitCost: 12.50, referenceDoc: "GRN-2026-01" })
    Ledger-->>Svc: Ledger Entry Created (Immutable)
    
    Svc->>Item: updateOne({ currentStock: 150, standardCost: 10.83 })
    Item-->>Svc: Item Stock Updated
    
    Svc-->>Ctr: Transaction Confirmed
    Ctr-->>User: HTTP 201 Created { movementId, newBalance: 150, newWac: 10.83 }
```

*Figure 8.3: Atomic Double-Entry Stock Ledger Transaction Sequence.*

---

## 8.7 State Lifecycle Diagrams

### 8.7.1 Complete Procurement to Stock Inwarding Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pr_draft: Internal Need / AI Forecast
    pr_draft --> pr_submitted: Employee / System Submits PR
    pr_submitted --> pr_approved: Manager Authorizes Budget
    pr_submitted --> pr_rejected: Budget Exceeded
    
    pr_approved --> po_issued: PO Issued to Supplier
    po_issued --> in_transit: Supplier Acknowledges & Ships
    
    in_transit --> grn_partial: Partial Shipment Arrives
    in_transit --> grn_received: Complete Shipment Arrives
    
    grn_partial --> in_transit: Awaiting Remaining Units
    grn_received --> stock_posted: StockLedger Inwarding Committed
    
    stock_posted --> billed: Supplier Invoice Reconciled
    billed --> [*]
```

*Figure 8.4: Finite State Machine for Procurement Order & Receiving Lifecycle.*

---

## 8.8 Business Rules and Validations

1. **Negative Stock Prohibition:** Outward stock movements (`ISSUE`, `TRANSFER`, `SCRAP`) cannot exceed the available unreserved balance on hand in the specified warehouse/bin.
2. **Double-Entry Immutability:** Records committed to `StockLedger` are strictly immutable; they cannot be updated or deleted. Corrections must be executed via an explicit compensating `ADJUSTMENT` transaction.
3. **Batch Expiry Lockout:** Items belonging to an expired `StockBatch` are locked by the system, preventing picking or transfer until authorized for scrap disposal.
4. **Three-Way Invoice Matching:** Supplier invoices must reconcile within a $\pm 1\%$ tolerance against the authorizing Purchase Order rate and the physically received GRN quantity prior to financial approval.

---

## 8.9 Module Integrations

- **CRM Module:** Checks real-time stock availability during CPQ quote creation; automatically creates stock reservations when sales orders are won.
- **Expenses Module:** Reconciles procurement purchase orders against departmental capital expenditure budgets.
- **Unified Analytics:** Streams real-time stock turnover, carrying costs, and supplier on-time delivery ratings to the executive dashboard.
- **AI Microservice:** Connects to `/v1/inventory/demand-forecast` and `/v1/inventory/requisition-builder` for predictive supply chain automation.

---

## 8.10 AI Features in this Module

1. **AI-INV-01: Predictive Demand Forecasting:** Applies moving average and exponential smoothing time-series algorithms to historical stock movements to forecast 30/60/90-day depletion rates.
2. **AI-INV-02: Automated Purchase Requisition Builder:** Converts stockout risk forecasts into fully structured, multi-item purchase requisition drafts with recommended reorder quantities.
3. **AI-INV-03: Supplier Reliability & Performance Scoring:** Evaluates supplier on-time fulfillment rates, quality rejection percentages, and pricing stability.
4. **AI-INV-04: Inventory Anomaly Explainer:** Detects sudden velocity spikes or uncharacteristic scrap rates, alerting managers to potential leakage or theft.

---

## 8.11 Known Limitations

- Multi-warehouse transit routing optimization (calculating lowest-cost freight logistics) is modeled through standard transfers rather than automated carrier API rate shopping (e.g., FedEx/UPS APIs).
- Automated barcode label generation renders standard Code128 bar formats; direct proprietary printer drivers (ZPL/EPL) are planned for future versions.
