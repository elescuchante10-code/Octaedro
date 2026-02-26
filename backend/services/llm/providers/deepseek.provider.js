/**
 * Proveedor de LLM: DeepSeek
 * API compatible con OpenAI
 * Modelos: deepseek-chat, deepseek-coder
 * Docs: https://platform.deepseek.com/
 */

const LLMProvider = require('../llm-provider.interface');
const fetch = require('node-fetch');

class DeepSeekProvider extends LLMProvider {
  constructor(apiKey, model = 'deepseek-chat') {
    super({ apiKey, model });
    this.apiKey = apiKey;
    this.model = model;
    this.baseUrl = 'https://api.deepseek.com';
  }

  async chat(messages, options = {}) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages: messages.map(m => ({
          role: m.role,
          content: m.content,
        })),
        temperature: options.temperature ?? 0.7,
        max_tokens: options.max_tokens ?? 2000,
        top_p: options.top_p ?? 1,
        response_format: options.response_format,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`DeepSeek API error: ${response.status} ${error}`);
    }

    const data = await response.json();

    return {
      content: data.choices[0].message.content,
      usage: data.usage,
      model: data.model,
      finishReason: data.choices[0].finish_reason,
    };
  }

  async chatStream(messages, options = {}) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages: messages.map(m => ({
          role: m.role,
          content: m.content,
        })),
        temperature: options.temperature ?? 0.7,
        max_tokens: options.max_tokens ?? 2000,
        stream: true,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`DeepSeek API error: ${response.status} ${error}`);
    }

    return response.body;
  }

  getModelInfo() {
    const pricing = {
      'deepseek-chat': { input: 0.00014, output: 0.00028 },
      'deepseek-coder': { input: 0.00014, output: 0.00028 },
    };

    return {
      provider: 'deepseek',
      model: this.model,
      baseUrl: this.baseUrl,
      pricing: pricing[this.model] || { input: 0.00014, output: 0.00028 },
      maxTokens: 8192,
      contextWindow: 64000,
    };
  }

  estimateCost(inputTokens, outputTokens) {
    const pricing = this.getModelInfo().pricing;
    const inputCost = (inputTokens / 1000) * pricing.input;
    const outputCost = (outputTokens / 1000) * pricing.output;
    
    return {
      input: inputCost,
      output: outputCost,
      total: inputCost + outputCost,
      currency: 'USD',
    };
  }
}

module.exports = DeepSeekProvider;
