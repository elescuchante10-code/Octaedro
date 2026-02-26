/**
 * Controller para Dashboard de Empresas
 * Chat RAG con documentos subidos - Usa MySQL
 */

const vectorStoreService = require('../rag/vector-store.service');
const LLMFactory = require('../services/llm/llm-factory');
const database = require('../config/database');

class EnterpriseController {
  constructor() {
    this.llm = LLMFactory.create();
  }

  /**
   * Chat RAG - Recibe pregunta y responde con contexto de documentos
   */
  async chat(req, res) {
    try {
      const { mensaje, conversacion_id, documento_id } = req.body;
      const userId = req.user?.id || 1;

      if (!mensaje) {
        return res.status(400).json({ error: 'Mensaje requerido' });
      }

      console.log(`💬 Usuario ${userId}: "${mensaje.substring(0, 60)}..."`);

      // 1. Buscar documentos relevantes
      const resultados = await vectorStoreService.search(mensaje, {
        limit: 5,
        filter: documento_id ? `documento_id = ${documento_id}` : null
      });

      console.log(`📚 Encontrados ${resultados.length} chunks relevantes`);

      // 2. Preparar contexto
      const contexto = resultados.map((r, i) => 
        `[Documento ${i + 1}]:\n${r.chunk_text}`
      ).join('\n\n---\n\n');

      const fuentes = resultados.map(r => ({
        documento_id: r.documento_id,
        chunk_id: r.id,
        preview: r.chunk_text.substring(0, 150) + '...',
        score: r.score
      }));

      // 3. Crear mensajes para LLM
      const systemPrompt = `Eres un consultor experto en el futuro del trabajo y el impacto de la IA en el mercado laboral. 

INSTRUCCIONES:
- Responde basándote ÚNICAMENTE en la información de los documentos proporcionados
- Si la información no está en los documentos, indica claramente que no tienes esa información
- Cita las fuentes cuando sea relevante
- Sé conciso pero completo
- Si el usuario pregunta sobre datos específicos (salarios, estadísticas), presenta la información de manera clara
- Sugiere visualizaciones o gráficos cuando sea apropiado

DOCUMENTOS DE REFERENCIA:
${contexto}`;

      // 4. Obtener o crear conversación
      let conversacion;
      
      if (conversacion_id) {
        conversacion = await database.queryOne(
          'SELECT * FROM conversaciones_empresas WHERE id = ? AND id_user = ?',
          [conversacion_id, userId]
        );
      }

      let mensajesHistorial = [];
      
      if (!conversacion) {
        // Crear nueva conversación
        const titulo = mensaje.substring(0, 50) + (mensaje.length > 50 ? '...' : '');
        const result = await database.insert(
          `INSERT INTO conversaciones_empresas (id_user, id_documento, titulo, mensajes, total_mensajes)
           VALUES (?, ?, ?, ?, ?)`,
          [userId, documento_id || null, titulo, '[]', 0]
        );
        
        conversacion = {
          id: result.insertId,
          mensajes: '[]',
          total_mensajes: 0
        };
      } else {
        // Parsear mensajes existentes
        mensajesHistorial = JSON.parse(conversacion.mensajes || '[]');
      }

      // 5. Llamar al LLM
      const messages = [
        { role: 'system', content: systemPrompt },
        ...mensajesHistorial.slice(-6).map(m => ({
          role: m.role,
          content: m.content
        })),
        { role: 'user', content: mensaje }
      ];

      const respuesta = await this.llm.chat(messages, {
        temperature: 0.7,
        max_tokens: 2000
      });

      // 6. Guardar mensajes en conversación
      const nuevosMensajes = [
        ...mensajesHistorial,
        { role: 'user', content: mensaje, timestamp: new Date().toISOString() },
        { role: 'assistant', content: respuesta.content, timestamp: new Date().toISOString(), fuentes }
      ];

      const totalTokens = (respuesta.usage?.total_tokens || 0) + 
                          parseInt(conversacion.tokens_usados_total || 0);

      await database.update(
        `UPDATE conversaciones_empresas 
         SET mensajes = ?,
             fecha_ultimo_mensaje = NOW(),
             total_mensajes = ?,
             tokens_usados_total = ?
         WHERE id = ?`,
        [
          JSON.stringify(nuevosMensajes),
          nuevosMensajes.length,
          totalTokens,
          conversacion.id
        ]
      );

      // 7. Sugerir visualizaciones
      const visualizaciones = this.suggestVisualizations(mensaje, respuesta.content);

      res.json({
        success: true,
        conversacion_id: conversacion.id,
        respuesta: respuesta.content,
        fuentes: fuentes,
        visualizaciones_sugeridas: visualizaciones,
        tokens_usados: respuesta.usage,
        modelo: respuesta.model
      });

    } catch (error) {
      console.error('Error en chat:', error);
      res.status(500).json({
        error: 'Error procesando mensaje',
        message: error.message
      });
    }
  }

  /**
   * Sugiere visualizaciones basadas en la pregunta y respuesta
   */
  suggestVisualizations(pregunta, respuesta) {
    const visualizaciones = [];
    const preguntaLower = pregunta.toLowerCase();
    const respuestaLower = respuesta.toLowerCase();

    if (preguntaLower.includes('porcentaje') || preguntaLower.includes('%') || respuestaLower.includes('%')) {
      visualizaciones.push({
        tipo: 'pie',
        titulo: 'Distribución por porcentaje',
        descripcion: 'Mostrar proporciones de los datos mencionados'
      });
    }

    if (preguntaLower.includes('comparar') || preguntaLower.includes('diferencia') || preguntaLower.includes('vs')) {
      visualizaciones.push({
        tipo: 'bar',
        titulo: 'Comparación de valores',
        descripcion: 'Comparación lado a lado de las métricas'
      });
    }

    if (preguntaLower.includes('tendencia') || preguntaLower.includes('evolución') || preguntaLower.includes('años')) {
      visualizaciones.push({
        tipo: 'line',
        titulo: 'Tendencia temporal',
        descripcion: 'Evolución de los datos a lo largo del tiempo'
      });
    }

    if (preguntaLower.includes('sector') || preguntaLower.includes('industria')) {
      visualizaciones.push({
        tipo: 'heatmap',
        titulo: 'Análisis por sector',
        descripcion: 'Distribución o impacto por sectores industriales'
      });
    }

    if (preguntaLower.includes('riesgo') || preguntaLower.includes('automatización')) {
      visualizaciones.push({
        tipo: 'heatmap',
        titulo: 'Mapa de riesgo de automatización',
        descripcion: 'Profesiones ordenadas por nivel de riesgo'
      });
    }

    if (visualizaciones.length === 0) {
      visualizaciones.push({
        tipo: 'summary',
        titulo: 'Resumen de datos clave',
        descripcion: 'Extraer y visualizar los puntos más importantes'
      });
    }

    return visualizaciones;
  }

  /**
   * Obtener historial de conversaciones del usuario
   */
  async getConversations(req, res) {
    try {
      const userId = req.user?.id || 1;
      const { limit = 10, offset = 0 } = req.query;

      const conversaciones = await database.query(
        `SELECT id, titulo, fecha_inicio, fecha_ultimo_mensaje, 
                estado, total_mensajes
         FROM conversaciones_empresas
         WHERE id_user = ? AND estado != 'eliminada'
         ORDER BY fecha_ultimo_mensaje DESC
         LIMIT ? OFFSET ?`,
        [userId, parseInt(limit), parseInt(offset)]
      );

      const [{ count }] = await database.query(
        'SELECT COUNT(*) as count FROM conversaciones_empresas WHERE id_user = ? AND estado != "eliminada"',
        [userId]
      );

      res.json({
        success: true,
        data: conversaciones,
        total: count
      });

    } catch (error) {
      res.status(500).json({
        error: 'Error obteniendo conversaciones',
        message: error.message
      });
    }
  }

  /**
   * Obtener una conversación específica
   */
  async getConversation(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id || 1;

      const conversacion = await database.queryOne(
        `SELECT * FROM conversaciones_empresas
         WHERE id = ? AND id_user = ?`,
        [id, userId]
      );

      if (!conversacion) {
        return res.status(404).json({ error: 'Conversación no encontrada' });
      }

      // Parsear mensajes JSON
      conversacion.mensajes = JSON.parse(conversacion.mensajes || '[]');

      res.json({
        success: true,
        conversacion
      });

    } catch (error) {
      res.status(500).json({
        error: 'Error obteniendo conversación',
        message: error.message
      });
    }
  }

  /**
   * Generar resumen ejecutivo de una conversación
   */
  async generateSummary(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user?.id || 1;

      const conversacion = await database.queryOne(
        `SELECT mensajes FROM conversaciones_empresas
         WHERE id = ? AND id_user = ?`,
        [id, userId]
      );

      if (!conversacion) {
        return res.status(404).json({ error: 'Conversación no encontrada' });
      }

      const mensajes = JSON.parse(conversacion.mensajes || '[]');
      const mensajesTexto = mensajes
        .map(m => `${m.role === 'user' ? 'Usuario' : 'Asistente'}: ${m.content}`)
        .join('\n\n');

      const summaryPrompt = `Resume la siguiente conversación en 3-5 puntos clave, destacando:
1. Las principales preguntas del usuario
2. Los hallazgos más importantes
3. Recomendaciones o conclusiones

CONVERSACIÓN:
${mensajesTexto}`;

      const respuesta = await this.llm.chat([
        { role: 'system', content: 'Eres un experto en síntesis de información.' },
        { role: 'user', content: summaryPrompt }
      ]);

      // Guardar resumen
      await database.update(
        'UPDATE conversaciones_empresas SET resumen_ejecutivo = ? WHERE id = ?',
        [respuesta.content, id]
      );

      res.json({
        success: true,
        resumen: respuesta.content
      });

    } catch (error) {
      res.status(500).json({
        error: 'Error generando resumen',
        message: error.message
      });
    }
  }

  /**
   * Endpoint de búsqueda semántica directa
   */
  async searchDocuments(req, res) {
    try {
      const { query, limit = 5, documento_id } = req.query;

      if (!query) {
        return res.status(400).json({ error: 'Query requerida' });
      }

      const resultados = await vectorStoreService.search(query, {
        limit: parseInt(limit),
        filter: documento_id ? `documento_id = ${documento_id}` : null
      });

      res.json({
        success: true,
        query,
        resultados: resultados.map(r => ({
          id: r.id,
          documento_id: r.documento_id,
          preview: r.chunk_text.substring(0, 200) + '...',
          score: r.score,
          metadata: r.metadata
        }))
      });

    } catch (error) {
      res.status(500).json({
        error: 'Error en búsqueda',
        message: error.message
      });
    }
  }
}

module.exports = new EnterpriseController();
