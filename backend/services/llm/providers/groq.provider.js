/**
 * Proveedor de LLM: Groq
 * Modelos disponibles: llama3-70b-8192, mixtral-8x7b-32768, gemma-7b-it
 * Docs: https://console.groq.com/docs
 */

const LLMProvider = require('../llm-provider.interface');
const fetch = require('node-fetch');

class GroqProvider extends LLMProvider {
  constructor(apiKey, model = 'llama3-70b-8192') {
    super({ apiKey, model });
    this.apiKey = apiKey;
    this.model = model;
    this.baseUrl = 'https://api.groq.com/openai/v1';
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
      throw new Error(`Groq API error: ${response.status} ${error}`);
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
      throw new Error(`Groq API error: ${response.status} ${error}`);
    }

    return response.body;
  }

  getModelInfo() {
    const pricing = {
      'llama3-70b-8192': { input: 0.00059, output: 0.00079 },
      'llama3-8b-8192': { input: 0.00005, output: 0.00008 },
      'mixtral-8x7b-32768': { input: 0.00024, output: 0.00024 },
      'gemma-7b-it': { input: 0.00007, output: 0.00007 },
    };

    return {
      provider: 'groq',
      model: this.model,
      baseUrl: this.baseUrl,
      pricing: pricing[this.model] || { input: 0, output: 0 },
      maxTokens: 8192,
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

module.exports = GroqProvider;
