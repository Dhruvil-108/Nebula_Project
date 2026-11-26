const {
  fetchLiveRate,
  getSupportedCurrencies,
  refreshLiveCache,
} = require('../services/liveFxService');
const {
  simulateCurrencyConversion,
  executeCurrencyConversion,
  rollbackCurrencyConversion,
  getMigrationHistory,
} = require('../services/currencyMigrationService');
const Organization = require('../models/Organization');

/**
 * Get live exchange rate between two currencies
 * GET /api/v1/admin/currency/live-rate?from=USD&to=INR
 */
exports.getLiveRate = async (req, res) => {
  try {
    const { from = 'USD', to = 'INR' } = req.query;
    const result = await fetchLiveRate(from, to);
    return res.json({ success: true, ...result });
  } catch (error) {
    console.error('Error fetching live FX rate:', error);
    return res.status(500).json({ error: 'Failed to fetch live exchange rate.' });
  }
};

/**
 * Get list of all supported ISO currencies
 * GET /api/v1/admin/currency/supported
 */
exports.getSupportedCurrencies = async (req, res) => {
  try {
    const currencies = getSupportedCurrencies();
    return res.json({ success: true, count: currencies.length, currencies });
  } catch (error) {
    console.error('Error fetching supported currencies:', error);
    return res.status(500).json({ error: 'Failed to fetch supported currencies.' });
  }
};

/**
 * Refresh live FX rate cache
 * POST /api/v1/admin/currency/refresh-cache
 */
exports.refreshCache = async (req, res) => {
  try {
    const { baseCurrency = 'USD' } = req.body;
    const result = await refreshLiveCache(baseCurrency);
    return res.json({ success: true, message: 'Live FX cache refreshed.', ...result });
  } catch (error) {
    console.error('Error refreshing live FX cache:', error);
    return res.status(500).json({ error: 'Failed to refresh FX cache.' });
  }
};

/**
 * Dry-run simulation of cross-module conversion impact
 * POST /api/v1/admin/currency/simulate
 */
exports.simulateConversion = async (req, res) => {
  try {
    const orgId = req.organizationId;
    const {
      sourceCurrency = 'USD',
      targetCurrency = 'INR',
      exchangeRate = 1.0,
      modules = ['expenses', 'crm', 'hrms', 'inventory'],
      strategy = 'active_records_only',
    } = req.body;

    if (!targetCurrency) {
      return res.status(400).json({ error: 'Target currency is required.' });
    }

    if (Number(exchangeRate) <= 0) {
      return res.status(400).json({ error: 'Exchange rate must be greater than zero.' });
    }

    const simulation = await simulateCurrencyConversion({
      organizationId: orgId,
      sourceCurrency,
      targetCurrency,
      exchangeRate,
      modules,
      strategy,
    });

    return res.json({ success: true, simulation });
  } catch (error) {
    console.error('Error simulating currency conversion:', error);
    return res.status(500).json({ error: error.message || 'Failed to simulate currency conversion.' });
  }
};

/**
 * Execute atomic cross-module currency conversion
 * POST /api/v1/admin/currency/execute
 */
exports.executeConversion = async (req, res) => {
  try {
    const orgId = req.organizationId;
    const userId = req.user._id;
    const {
      sourceCurrency = 'USD',
      targetCurrency,
      exchangeRate,
      rateSource = 'live_market',
      liveProviderDetails,
      modules = ['expenses', 'crm', 'hrms', 'inventory', 'recruitment'],
      strategy = 'active_records_only',
      confirmationWord = 'CONVERT_CURRENCY',
      confirm = true,
      notes = '',
    } = req.body;

    if (!targetCurrency) {
      return res.status(400).json({ error: 'Target currency is required.' });
    }

    if (Number(exchangeRate) <= 0) {
      return res.status(400).json({ error: 'Exchange rate must be greater than zero.' });
    }

    if (confirmationWord && confirmationWord !== 'CONVERT_CURRENCY' && confirmationWord !== 'CONFIRM') {
      return res.status(400).json({ error: 'Safety confirmation text "CONVERT_CURRENCY" required to execute.' });
    }

    const result = await executeCurrencyConversion({
      organizationId: orgId,
      sourceCurrency,
      targetCurrency,
      exchangeRate,
      rateSource,
      liveProviderDetails,
      modules,
      strategy,
      userId,
      notes,
    });

    return res.json({ success: true, message: 'Global currency conversion executed successfully.', ...result });
  } catch (error) {
    console.error('Error executing currency conversion:', error);
    return res.status(500).json({ error: error.message || 'Failed to execute currency conversion.' });
  }
};

/**
 * Rollback previous currency conversion batch
 * POST /api/v1/admin/currency/rollback/:batchId
 */
exports.rollbackConversion = async (req, res) => {
  try {
    const orgId = req.organizationId;
    const userId = req.user._id;
    const { batchId } = req.params;

    if (!batchId) {
      return res.status(400).json({ error: 'Batch ID is required for rollback.' });
    }

    const result = await rollbackCurrencyConversion({
      organizationId: orgId,
      batchId,
      userId,
    });

    return res.json({ success: true, message: 'Conversion batch successfully rolled back.', ...result });
  } catch (error) {
    console.error('Error rolling back currency conversion:', error);
    return res.status(500).json({ error: error.message || 'Failed to rollback currency conversion.' });
  }
};

/**
 * Get migration history
 * GET /api/v1/admin/currency/history
 */
exports.getMigrationHistory = async (req, res) => {
  try {
    const orgId = req.organizationId;
    const history = await getMigrationHistory(orgId);
    return res.json({ success: true, count: history.length, history });
  } catch (error) {
    console.error('Error fetching migration history:', error);
    return res.status(500).json({ error: 'Failed to fetch migration history.' });
  }
};
