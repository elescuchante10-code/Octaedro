/**
 * Factory para crear proveedores de LLM
 * Permite cambiar entre proveedores sin modificar código de negocio
 */

const GroqProvider = require('./providers/groq.provider');
const OllamaProvider = require('./providers/ollama.provider');
const DeepSeekProvider = require('./providers/deepseek.provider');

class LLMFactory {
  /**
   * Crea un proveedor de LLM basado en la configuración
   * @param {Object} config - Configuración del proveedor
   * @returns {LLMProvider} - Instancia del proveedor
   */
  static create(config = {}) {
    const provider = config.provider || process.env.LLM_PROVIDER || 'groq';

    switch (provider.toLowerCase()) {
      case 'groq':
        return new GroqProvider(
          config.apiKey || process.env.GROQ_API_KEY,
          config.model || process.env.GROQ_MODEL || 'llama3-70b-8192'
        );

      case 'ollama':
        return new OllamaProvider(
          config.baseUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
          config.model || process.env.OLLAMA_MODEL || 'llama3.1'
        );

      case 'deepseek':
        return new DeepSeekProvider(
          config.apiKey || process.env.DEEPSEEK_API_KEY,
          config.model || process.env.DEEPSEEK_MODEL || 'deepseek-chat'
        );

      default:
        throw new Error(`Proveedor de LLM no soportado: ${provider}`);
    }
  }

  /**
   * Lista los proveedores disponibles
   */
  static getAvailableProviders() {
    return [
      {
        name: 'groq',
        description: 'API rápida y barata (recomendada)',
        models: ['llama3-70b-8192', 'llama3-8b-8192', 'mixtral-8x7b-32768'],
        requiresKey: true,
      },
      {
        name: 'ollama',
        description: 'Modelos locales gratuitos',
        models: ['llama3.1', 'llama3', 'mistral', 'codellama'],
        requiresKey: false,
        local: true,
      },
      {
        name: 'deepseek',
        description: 'API económica compatible con OpenAI',
        models: ['deepseek-chat', 'deepseek-coder'],
        requiresKey: true,
      },
    ];
  }

  /**
   * Crea múltiples proveedores con fallback
   * Si el primero falla, intenta con el siguiente
   */
  static createWithFallback(configs) {
    return new LLMFallbackProvider(configs);
  }
}

/**
 * Proveedor que implementa fallback entre múltiples LLMs
 */
class LLMFallbackProvider {
  constructor(configs) {
    this.providers = configs.map(c => LLMFactory.create(c));
  }

  async chat(messages, options = {}) {
    const errors = [];
    
    for (const provider of this.providers) {
      try {
        const result = await provider.chat(messages, options);
        result._provider = provider.getModelInfo().provider;
        return result;
      } catch (error) {
        errors.push({
          provider: provider.getModelInfo().provider,
          error: error.message,
        });
        continue;
      }
    }

    throw new Error(`Todos los proveedores fallaron: ${JSON.stringify(errors)}`);
  }
}

module.exports = LLMFactory;
