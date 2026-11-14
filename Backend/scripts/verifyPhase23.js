require('dotenv').config();
const mongoose = require('mongoose');

// Models
const Organization = require('../src/models/Organization');
const User = require('../src/models/User');
const Company = require('../src/models/Company');
const Deal = require('../src/models/Deal');
const Contact = require('../src/models/Contact');
const Product = require('../src/models/Product');
const PriceBook = require('../src/models/PriceBook');
const { Quote } = require('../src/models/Quote');
const { SalesOrder } = require('../src/models/SalesOrder');
const { Invoice } = require('../src/models/Invoice');
const { Contract } = require('../src/models/Contract');
const SalesTarget = require('../src/models/SalesTarget');
const ExpenseClaim = require('../src/models/ExpenseClaim');
const ExpenseCategory = require('../src/models/ExpenseCategory');
const Department = require('../src/models/Department');
const Item = require('../src/models/Item');

// Services
const crmCpqService = require('../src/services/crmCpqService');
const crmOrderInvoiceService = require('../src/services/crmOrderInvoiceService');
const { getCompany360 } = require('../src/controllers/crmAccount360Controller');

async function testPhase23() {
  console.log('\n========================================');
  console.log('  TESTING CRM PHASE 2 + 3 INTEGRATION');
  console.log('========================================\n');

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB');

  // 1. Setup tenant & user
  let org = await Organization.findOne();
  if (!org) {
    org = await Organization.create({ name: 'Test Commercial Tenant', slug: 'test-commercial' });
  }
  const orgId = org._id;

  let user = await User.findOne({ organizationId: orgId });
  if (!user) {
    user = await User.create({
      organizationId: orgId,
      email: 'salesrep@example.com',
      fullName: 'Alice Salesrep',
      role: 'sales_rep',
      password: 'hashedpassword123',
    });
  }
  console.log(`✓ Tenant: ${org.name} (${orgId}) | User: ${user.fullName} (${user.role})`);

  // 2. Setup Company & Deal
  const company = await Company.create({
    organizationId: orgId,
    name: 'SaaS Innovators Inc ' + Date.now(),
    industry: 'Technology',
    createdBy: user._id,
  });

  const deal = await Deal.create({
    organizationId: orgId,
    companyId: company._id,
    dealName: 'Enterprise Annual Cloud ' + Date.now(),
    amount: 15000,
    stage: 'negotiation',
    probability: 70,
    salesperson: user._id,
    createdBy: user._id,
  });
  console.log(`✓ Setup Account: ${company.name} | Linked Deal: ${deal.dealName} ($${deal.amount}, stage: ${deal.stage})`);

  // 3. Product & Inventory link test
  const invItem = await Item.create({
    organizationId: orgId,
    sku: 'SKU-SRV-' + Date.now().toString().slice(-4),
    name: 'Cloud Dedicated Node',
    baseUom: 'PCS',
  });

  const product = await Product.create({
    organizationId: orgId,
    sku: invItem.sku,
    name: invItem.name,
    unitPrice: 5000,
    costPrice: 2500,
    taxRatePercent: 10,
    inventoryItemId: invItem._id,
    createdBy: user._id,
  });
  console.log(`✓ Product created: ${product.name} (${product.sku}) - $${product.unitPrice} | Linked to InventoryItem`);

  // 4. PriceBook test
  const priceBook = await PriceBook.create({
    organizationId: orgId,
    name: 'Q4 Enterprise Volume Book',
    isStandard: true,
    entries: [
      { productId: product._id, unitPrice: 4500, minQuantity: 5 },
    ],
    createdBy: user._id,
  });
  console.log(`✓ PriceBook created: ${priceBook.name} (standard: ${priceBook.isStandard})`);

  // 5. Quote with Discount Governance test (Band control)
  // Rep threshold is 10%. We offer 20% discount on line item to trigger discount governance!
  const quote = await Quote.create({
    organizationId: orgId,
    quoteNumber: 'Q-TEST-' + Date.now().toString().slice(-4),
    dealId: deal._id,
    companyId: company._id,
    title: 'Enterprise Proposal 2026',
    currency: 'USD',
    paymentTermsDays: 30,
    lineItems: [
      {
        productId: product._id,
        inventoryItemId: invItem._id,
        description: product.name,
        quantity: 3,
        unitPrice: 5000,
        discountPercent: 20, // 20% discount > 10% rep threshold!
        taxPercent: 10,
        lineTotal: 12000,
      },
    ],
    subtotal: 15000,
    totalDiscount: 3000,
    totalTax: 1200,
    grandTotal: 13200,
    createdBy: user._id,
  });

  // Evaluate governance
  const gov = await crmCpqService.evaluateDiscountGovernance({
    organizationId: orgId,
    userRole: 'sales_rep',
    lineItems: quote.lineItems,
    justification: 'Volume commitment for enterprise SLA',
  });
  console.log(`✓ Discount Governance evaluated:`, {
    isDeviation: gov.isDeviation,
    threshold: `${gov.thresholdPercent}%`,
    requested: `${gov.requestedDiscountPercent}%`,
    approverRequired: gov.approverRoleRequired,
  });
  if (!gov.isDeviation || gov.approverRoleRequired !== 'sales_manager') {
    throw new Error('Discount governance failed to flag deviation for sales_rep exceeding 10% threshold!');
  }

  quote.discountGovernance = gov;
  quote.status = 'pending_approval';
  await quote.save();

  // 6. Quote Versioning test
  const quoteV2 = await crmCpqService.createQuoteVersion({
    organizationId: orgId,
    parentQuoteId: quote._id,
    userId: user._id,
    overrides: { title: 'Enterprise Proposal 2026 - Revised' },
  });
  console.log(`✓ Quote versioning verified: ${quote.quoteNumber} (v${quote.version}) -> ${quoteV2.quoteNumber} (v${quoteV2.version}, parent: ${quoteV2.parentQuoteId})`);
  if (quoteV2.version !== 2) throw new Error('Quote versioning did not increment version to 2!');

  // 7. Printable PDF layout test
  const htmlDoc = crmCpqService.generateQuoteHtml(quoteV2);
  if (!htmlDoc.includes('Enterprise Proposal 2026 - Revised') || !htmlDoc.includes('13200')) {
    throw new Error('PDF / Print HTML generation missing critical quote content!');
  }
  console.log(`✓ Printable PDF proposal HTML layout verified (${htmlDoc.length} bytes)`);

  // 8. Digital E-Sign test
  quoteV2.eSign = {
    signedAt: new Date(),
    signerName: 'Jane Doe',
    signerEmail: 'jane@saasinnovators.com',
    signatureData: 'Jane Doe (Chief Technology Officer)',
    signerIp: '192.168.1.1',
  };
  quoteV2.status = 'accepted';
  await quoteV2.save();
  console.log(`✓ Digital E-Sign executed: Signed by ${quoteV2.eSign.signerName} | Status moved to 'accepted'`);

  // 9. Sales Order created from accepted quote test
  const salesOrder = await crmOrderInvoiceService.createOrderFromQuote({
    organizationId: orgId,
    quoteId: quoteV2._id,
    userId: user._id,
  });
  console.log(`✓ SalesOrder created: ${salesOrder.orderNumber} ($${salesOrder.grandTotal}, status: ${salesOrder.status})`);

  // 10. Inventory Stock Reservation on Confirm test
  const confirmedOrder = await crmOrderInvoiceService.confirmSalesOrder({
    organizationId: orgId,
    salesOrderId: salesOrder._id,
    userId: user._id,
  });
  console.log(`✓ SalesOrder confirmed: status=${confirmedOrder.status}, stockReserved=${confirmedOrder.stockReserved}, reservations=${confirmedOrder.reservationIds?.length}`);
  if (!confirmedOrder.stockReserved) throw new Error('Order confirmation failed to reserve inventory stock!');

  // 11. Invoice creation test
  const invoice = await crmOrderInvoiceService.createInvoice({
    organizationId: orgId,
    salesOrderId: confirmedOrder._id,
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    userId: user._id,
  });
  console.log(`✓ Invoice created: ${invoice.invoiceNumber} (Total: $${invoice.grandTotal}, Remaining: $${invoice.remainingAmount}, Status: ${invoice.status})`);

  // 12. Setup HRMS Sales Target for user
  await SalesTarget.deleteMany({ organizationId: orgId, employeeId: user._id });
  const salesTarget = await SalesTarget.create({
    organizationId: orgId,
    employeeId: user._id,
    period: 'Q4 2026',
    targetAmount: 50000,
    achievedAmount: 0,
    commissionTiers: [
      { minAttainmentPercent: 0, commissionPercent: 5 },
      { minAttainmentPercent: 80, commissionPercent: 8 },
      { minAttainmentPercent: 100, commissionPercent: 12 },
    ],
    commissionEarned: 0,
  });
  console.log(`✓ HRMS SalesTarget established for ${user.fullName}: Target $${salesTarget.targetAmount}`);

  // 13. Partial payment test
  const partialResult = await crmOrderInvoiceService.recordPayment({
    organizationId: orgId,
    invoiceId: invoice._id,
    paymentData: {
      amount: 5000,
      paymentMethod: 'bank_transfer',
      referenceNumber: 'WIRE-PART-01',
      notes: 'Initial deposit',
    },
    userId: user._id,
  });
  const partialInvoice = partialResult?.invoice || partialResult;
  console.log(`✓ Partial payment recorded: Paid $5,000, Remaining: $${partialInvoice.remainingAmount}, Status: ${partialInvoice.status}`);
  if (partialInvoice.status !== 'partially_paid') throw new Error('Invoice status should be partially_paid!');

  // Verify deal is NOT yet won
  const dealCheck1 = await Deal.findById(deal._id);
  console.log(`✓ Deal stage after partial payment: ${dealCheck1.stage} (remains in progress as expected)`);
  if (dealCheck1.stage === 'won') throw new Error('Deal should not be won until invoice is FULLY settled!');

  // 14. Full settlement test -> MANDATORY: DEAL ADVANCES TO WON AUTOMATICALLY
  const finalResult = await crmOrderInvoiceService.recordPayment({
    organizationId: orgId,
    invoiceId: invoice._id,
    paymentData: {
      amount: partialInvoice.remainingAmount, // pay off full remaining balance!
      paymentMethod: 'credit_card',
      referenceNumber: 'CC-FINAL-99',
      notes: 'Final settlement',
    },
    userId: user._id,
  });
  const finalInvoice = finalResult?.invoice || finalResult;
  console.log(`✓ Final settlement recorded: Paid $${finalInvoice.paidAmount}, Remaining: $${finalInvoice.remainingAmount}, Status: ${finalInvoice.status}`);
  if (finalInvoice.status !== 'paid') throw new Error('Invoice status should be paid!');

  // Verify deal is now AUTOMATICALLY WON!
  const dealWon = await Deal.findById(deal._id);
  console.log(`✓ Automatic Deal Stage Transition: Stage is now '${dealWon.stage}', Probability: ${dealWon.probability}%`);
  if (dealWon.stage !== 'won') {
    throw new Error('CRITICAL FAILURE: Deal was not automatically moved to won upon full invoice payment!');
  }

  // 15. Verify HRMS SalesTarget recalculation
  const updatedTarget = await SalesTarget.findById(salesTarget._id);
  console.log(`✓ HRMS Sales Target Recalculation:`, {
    target: `$${updatedTarget.targetAmount}`,
    achieved: `$${updatedTarget.achievedAmount}`,
    attainment: `${updatedTarget.attainmentPercent}%`,
    commissionEarned: `$${updatedTarget.commissionEarned}`,
  });
  if (updatedTarget.achievedAmount <= 0 || updatedTarget.commissionEarned <= 0) {
    throw new Error('SalesTarget quota attainment / commission failed to recalculate on deal win!');
  }

  // 16. Contract with renewal date test
  const contract = await crmOrderInvoiceService.createContract({
    organizationId: orgId,
    dealId: deal._id,
    companyId: company._id,
    salesOrderId: salesOrder._id,
    quoteId: quoteV2._id,
    value: 13200,
    startDate: new Date(),
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    renewalDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    noticePeriodDays: 30,
    autoRenew: true,
    terms: 'Annual Enterprise SaaS agreement',
    userId: user._id,
  });
  console.log(`✓ Contract created: ${contract.contractNumber} (Renewal: ${new Date(contract.renewalDate).toISOString().split('T')[0]}, AutoRenew: ${contract.autoRenew})`);

  // 17. Expenses Module Integration: Tag billable expense to company/deal
  let dept = await Department.findOne({ organizationId: orgId });
  if (!dept) {
    dept = await Department.create({
      organizationId: orgId,
      name: 'Sales & Customer Success',
    });
  }

  let expCat = await ExpenseCategory.findOne({ organizationId: orgId });
  if (!expCat) {
    expCat = await ExpenseCategory.create({
      organizationId: orgId,
      name: 'Client Travel',
      code: 'TRV',
    });
  }

  const expenseClaim = await ExpenseClaim.create({
    organizationId: orgId,
    employeeId: user._id,
    departmentId: dept._id,
    claimNumber: 'EXP-' + Date.now().toString().slice(-4),
    title: 'Client Onsite Architecture Workshop',
    companyId: company._id,
    dealId: deal._id,
    isBillableToClient: true,
    status: 'approved',
    items: [
      {
        categoryId: expCat._id,
        merchant: 'United Airlines',
        expenseDate: new Date(),
        amount: 850,
        description: 'Flight and accommodation for deployment engineer',
        isBillableToClient: true,
        companyId: company._id,
        dealId: deal._id,
      },
      {
        categoryId: expCat._id,
        merchant: 'Hyatt Regency',
        expenseDate: new Date(),
        amount: 150,
        description: 'Executive client dinner',
        isBillableToClient: true,
        companyId: company._id,
        dealId: deal._id,
      },
    ],
    totalAmount: 1000,
  });
  console.log(`✓ Tagged billable expense claim created: ${expenseClaim.claimNumber} ($${expenseClaim.totalAmount}) linked to Account: ${company.name}`);

  // 18. Account 360 Aggregation Test
  // Mock req & res for getCompany360
  let captured360Data = null;
  const mockReq = {
    organizationId: orgId,
    params: { id: company._id.toString() },
  };
  const mockRes = {
    json: (d) => { captured360Data = d; },
    status: () => mockRes,
  };
  await getCompany360(mockReq, mockRes);

  console.log(`✓ Account 360 Aggregation Result:`);
  console.log(`   - Company: ${captured360Data.company.name}`);
  console.log(`   - Total Invoiced: $${captured360Data.kpis.totalInvoiced}`);
  console.log(`   - Total Paid: $${captured360Data.kpis.totalPaid}`);
  console.log(`   - Won Deals Revenue: $${captured360Data.kpis.totalWonRevenue}`);
  console.log(`   - Tagged Billable Expenses: $${captured360Data.billableExpenses.totalAmount} (${captured360Data.billableExpenses.items.length} items)`);
  console.log(`   - Active Contracts: ${captured360Data.contracts.length}`);

  if (captured360Data.billableExpenses.totalAmount !== 1000) {
    throw new Error(`Account 360 billable expenses mismatch! Expected 1000, got ${captured360Data.billableExpenses.totalAmount}`);
  }

  // 19. Inventory Release on Order Cancel test
  const cancelledOrder = await crmOrderInvoiceService.cancelSalesOrder({
    organizationId: orgId,
    salesOrderId: confirmedOrder._id,
    userId: user._id,
    reason: 'Test cancellation release',
  });
  console.log(`✓ SalesOrder cancellation: status=${cancelledOrder.status}, stockReserved=${cancelledOrder.stockReserved}`);

  console.log('\n========================================');
  console.log('  ALL PHASE 2 + 3 TESTS PASSED PERFECTLY!');
  console.log('========================================\n');

  await mongoose.disconnect();
}

testPhase23().catch((err) => {
  console.error('\n✗ Test failed with error:', err);
  process.exit(1);
});
