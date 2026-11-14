const mongoose = require('mongoose');
const Product = require('../models/Product');
const PriceBook = require('../models/PriceBook');
const TaxCode = require('../models/TaxCode');
const Item = require('../models/Item');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ─────────────────────────────────────────────────────────
// Products
// ─────────────────────────────────────────────────────────
const getProducts = async (req, res) => {
  try {
    const { search, category, activeOnly } = req.query;
    const filter = { isDeleted: false };

    if (activeOnly === 'true') filter.isActive = true;
    if (category) filter.category = category;
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ name: rx }, { sku: rx }, { description: rx }];
    }

    const products = await Product.find(scopedFilter(req, filter))
      .populate('inventoryItemId', 'sku name currentStock')
      .populate('taxCodeId', 'code name ratePercent')
      .sort({ name: 1 })
      .lean();

    return res.json(products);
  } catch (err) {
    console.error('[productPriceBookController.getProducts] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch products.' });
  }
};

const createProduct = async (req, res) => {
  try {
    const {
      sku,
      name,
      description,
      category,
      unitPrice,
      costPrice,
      currency,
      taxCodeId,
      inventoryItemId,
      isActive,
    } = req.body;

    if (!sku || !name) {
      return res.status(400).json({ error: 'SKU and product name are required.' });
    }

    // Check SKU duplicate
    const existing = await Product.findOne(
      scopedFilter(req, { sku: sku.trim().toUpperCase(), isDeleted: false })
    );
    if (existing) {
      return res.status(409).json({ error: `Product with SKU "${sku.toUpperCase()}" already exists.` });
    }

    let taxRatePercent = 0;
    if (taxCodeId && mongoose.Types.ObjectId.isValid(taxCodeId)) {
      const tc = await TaxCode.findOne(scopedFilter(req, { _id: taxCodeId }));
      if (tc) taxRatePercent = tc.ratePercent;
    }

    const product = await Product.create({
      organizationId: req.organizationId,
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      description: description || '',
      category: category || 'General',
      unitPrice: Number(unitPrice) || 0,
      costPrice: Number(costPrice) || 0,
      currency: currency || 'USD',
      taxCodeId: taxCodeId && mongoose.Types.ObjectId.isValid(taxCodeId) ? taxCodeId : null,
      taxRatePercent,
      inventoryItemId: inventoryItemId && mongoose.Types.ObjectId.isValid(inventoryItemId) ? inventoryItemId : null,
      isActive: isActive !== false,
    });

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'product_created',
      entity: 'product',
      entityId: product._id,
      metadata: { sku: product.sku, name: product.name, unitPrice: product.unitPrice },
      ip: req.ip,
    });

    return res.status(201).json(product);
  } catch (err) {
    console.error('[productPriceBookController.createProduct] Error:', err);
    return res.status(500).json({ error: 'Failed to create product.' });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }

    const patch = { ...req.body };
    delete patch.organizationId;
    delete patch.isDeleted;

    if (patch.sku) patch.sku = String(patch.sku).trim().toUpperCase();

    const product = await Product.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: patch },
      { new: true, runValidators: true }
    );

    if (!product) return res.status(404).json({ error: 'Product not found.' });

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'product_updated',
      entity: 'product',
      entityId: id,
      metadata: { patch },
      ip: req.ip,
    });

    return res.json(product);
  } catch (err) {
    console.error('[productPriceBookController.updateProduct] Error:', err);
    return res.status(500).json({ error: 'Failed to update product.' });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }

    const product = await Product.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id } },
      { new: true }
    );

    if (!product) return res.status(404).json({ error: 'Product not found.' });

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'product_deleted',
      entity: 'product',
      entityId: id,
      ip: req.ip,
    });

    return res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    console.error('[productPriceBookController.deleteProduct] Error:', err);
    return res.status(500).json({ error: 'Failed to delete product.' });
  }
};

// ─────────────────────────────────────────────────────────
// PriceBooks
// ─────────────────────────────────────────────────────────
const getPriceBooks = async (req, res) => {
  try {
    const priceBooks = await PriceBook.find(scopedFilter(req, { isDeleted: false }))
      .populate('entries.productId', 'sku name unitPrice category')
      .sort({ isStandard: -1, name: 1 })
      .lean();

    return res.json(priceBooks);
  } catch (err) {
    console.error('[productPriceBookController.getPriceBooks] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch price books.' });
  }
};

const createPriceBook = async (req, res) => {
  try {
    const { name, description, currency, isStandard, entries = [] } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'PriceBook name is required.' });
    }

    if (isStandard) {
      await PriceBook.updateMany(
        scopedFilter(req, { isStandard: true }),
        { $set: { isStandard: false } }
      );
    }

    const priceBook = await PriceBook.create({
      organizationId: req.organizationId,
      name: name.trim(),
      description: description || '',
      currency: currency || 'USD',
      isStandard: !!isStandard,
      entries,
    });

    return res.status(201).json(priceBook);
  } catch (err) {
    console.error('[productPriceBookController.createPriceBook] Error:', err);
    return res.status(500).json({ error: 'Failed to create price book.' });
  }
};

const updatePriceBook = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid price book ID.' });
    }

    const patch = { ...req.body };
    delete patch.organizationId;
    delete patch.isDeleted;

    if (patch.isStandard) {
      await PriceBook.updateMany(
        scopedFilter(req, { _id: { $ne: id }, isStandard: true }),
        { $set: { isStandard: false } }
      );
    }

    const priceBook = await PriceBook.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: patch },
      { new: true }
    );

    if (!priceBook) return res.status(404).json({ error: 'Price book not found.' });

    return res.json(priceBook);
  } catch (err) {
    console.error('[productPriceBookController.updatePriceBook] Error:', err);
    return res.status(500).json({ error: 'Failed to update price book.' });
  }
};

const deletePriceBook = async (req, res) => {
  try {
    const { id } = req.params;
    const priceBook = await PriceBook.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id } },
      { new: true }
    );

    if (!priceBook) return res.status(404).json({ error: 'Price book not found.' });
    return res.json({ message: 'Price book deleted successfully.' });
  } catch (err) {
    console.error('[productPriceBookController.deletePriceBook] Error:', err);
    return res.status(500).json({ error: 'Failed to delete price book.' });
  }
};

// ─────────────────────────────────────────────────────────
// Tax Codes List
// ─────────────────────────────────────────────────────────
const getTaxCodes = async (req, res) => {
  try {
    const taxCodes = await TaxCode.find(scopedFilter(req, { active: true }))
      .sort({ ratePercent: 1 })
      .lean();
    return res.json(taxCodes);
  } catch (err) {
    console.error('[productPriceBookController.getTaxCodes] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch tax codes.' });
  }
};

module.exports = {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getPriceBooks,
  createPriceBook,
  updatePriceBook,
  deletePriceBook,
  getTaxCodes,
};
