const crypto = require('crypto');
const AiPythonClient = require('../aiPythonClient');
const groqProvider = require('./providers/groqProvider');
const AiRun = require('../../models/AiRun');
const RecruitmentSettings = require('../../models/RecruitmentSettings');

// Prompt registry mapping
const promptRegistry = {
  linked_in_post: require('./prompts/linkedInPost.v1'),
  resume_parser: require('./prompts/resumeParser.v1'),
  match_scoring: require('./prompts/matchScore.v1'),
  jd_generator: require('./prompts/jdGenerator.v1'),
  multi_channel_post: require('./prompts/multiChannelPost.v1'),
  interview_question_kit: require('./prompts/interviewQuestions.v1'),
  recruiter_copilot: require('./prompts/recruiterCopilot.v1'),
};

class AiService {
  /**
   * Universal AI Generation Gateway
   * @param {Object} params
   * @param {string} params.task - e.g. 'linked_in_post'
   * @param {Object} params.input - input data for the prompt
   * @param {string|ObjectId} params.organizationId
   * @param {string|ObjectId} [params.userId]
   * @param {string} [params.entityType]
   * @param {string|ObjectId} [params.entityId]
   */
  async generate({
    task,
    input,
    organizationId,
    userId = null,
    entityType = '',
    entityId = null,
  }) {
    const promptDef = promptRegistry[task];
    if (!promptDef) {
      throw new Error(`Unregistered AI task: "${task}". Please register prompt in promptRegistry.`);
    }

    // 1. Verify tenant settings if organizationId provided
    if (organizationId) {
      const settings = await RecruitmentSettings.findOne({ organizationId });
      if (settings && !settings.aiEnabled) {
        throw new Error('AI features are disabled for this organization.');
      }
    }

    // 1.5. Standalone Python Microservice Delegation (Zero-Risk Rollback via AI_BACKEND=python)
    if (AiPythonClient.isPythonBackend()) {
      const endpointMap = {
        linked_in_post: '/v1/recruitment/linkedin-post',
        resume_parser: '/v1/recruitment/resume-parse',
        match_scoring: '/v1/recruitment/candidate-match',
        jd_generator: '/v1/recruitment/jd-synthesize',
        multi_channel_post: '/v1/recruitment/social-posts',
        interview_question_kit: '/v1/recruitment/interview-kit',
        recruiter_copilot: '/v1/recruitment/copilot',
      };
      const endpoint = endpointMap[task];
      if (endpoint) {
        try {
          const res = await AiPythonClient.call(endpoint, {
            tenant: { organizationId, userId },
            payload: input,
          });
          return {
            output: res.data,
            provider: res.meta?.provider || 'python_groq',
            model: res.meta?.model || 'openai/gpt-oss-120b',
            tokens: {
              promptTokens: res.meta?.tokensIn || 0,
              completionTokens: res.meta?.tokensOut || 0,
              totalTokens: (res.meta?.tokensIn || 0) + (res.meta?.tokensOut || 0),
            },
            latencyMs: res.meta?.latencyMs || 0,
            isFallback: false,
          };
        } catch (err) {
          console.warn(`[AiService] Python AI call for "${task}" failed, falling back to legacy Node provider:`, err.message);
        }
      }
    }

    // 2. Validate input schema
    const validatedInput = promptDef.inputSchema.parse(input);
    const promptText = promptDef.buildPrompt(validatedInput);
    const inputHash = crypto.createHash('sha256').update(promptText).digest('hex');

    let outputData = null;
    let providerName = 'groq';
    let modelName = groqProvider.getModel();
    let tokens = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
    let latencyMs = 0;

    // 3. Strictly use Groq Provider (no fallbacks)
    if (!groqProvider.isConfigured()) {
      throw new Error(`AI generation failed for task "${task}": GROQ_API_KEY is not configured.`);
    }

    try {
      const result = await groqProvider.generate(task, promptText);
      const validatedOutput = promptDef.outputSchema.parse(result.data);
      outputData = validatedOutput;
      tokens = result.tokens;
      latencyMs = result.latencyMs;
      modelName = result.model;
      providerName = 'groq';
    } catch (groqErr) {
      console.error(`[AiService] Groq provider failed for task "${task}":`, groqErr.message);
      throw new Error(`AI generation failed (${task}): ${groqErr.message}`);
    }

    if (!outputData) {
      throw new Error(`AI generation failed for task "${task}": Model returned empty response.`);
    }

    // 5. Audit Log to AiRun
    if (organizationId) {
      try {
        await AiRun.create({
          organizationId,
          userId,
          task,
          promptVersion: promptDef.version || 'v1',
          model: modelName,
          provider: providerName,
          inputHash,
          output: outputData,
          tokens,
          latencyMs,
          cost: 0,
          entityType,
          entityId,
          humanDisposition: 'pending',
        });

        // Update token usage if tokens consumed
        if (tokens.totalTokens > 0) {
          await RecruitmentSettings.findOneAndUpdate(
            { organizationId },
            { $inc: { aiTokensUsedThisMonth: tokens.totalTokens } },
            { upsert: true }
          );
        }
      } catch (logErr) {
        console.error('[AiService] Failed to record AiRun audit log:', logErr.message);
      }
    }

    return {
      success: true,
      provider: providerName,
      model: modelName,
      data: outputData,
    };
  }
}

module.exports = new AiService();
