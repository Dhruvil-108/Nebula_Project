# Module 3: Inventory, Supply Chain & Procurement (SCM)

**System:** Nebula HUB Multi-Tenant Business ERP  
**Category:** Module Technical Specification & AI Feature Guide  
**Language/Tone:** Simple Technical Terms (Evaluation & Report Ready)

---

## 1. Module Overview

The **Inventory, Supply Chain & Procurement (SCM)** module manages the lifecycle of physical goods and materials. It gives businesses real-time control over multi-warehouse storage, bin-level tracking, serial/batch lot tracing, procurement purchasing (from Purchase Requisition to Goods Receipt), and automated stock level balancing.

### Who Uses It?
- **Warehouse Managers & Storekeepers:** Monitor on-hand stock quantities, receive physical shipments, and log internal stock transfers.
- **Procurement & Purchasing Officers:** Source items from suppliers, negotiate prices, create Purchase Orders, and inspect Goods Receipts.
- **Sales Teams:** Check available stock to promise delivery to customers without accidentally overselling.
- **Finance & Operations Leads:** Track inventory valuation (FIFO/Moving Average), audit shrinkage/scrap, and forecast working capital needs.

---

## 2. Core Functional Features (In Simple Technical Terms)

### 2.1 Multi-Warehouse, Zone & Bin Location Hierarchy (`Warehouse`, `WarehouseZone`, `WarehouseBin`)
- **What it does:** Organizes storage locations into physical warehouses, aisles, zones (e.g., Cold Storage, High Rack), and specific bins.
- **How it works technically:** Every physical item is tracked down to an exact bin code (e.g., `WH1-Aisle3-ShelfB-Bin12`). When warehouse workers put away or pick items, the system tells them exactly where to go.
- **Key Models:** `Warehouse`, `WarehouseZone`, `WarehouseBin`.

### 2.2 Immutable Double-Entry Stock Ledger (`StockLedger`)
- **What it does:** Ensures that no item can magically appear or disappear from the warehouse without an audit trail.
- **How it works technically:** Similar to a financial bank ledger, every stock transaction creates an immutable `StockLedger` entry with a quantity change, transaction type (`purchase_receipt`, `sales_shipment`, `internal_transfer`, `scrap`), source bin, destination bin, unit cost, and total value balance. Stock balances are derived from ledger history, preventing silent database tampering.
- **Key Models:** `StockLedger`, `Item`.

### 2.3 Batch Lot & Serial Number Tracking (`StockBatch`, `StockSerial`)
- **What it does:** Tracks groups of items manufactured together (batches) or individual high-value items (serials).
- **How it works technically:** 
  - **Batch Tracking:** Tracks batch lot numbers with manufacturing dates, test certificates, and expiration dates. Enforces FEFO (First-Expired, First-Out) so older stock is consumed before it spoils.
  - **Serial Tracking:** Assigns unique, individual serial numbers (e.g., barcode/QR codes on laptops or engines) with warranty timestamps and lifecycle histories.
- **Key Models:** `StockBatch`, `StockSerial`.

### 2.4 End-to-End Procurement Lifecycle (PR $\rightarrow$ PO $\rightarrow$ GRN $\rightarrow$ Invoice)
- **What it does:** Governs the formal process of buying supplies from external vendors.
- **How it works technically:**
  1. **Purchase Requisition (`PR`):** A department submits an internal request for items.
  2. **Purchase Order (`PO`):** Once approved, the system generates a legally binding PO sent to the selected `Supplier`.
  3. **Goods Receipt Note (`GRN`):** When the delivery truck arrives, warehouse staff inspect the shipment, log accepted vs. damaged quantities, and assign items to warehouse bins.
  4. **3-Way Matching (`SupplierInvoice`):** Compares quantities and prices between PO, GRN, and Supplier Invoice. If prices match, the invoice is approved for payment.
- **Key Models:** `PurchaseRequisition`, `PurchaseOrder`, `GoodsReceiptNote`, `SupplierInvoice`, `Supplier`.

### 2.5 Stock Reservation Engine (`StockReservation`)
- **What it does:** Prevents two salespeople from selling the same physical item to two different customers.
- **How it works technically:** When a customer confirms a Sales Order, the system creates a `StockReservation` that locks the required quantity. Available stock (`OnHand - Reserved`) immediately drops, even if the goods have not yet physically left the warehouse loading dock.
- **Key Models:** `StockReservation`, `Item`.

### 2.6 Return-to-Vendor & Scrap Management (`ReturnToVendor`)
- **What it does:** Handles items found to be defective or damaged during receipt inspection.
- **How it works technically:** Creates an RTV ticket, deducts items from on-hand stock, flags the supplier's reliability record, and requests a credit note or replacement shipment from the vendor.
- **Key Models:** `ReturnToVendor`, `Supplier`.

---

## 3. AI-Powered Features (In Simple Technical Terms)

The Inventory module uses 5 AI tools on the Python microservice to predict stock shortages, recommend purchase orders, and catch supplier delays before they hurt business operations:

```
[Historical Stock Ledger] ──> [Python AI Engine] ──> [Operational Decisions]
                                     │
               ┌─────────────────────┼─────────────────────┐
               ▼                     ▼                     ▼
        Demand Forecast        Reorder Engine        Supplier Risk
```

### 3.1 AI Stock Demand Forecasting
- **What it does:** Looks at past sales trends, seasonality, and upcoming customer orders to predict how many units of an item will be consumed over the next 30, 60, or 90 days.
- **Simple Technical Flow:**
  1. Pulls historical consumption numbers from `StockLedger`.
  2. The AI algorithm runs trend and seasonality regression models.
  3. Predicts the exact date stock will run out at the current consumption rate (Run-Out Date).
  4. Outputs expected demand curves so procurement teams never run out of critical inventory.

### 3.2 Dynamic Reorder Point & Safety Stock Recommender
- **What it does:** Automatically calculates when you need to reorder goods and how many you should buy.
- **Simple Technical Flow:**
  1. Takes the supplier's average lead time (e.g., 14 days), daily consumption rate, and demand volatility.
  2. Calculates the Economic Order Quantity (EOQ) and dynamic Safety Stock buffer.
  3. Flags items when current stock dips below the recommended reorder threshold with a clear alert: *"Reorder 500 units from Supplier Acme Corp before Friday to avoid a stockout"*.

### 3.3 Supplier Performance & Reliability Risk Scoring
- **What it does:** Rates suppliers on how reliable, punctual, and price-consistent they are.
- **Simple Technical Flow:**
  1. Inspects historical GRN delivery dates vs. promised PO dates and calculates the Punctuality Rate.
  2. Calculates the Quality Pass Rate (percentage of received items that were damaged or rejected).
  3. The AI combines these metrics into a 0-100 Supplier Health Score:
     - `90-100`: Preferred Vendor (fast & high quality).
     - `70-89`: Standard Vendor.
     - `< 70`: High-Risk Vendor (frequent delays or quality rejections).

### 3.4 Inventory Shrinkage & Anomaly Detection
- **What it does:** Detects theft, warehouse misplacement, or abnormal scrap spikes.
- **Simple Technical Flow:**
  1. Scans `StockLedger` for unusual inventory write-downs, sudden negative adjustments, or bins with abnormal discrepancy rates during physical cycle counts.
  2. Flags suspicious activities with anomaly reasons (e.g., *"Warehouse Bin B-14 reported a 28% variance during weekend cycle count"*).

### 3.5 AI Automated Purchase Order Draft Generator
- **What it does:** Automatically drafts Purchase Orders for all items nearing depletion with one click.
- **Simple Technical Flow:**
  1. Identifies all items where `AvailableStock <= ReorderPoint`.
  2. Identifies the primary preferred supplier and current contract price book.
  3. Packages items into draft Purchase Orders grouped by vendor, ready for procurement manager review and sign-off.

---

## 4. End-to-End Procurement & Inventory Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Storekeeper
    actor Purchasing
    actor Supplier
    participant Frontend as Web App
    participant Backend as Node.js API
    participant AI as Python AI Service
    participant DB as MongoDB

    Frontend->>AI: Query Demand Forecast & Reorder Alerts
    AI-->>Frontend: Alert: Item "Server Motherboard" will run out in 12 days
    Purchasing->>Frontend: Click "Generate Draft PO"
    Frontend->>Backend: POST /api/v1/inventory/purchase-orders
    Backend->>DB: Status: PO Pending Approval
    Purchasing->>Frontend: Approve & Send PO to Supplier
    Backend->>Supplier: Dispatch PO PDF via Email

    Supplier->>Storekeeper: Deliver Physical Goods to Warehouse
    Storekeeper->>Frontend: Create Goods Receipt Note (GRN)
    Frontend->>Backend: POST /api/v1/inventory/grn (Inspect 100 units)
    Backend->>DB: Commit to Immutable StockLedger (Bin A-12)
    Backend->>DB: Update On-Hand Quantities (+100)

    Purchasing->>Frontend: Upload Supplier Invoice
    Frontend->>Backend: Execute 3-Way Match (PO vs GRN vs Invoice)
    Backend-->>Purchasing: 3-Way Match Verified: Ready for Payment
```

---

## 5. Summary of Benefits & Real-World Impact

1. **Zero Stockouts:** AI demand forecasting alerts buyers before stock hits zero, avoiding production halts or lost customer sales.
2. **Immutable Audit Accountability:** Double-entry stock ledgers guarantee that every item movement is accounted for by bin, user, and transaction.
3. **No Overpaying:** 3-Way Matching stops companies from paying supplier invoices that charge higher prices than the agreed Purchase Order.
4. **Optimized Working Capital:** Reorder point calculations ensure companies hold enough inventory for customer needs without tying up excess cash in stagnant warehouse stock.
