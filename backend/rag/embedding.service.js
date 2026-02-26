/**
 * Servicio de Embeddings usando Ollama (local)
 * Modelo: nomic-embed-text (274MB, 768 dimensiones)
 * Alternativa: mxbai-embed-large (335MB, 1024 dimensiones, mejor calidad)
 */

const fetch = require('node-fetch');

class OllamaEmbeddingService {
  constructor() {
    this.baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    this.model = process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text';
    this.dimensions = parseInt(process.env.EMBEDDING_DIMENSIONS) || 768;
  }

  /**
   * Genera embeddings para un texto
   * @param {string} text - Texto a convertir en embedding
   * @returns {Promise<number[]>} - Array de floats (vector)
   */
  async generateEmbedding(text) {
    try {
      const response = await fetch(`${this.baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          prompt: text,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.embedding || !Array.isArray(data.embedding)) {
        throw new Error('Respuesta inválida de Ollama: no contiene embedding');
      }

      return data.embedding;
    } catch (error) {
      console.error('❌ Error generando embedding:', error.message);
      throw error;
    }
  }

  /**
   * Genera embeddings para múltiples textos (batch)
   * @param {string[]} texts - Array de textos
   * @returns {Promise<number[][]>} - Array de vectores
   */
  async generateEmbeddingsBatch(texts) {
    const embeddings = [];
    
    // Ollama no soporta batch nativo, procesamos secuencialmente
    for (const text of texts) {
      const embedding = await this.generateEmbedding(text);
      embeddings.push(embedding);
    }
    
    return embeddings;
  }

  /**
   * Verifica si Ollama está disponible
   */
  async healthCheck() {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        timeout: 5000,
      });
      
      if (!response.ok) {
        return { ok: false, error: 'Ollama no responde' };
      }

      const data = await response.json();
      const models = data.models || [];
      const hasModel = models.some(m => m.name.includes(this.model));

      return {
        ok: true,
        available: true,
        modelInstalled: hasModel,
        model: this.model,
        installedModels: models.map(m => m.name),
      };
    } catch (error) {
      return {
        ok: false,
        available: false,
        error: error.message,
        hint: 'Asegúrate de que Ollama esté corriendo: ollama serve',
      };
    }
  }

  /**
   * Obtiene información del servicio
   */
  getInfo() {
    return {
      provider: 'ollama',
      baseUrl: this.baseUrl,
      model: this.model,
      dimensions: this.dimensions,
    };
  }
}

// Singleton
const embeddingService = new OllamaEmbeddingService();

module.exports = embeddingService;
