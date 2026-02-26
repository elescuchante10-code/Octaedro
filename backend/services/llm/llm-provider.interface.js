/**
 * Interfaz base para todos los proveedores de LLM
 * Define el contrato que deben implementar todos los providers
 */

class LLMProvider {
  constructor(config = {}) {
    this.config = config;
  }

  /**
   * Envía mensajes al LLM y retorna la respuesta
   * @param {Array} messages - Array de mensajes [{role, content}]
   * @param {Object} options - Opciones adicionales
   * @returns {Promise<Object>} - {content, usage, model}
   */
  async chat(messages, options = {}) {
    throw new Error('Method chat() must be implemented');
  }

  /**
   * Genera una respuesta en formato JSON estructurado
   * @param {Array} messages - Array de mensajes
   * @param {Object} schema - Esquema JSON esperado (opcional)
   * @returns {Promise<Object>} - Objeto JSON parseado
   */
  async chatWithJSON(messages, schema = null) {
    const response = await this.chat(messages, {
      ...this.config,
      response_format: { type: 'json_object' },
    });

    try {
      // Intentar extraer JSON de la respuesta
      const content = response.content;
      
      // Buscar JSON entre ```json y ```
      const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }
      
      // Intentar parsear todo el contenido
      return JSON.parse(content);
    } catch (error) {
      console.error('Error parseando JSON:', error);
      console.error('Contenido recibido:', response.content);
      throw new Error('La respuesta no es un JSON válido');
    }
  }

  /**
   * Genera un stream de respuestas (para chats en tiempo real)
   * @param {Array} messages - Array de mensajes
   * @param {Object} options - Opciones adicionales
   * @returns {Promise<ReadableStream>} - Stream de datos
   */
  async chatStream(messages, options = {}) {
    throw new Error('Method chatStream() must be implemented');
  }

  /**
   * Retorna información del modelo y proveedor
   */
  getModelInfo() {
    throw new Error('Method getModelInfo() must be implemented');
  }

  /**
   * Estima el costo de una solicitud
   * @param {number} inputTokens - Tokens de entrada
   * @param {number} outputTokens - Tokens de salida
   */
  estimateCost(inputTokens, outputTokens) {
    // Por defecto, devuelve 0 (para modelos locales)
    return {
      input: 0,
      output: 0,
      total: 0,
      currency: 'USD',
    };
  }
}

module.exports = LLMProvider;
