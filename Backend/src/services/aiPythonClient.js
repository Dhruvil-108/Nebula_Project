/**
 * Thin HTTP Client connecting Node.js to the standalone Python AI Microservice (ai/)
 * 
 * Supports:
 * - Zero-risk rollback feature flag: process.env.AI_BACKEND ('python' | 'node')
 * - Multi-tenant context passing (organizationId, userId, roles, today)
 * - Internal service authentication via X-Internal-Key
 * - Automatic persistence of AI telemetry (meta) to MongoDB AiRun collection
 */

const AiRun = require('../models/AiRun');

const AI_BACKEND = process.env.AI_BACKEND || 'python';
const AI_SERVICE_URL = (process.env.AI_SERVICE_URL || 'http://127.0.0.1:8001').replace(/\/+$/, '');
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY || 'nebula_internal_dev_secret_change_in_production';
const DEFAULT_TIMEOUT_MS = parseInt(process.env.AI_TIMEOUT_MS, 10) || 20000;

class AiPythonClient {
  /**
   * Check whether Python microservice should be called
   * @returns {boolean}
   */
  static isPythonBackend() {
    return (process.env.AI_BACKEND || AI_BACKEND).toLowerCase() === 'python';
  }

  /**
   * Execute an AI task via the Python service
   * 
   * @param {string} endpoint - e.g. '/v1/crm/lead-score', '/v1/recruitment/resume-parser'
   * @param {Object} options
   * @param {Object} options.tenant - { organizationId, userId, roles, today }
   * @param {Object} options.payload - task-specific payload
   * @param {number} [options.timeoutMs]
   * @returns {Promise<{ data: any, meta: any }>}
   */
  static async call(endpoint, { tenant, payload, timeoutMs = DEFAULT_TIMEOUT_MS }) {
    if (!tenant || !tenant.organizationId) {
      throw new Error('[AiPythonClient] tenant.organizationId is strictly required for all AI requests.');
    }

    const url = `${AI_SERVICE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const tenantPayload = {
      organizationId: String(tenant.organizationId),
      userId: tenant.userId ? String(tenant.userId) : null,
      roles: Array.isArray(tenant.roles) ? tenant.roles : (tenant.role ? [tenant.role] : []),
      today: tenant.today || new Date().toISOString().split('T')[0],
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Key': INTERNAL_API_KEY,
        },
        body: JSON.stringify({
          tenant: tenantPayload,
          payload: payload || {},
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        let message = `AI service failed (HTTP ${response.status})`;
        try {
          const parsed = JSON.parse(errorText);
          message = parsed.detail || parsed.message || parsed.error || message;
        } catch {
          if (errorText && errorText.length < 200) message = errorText;
        }
        throw new Error(message);
      }

      const result = await response.json();
      const meta = result.meta || {};

      // Audit log into Node.js MongoDB AiRun
      try {
        const tokensIn = meta.tokensIn || 0;
        const tokensOut = meta.tokensOut || 0;
        const totalTokens = tokensIn + tokensOut;
        const costUsd = Number(((tokensIn * 0.59 + tokensOut * 0.79) / 1000000).toFixed(6));

        let moduleName = 'general';
        const ep = endpoint.toLowerCase();
        if (ep.includes('/crm')) moduleName = 'crm';
        else if (ep.includes('/recruitment')) moduleName = 'recruitment';
        else if (ep.includes('/expense')) moduleName = 'expenses';
        else if (ep.includes('/inventory')) moduleName = 'inventory';
        else if (ep.includes('/hrms') || ep.includes('/hr')) moduleName = 'hrms';
        else if (ep.includes('/analytics')) moduleName = 'analytics';

        await AiRun.create({
          organizationId: tenantPayload.organizationId,
          userId: tenantPayload.userId,
          task: meta.task || endpoint.replace(/^\/v1\//, '').replace(/\//g, '_'),
          module: moduleName,
          provider: meta.provider || 'python_groq',
          model: meta.model || 'openai/gpt-oss-120b',
          inputHash: meta.inputHash || '',
          promptVersion: meta.promptVersion || 'v1.0',
          tokens: {
            promptTokens: tokensIn,
            completionTokens: tokensOut,
            totalTokens: totalTokens,
          },
          tokensUsed: {
            inputTokens: tokensIn,
            outputTokens: tokensOut,
            totalTokens: totalTokens,
          },
          costUsd,
          latencyMs: meta.latencyMs || 0,
          status: 'success',
          output: result.data,
        });
      } catch (logErr) {
        // Do not fail the client request if audit logging encounters a transient DB issue
        console.warn('[AiPythonClient] Non-fatal: Failed to persist AiRun audit log:', logErr.message);
      }

      return {
        data: result.data,
        meta: result.meta,
      };
    } catch (err) {
      clearTimeout(timeoutId);
      console.error(`[AiPythonClient] Error calling ${endpoint}:`, err.message);
      throw err;
    }
  }
}

module.exports = AiPythonClient;
