/**
 * Proveedor de LLM: Ollama (Local)
 * Corre modelos localmente sin costo
 * Modelos: llama3, llama3.1, mistral, codellama, etc.
 * Docs: https://github.com/ollama/ollama
 */

const LLMProvider = require('../llm-provider.interface');
const fetch = require('node-fetch');

class OllamaProvider extends LLMProvider {
  constructor(baseUrl = 'http://localhost:11434', model = 'llama3.1') {
    super({ baseUrl, model });
    this.baseUrl = baseUrl;
    this.model = model;
  }

  async chat(messages, options = {}) {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages: messages.map(m => ({
          role: m.role,
          content: m.content,
        })),
        stream: false,
        options: {
          temperature: options.temperature ?? 0.7,
          num_predict: options.max_tokens ?? 2000,
          top_p: options.top_p ?? 0.9,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Ollama error: ${response.status} ${error}`);
    }

    const data = await response.json();

    return {
      content: data.message.content,
      usage: {
        prompt_tokens: data.prompt_eval_count || 0,
        completion_tokens: data.eval_count || 0,
        total_tokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
      },
      model: this.model,
      finishReason: data.done ? 'stop' : null,
    };
  }

  async chatWithJSON(messages, schema = null) {
    // Para Ollama, agregamos instrucción explícita de formato JSON
    const jsonMessages = [
      ...messages,
      {
        role: 'system',
        content: 'Responde ÚNICAMENTE con un objeto JSON válido. No incluyas markdown, solo el JSON puro.',
      },
    ];

    const response = await this.chat(jsonMessages);
    
    try {
      const content = response.content.trim();
      
      // Buscar JSON entre ```json y ```
      const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }
      
      // Intentar parsear todo
      return JSON.parse(content);
    } catch (error) {
      console.error('Error parseando JSON de Ollama:', error);
      console.error('Contenido:', response.content);
      throw new Error('Respuesta no es JSON válido');
    }
  }

  async chatStream(messages, options = {}) {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages: messages.map(m => ({
          role: m.role,
          content: m.content,
        })),
        stream: true,
        options: {
          temperature: options.temperature ?? 0.7,
          num_predict: options.max_tokens ?? 2000,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Ollama error: ${response.status} ${error}`);
    }

    return response.body;
  }

  getModelInfo() {
    return {
      provider: 'ollama',
      model: this.model,
      baseUrl: this.baseUrl,
      local: true,
      cost: 'Gratis (local)',
      requirements: 'Ollama debe estar corriendo: ollama serve',
    };
  }

  async listModels() {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) {
        throw new Error('No se pudo obtener modelos');
      }
      const data = await response.json();
      return data.models || [];
    } catch (error) {
      return [];
    }
  }

  async pullModel(modelName) {
    // Este método iniciaría la descarga de un modelo
    // Se usa mediante: ollama pull <modelo>
    console.log(`Para descargar el modelo, ejecuta: ollama pull ${modelName}`);
    return { message: `Ejecuta en terminal: ollama pull ${modelName}` };
  }
}

module.exports = OllamaProvider;
