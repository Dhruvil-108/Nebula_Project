const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Deal = require('../models/Deal');
const Contact = require('../models/Contact');
const Company = require('../models/Company');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');
const { evaluateAssignment } = require('../services/crmAssignmentService');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Previews rows and detects duplicate records in tenant database
 * POST /api/crm/import/preview
 */
const previewImport = async (req, res) => {
  try {
    const { entityType, rows } = req.body;
    if (!['lead', 'deal', 'contact', 'company'].includes(entityType)) {
      return res.status(400).json({ error: 'Invalid entityType for import.' });
    }
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'Rows array is required.' });
    }

    const duplicates = [];
    const sampleRows = rows.slice(0, 5);

    if (entityType === 'lead') {
      const emails = rows.map((r) => r.email?.trim().toLowerCase()).filter(Boolean);
      const existingLeads = await Lead.find(
        scopedFilter(req, { email: { $in: emails }, isDeleted: false }),
        'email leadName _id'
      ).lean();

      const existingMap = new Map();
      for (const l of existingLeads) {
        if (l.email) existingMap.set(l.email.toLowerCase(), l._id);
      }

      rows.forEach((row, idx) => {
        const em = row.email?.trim().toLowerCase();
        if (em && existingMap.has(em)) {
          duplicates.push({
            rowIndex: idx,
            identifier: em,
            existingId: existingMap.get(em),
            matchedOn: 'email',
          });
        }
      });
    } else if (entityType === 'contact') {
      const emails = rows.map((r) => r.email?.trim().toLowerCase()).filter(Boolean);
      const existingContacts = await Contact.find(
        scopedFilter(req, { email: { $in: emails }, isDeleted: false }),
        'email fullName _id'
      ).lean();

      const existingMap = new Map();
      for (const c of existingContacts) {
        if (c.email) existingMap.set(c.email.toLowerCase(), c._id);
      }

      rows.forEach((row, idx) => {
        const em = row.email?.trim().toLowerCase();
        if (em && existingMap.has(em)) {
          duplicates.push({
            rowIndex: idx,
            identifier: em,
            existingId: existingMap.get(em),
            matchedOn: 'email',
          });
        }
      });
    } else if (entityType === 'company') {
      const names = rows.map((r) => r.name?.trim()).filter(Boolean);
      const existingCompanies = await Company.find(
        scopedFilter(req, { name: { $in: names }, isDeleted: false }),
        'name _id'
      ).lean();

      const existingMap = new Map();
      for (const c of existingCompanies) {
        if (c.name) existingMap.set(c.name.toLowerCase(), c._id);
      }

      rows.forEach((row, idx) => {
        const nm = row.name?.trim().toLowerCase();
        if (nm && existingMap.has(nm)) {
          duplicates.push({
            rowIndex: idx,
            identifier: row.name,
            existingId: existingMap.get(nm),
            matchedOn: 'name',
          });
        }
      });
    } else if (entityType === 'deal') {
      const names = rows.map((r) => r.dealName?.trim()).filter(Boolean);
      const existingDeals = await Deal.find(
        scopedFilter(req, { dealName: { $in: names }, isDeleted: false }),
        'dealName _id'
      ).lean();

      const existingMap = new Map();
      for (const d of existingDeals) {
        if (d.dealName) existingMap.set(d.dealName.toLowerCase(), d._id);
      }

      rows.forEach((row, idx) => {
        const nm = row.dealName?.trim().toLowerCase();
        if (nm && existingMap.has(nm)) {
          duplicates.push({
            rowIndex: idx,
            identifier: row.dealName,
            existingId: existingMap.get(nm),
            matchedOn: 'dealName',
          });
        }
      });
    }

    return res.json({
      totalRows: rows.length,
      sampleRows,
      duplicateCount: duplicates.length,
      duplicates,
    });
  } catch (err) {
    console.error('[crmImportController.previewImport] Error:', err);
    return res.status(500).json({ error: 'Failed to preview import.' });
  }
};

/**
 * Executes batch import with duplicate handling strategy (skip or overwrite)
 * POST /api/crm/import/execute
 */
const executeImport = async (req, res) => {
  try {
    const { entityType, rows, duplicateStrategy = 'skip' } = req.body;
    if (!['lead', 'deal', 'contact', 'company'].includes(entityType)) {
      return res.status(400).json({ error: 'Invalid entityType for import.' });
    }
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'Rows array is required.' });
    }

    let importedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        if (entityType === 'lead') {
          const email = row.email?.trim().toLowerCase();
          const leadName = row.leadName || row.name || row['Full Name'];
          if (!leadName) {
            skippedCount++;
            continue;
          }

          let existing = null;
          if (email) {
            existing = await Lead.findOne(scopedFilter(req, { email, isDeleted: false }));
          }

          if (existing) {
            if (duplicateStrategy === 'skip') {
              skippedCount++;
              continue;
            } else {
              // Overwrite
              if (row.company) existing.company = row.company;
              if (row.phone) existing.phone = row.phone;
              if (row.industry) existing.industry = row.industry;
              await existing.save();
              updatedCount++;
            }
          } else {
            // New Lead — evaluate auto-assignment
            const assignment = await evaluateAssignment(req.organizationId, 'lead', {
              source: row.source || 'other',
              industry: row.industry || '',
            });

            await Lead.create({
              organizationId: req.organizationId,
              leadName: String(leadName).trim(),
              company: row.company || '',
              email: email || '',
              phone: row.phone || '',
              source: row.source || 'other',
              industry: row.industry || '',
              status: row.status || 'new',
              owner: assignment?.owner || req.user._id,
              salesTeamId: assignment?.salesTeamId || null,
              territoryId: assignment?.territoryId || null,
              notes: row.notes || '',
            });
            importedCount++;
          }
        } else if (entityType === 'contact') {
          const email = row.email?.trim().toLowerCase();
          const fullName = row.fullName || row.name;
          if (!fullName) {
            skippedCount++;
            continue;
          }

          let existing = null;
          if (email) {
            existing = await Contact.findOne(scopedFilter(req, { email, isDeleted: false }));
          }

          if (existing) {
            if (duplicateStrategy === 'skip') {
              skippedCount++;
              continue;
            } else {
              if (row.phone) existing.phone = row.phone;
              if (row.title) existing.title = row.title;
              await existing.save();
              updatedCount++;
            }
          } else {
            await Contact.create({
              organizationId: req.organizationId,
              fullName: String(fullName).trim(),
              email: email || '',
              phone: row.phone || '',
              title: row.title || '',
              owner: req.user._id,
            });
            importedCount++;
          }
        } else if (entityType === 'company') {
          const name = row.name || row.companyName;
          if (!name) {
            skippedCount++;
            continue;
          }
          const existing = await Company.findOne(scopedFilter(req, { name: name.trim(), isDeleted: false }));
          if (existing) {
            if (duplicateStrategy === 'skip') {
              skippedCount++;
              continue;
            } else {
              if (row.industry) existing.industry = row.industry;
              if (row.website) existing.website = row.website;
              await existing.save();
              updatedCount++;
            }
          } else {
            await Company.create({
              organizationId: req.organizationId,
              name: String(name).trim(),
              industry: row.industry || '',
              website: row.website || '',
              phone: row.phone || '',
            });
            importedCount++;
          }
        } else if (entityType === 'deal') {
          const dealName = row.dealName || row.name;
          const amount = Number(row.amount) || 0;
          if (!dealName) {
            skippedCount++;
            continue;
          }
          await Deal.create({
            organizationId: req.organizationId,
            dealName: String(dealName).trim(),
            amount,
            probability: Number(row.probability) || 20,
            stage: row.stage || 'new',
            salesperson: req.user._id,
          });
          importedCount++;
        }
      } catch (rowErr) {
        errors.push({ rowIndex: i, error: rowErr.message });
      }
    }

    createAuditLog(req, {
      action: 'crm_csv_import',
      entityType,
      details: { total: rows.length, importedCount, updatedCount, skippedCount },
    });

    return res.json({
      message: 'Import execution completed.',
      totalProcessed: rows.length,
      importedCount,
      updatedCount,
      skippedCount,
      errors,
    });
  } catch (err) {
    console.error('[crmImportController.executeImport] Error:', err);
    return res.status(500).json({ error: 'Failed to execute import.' });
  }
};

module.exports = { previewImport, executeImport };
