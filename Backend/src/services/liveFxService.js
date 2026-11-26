/**
 * Live Real-Time FX Service
 * Connects to global interbank FX APIs with intelligent multi-tier failover and TTL caching.
 */

const LiveFxCache = require('../models/LiveFxCache');

// Comprehensive ISO 4217 currency metadata
const SUPPORTED_CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$', decimalDigits: 2, flag: '🇺🇸' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', decimalDigits: 2, flag: '🇮🇳' },
  { code: 'EUR', name: 'Euro', symbol: '€', decimalDigits: 2, flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound', symbol: '£', decimalDigits: 2, flag: '🇬🇧' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ', decimalDigits: 2, flag: '🇦🇪' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', decimalDigits: 2, flag: '🇨🇦' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'AU$', decimalDigits: 2, flag: '🇦🇺' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'SG$', decimalDigits: 2, flag: '🇸🇬' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', decimalDigits: 0, flag: '🇯🇵' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', decimalDigits: 2, flag: '🇨🇭' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', decimalDigits: 2, flag: '🇨🇳' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$', decimalDigits: 2, flag: '🇭🇰' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', decimalDigits: 2, flag: '🇳🇿' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr', decimalDigits: 2, flag: '🇸🇪' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: '﷼', decimalDigits: 2, flag: '🇸🇦' },
  { code: 'QAR', name: 'Qatari Riyal', symbol: 'QR', decimalDigits: 2, flag: '🇶🇦' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', decimalDigits: 2, flag: '🇿🇦' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', decimalDigits: 2, flag: '🇧🇷' },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'Mex$', decimalDigits: 2, flag: '🇲🇽' },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM', decimalDigits: 2, flag: '🇲🇾' },
  { code: 'THB', name: 'Thai Baht', symbol: '฿', decimalDigits: 2, flag: '🇹🇭' },
  { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp', decimalDigits: 0, flag: '🇮🇩' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩', decimalDigits: 0, flag: '🇰🇷' },
];

// Fallback statutory rates against USD
const BENCHMARK_RATES_USD = {
  USD: 1.0,
  INR: 83.524,
  EUR: 0.925,
  GBP: 0.772,
  AED: 3.6725,
  CAD: 1.378,
  AUD: 1.518,
  SGD: 1.348,
  JPY: 154.25,
  CHF: 0.884,
  CNY: 7.234,
  HKD: 7.825,
  NZD: 1.668,
  SEK: 10.78,
  SAR: 3.751,
  QAR: 3.641,
  ZAR: 18.25,
  BRL: 5.68,
  MXN: 18.22,
  MYR: 4.71,
  THB: 36.45,
  IDR: 16250.0,
  KRW: 1380.0,
};

// In-memory cache for ultra-fast response
const memoryCache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Fetch live exchange rate from source to target currency
 */
async function fetchLiveRate(baseCurrency = 'USD', targetCurrency = 'INR') {
  const base = (baseCurrency || 'USD').toUpperCase().trim();
  const target = (targetCurrency || 'INR').toUpperCase().trim();

  if (base === target) {
    return {
      success: true,
      from: base,
      to: target,
      rate: 1.0,
      provider: 'identity',
      lastUpdated: new Date().toISOString(),
      isLive: true,
    };
  }

  const cacheKey = `${base}_${target}`;
  const now = Date.now();

  // 1. Check in-memory cache
  if (memoryCache.has(cacheKey)) {
    const cached = memoryCache.get(cacheKey);
    if (now - cached.timestamp < CACHE_TTL_MS) {
      return {
        ...cached,
        isFromCache: true,
      };
    }
  }

  // 2. Check MongoDB cache
  try {
    const dbCache = await LiveFxCache.findOne({
      baseCurrency: base,
      createdAt: { $gte: new Date(now - CACHE_TTL_MS) },
    }).lean();

    if (dbCache && dbCache.rates) {
      const rawRate = dbCache.rates[target] || (dbCache.rates.get && dbCache.rates.get(target));
      if (rawRate && typeof rawRate === 'number') {
        const result = {
          success: true,
          from: base,
          to: target,
          rate: rawRate,
          provider: `${dbCache.provider} (Cached)`,
          lastUpdated: dbCache.lastFetchedAt ? new Date(dbCache.lastFetchedAt).toISOString() : new Date().toISOString(),
          isLive: true,
          isFromCache: true,
        };
        memoryCache.set(cacheKey, { ...result, timestamp: now });
        return result;
      }
    }
  } catch (err) {
    // Non-blocking if DB cache lookup fails
  }

  // 3. Tier 1: Query Primary Open Exchange Rate API
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const response = await fetch(`https://open.er-api.com/v6/latest/${base}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'NebulaHub-ERP/2.0' },
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data && data.rates && data.rates[target]) {
        const rate = Math.round(Number(data.rates[target]) * 1000000) / 1000000;
        const result = {
          success: true,
          from: base,
          to: target,
          rate,
          provider: 'open.er-api.com (Live Market)',
          lastUpdated: data.time_last_update_utc || new Date().toISOString(),
          isLive: true,
          isFromCache: false,
        };

        // Cache in memory
        memoryCache.set(cacheKey, { ...result, timestamp: now });

        // Cache in MongoDB (background async)
        try {
          await LiveFxCache.findOneAndUpdate(
            { baseCurrency: base },
            {
              baseCurrency: base,
              rates: data.rates,
              provider: 'open.er-api.com',
              lastFetchedAt: new Date(),
              expiresAt: new Date(now + CACHE_TTL_MS),
            },
            { upsert: true, new: true }
          );
        } catch (e) {
          // Non-blocking
        }

        return result;
      }
    }
  } catch (err) {
    // Primary API failed, fall through to Tier 2
  }

  // 4. Tier 2: Query Secondary Failover (European Central Bank / Frankfurter)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(`https://api.frankfurter.app/latest?from=${base}&to=${target}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data && data.rates && data.rates[target]) {
        const rate = Math.round(Number(data.rates[target]) * 1000000) / 1000000;
        const result = {
          success: true,
          from: base,
          to: target,
          rate,
          provider: 'api.frankfurter.app (ECB Failover)',
          lastUpdated: data.date ? new Date(data.date).toISOString() : new Date().toISOString(),
          isLive: true,
          isFromCache: false,
        };

        memoryCache.set(cacheKey, { ...result, timestamp: now });
        return result;
      }
    }
  } catch (err) {
    // Failover API failed, fall through to Benchmark Table
  }

  // 5. Tier 3: Statutory Benchmark Table Fallback
  const baseToUsd = BENCHMARK_RATES_USD[base] || 1.0;
  const targetToUsd = BENCHMARK_RATES_USD[target] || 1.0;
  const fallbackRate = Math.round((targetToUsd / baseToUsd) * 1000000) / 1000000;

  const result = {
    success: true,
    from: base,
    to: target,
    rate: fallbackRate,
    provider: 'Statutory Benchmark Table (Offline Safe Fallback)',
    lastUpdated: new Date().toISOString(),
    isLive: false,
    isFallback: true,
  };

  memoryCache.set(cacheKey, { ...result, timestamp: now });
  return result;
}

/**
 * Get all supported currencies with metadata
 */
function getSupportedCurrencies() {
  return SUPPORTED_CURRENCIES;
}

/**
 * Get currency symbol by code
 */
function getCurrencySymbol(code = 'USD') {
  const match = SUPPORTED_CURRENCIES.find((c) => c.code === (code || '').toUpperCase());
  return match ? match.symbol : '$';
}

/**
 * Force refresh cache for a given base currency
 */
async function refreshLiveCache(baseCurrency = 'USD') {
  const base = (baseCurrency || 'USD').toUpperCase().trim();
  // Clear memory cache keys matching base
  for (const key of memoryCache.keys()) {
    if (key.startsWith(`${base}_`)) {
      memoryCache.delete(key);
    }
  }
  // Clear Mongo cache
  try {
    await LiveFxCache.deleteMany({ baseCurrency: base });
  } catch (e) {}

  return fetchLiveRate(base, 'INR');
}

module.exports = {
  fetchLiveRate,
  getSupportedCurrencies,
  getCurrencySymbol,
  refreshLiveCache,
  SUPPORTED_CURRENCIES,
  BENCHMARK_RATES_USD,
};
