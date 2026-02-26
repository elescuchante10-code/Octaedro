/**
 * Servicio de Vector Store usando LanceDB
 * Maneja el almacenamiento y búsqueda de chunks con embeddings
 */

const lancedb = require('@lancedb/lancedb');
const embeddingService = require('./embedding.service');
const path = require('path');

const DB_PATH = process.env.LANCEDB_PATH || path.join(__dirname, '../lancedb');
const TABLE_NAME = 'document_chunks';

class VectorStoreService {
  constructor() {
    this.db = null;
    this.table = null;
  }

  /**
   * Inicializa la conexión a la base de datos vectorial
   */
  async initialize() {
    try {
      this.db = await lancedb.connect(DB_PATH);
      
      // Intentar abrir tabla existente
      try {
        this.table = await this.db.openTable(TABLE_NAME);
        console.log(`📂 Tabla '${TABLE_NAME}' abierta`);
      } catch (error) {
        // Crear tabla si no existe
        console.log(`✨ Creando tabla '${TABLE_NAME}'...`);
        
        // Datos de ejemplo para inicializar el esquema
        const sampleData = [{
          id: 'sample-1',
          documento_id: 0,
          chunk_text: 'Sample text',
          vector: new Array(768).fill(0),  // nomic-embed-text = 768 dims
          metadata: JSON.stringify({ pagina: 1, posicion: 0 }),
        }];

        this.table = await this.db.createTable(TABLE_NAME, sampleData);
        console.log(`✅ Tabla '${TABLE_NAME}' creada`);
      }
    } catch (error) {
      console.error('❌ Error inicializando Vector Store:', error);
      throw error;
    }
  }

  /**
   * Agrega chunks con embeddings a la base de datos
   * @param {Array} chunks - Array de {id, documento_id, chunk_text, metadata}
   */
  async addChunks(chunks) {
    if (!this.table) {
      await this.initialize();
    }

    console.log(`🔤 Generando embeddings para ${chunks.length} chunks...`);

    // Generar embeddings para todos los chunks
    const embeddings = await embeddingService.generateEmbeddingsBatch(
      chunks.map(c => c.chunk_text)
    );

    // Preparar datos para LanceDB
    const data = chunks.map((chunk, index) => ({
      id: chunk.id,
      documento_id: chunk.documento_id,
      chunk_text: chunk.chunk_text,
      vector: embeddings[index],
      metadata: JSON.stringify(chunk.metadata || {}),
    }));

    // Insertar en la tabla
    await this.table.add(data);
    console.log(`✅ ${chunks.length} chunks agregados a la base de datos`);

    return data.length;
  }

  /**
   * Busca chunks similares a una consulta
   * @param {string} query - Texto de búsqueda
   * @param {Object} options - Opciones de búsqueda
   * @returns {Promise<Array>} - Chunks más similares
   */
  async search(query, options = {}) {
    if (!this.table) {
      await this.initialize();
    }

    const limit = options.limit || 5;
    const filter = options.filter || null;

    console.log(`🔍 Buscando: "${query.substring(0, 50)}..."`);

    // Generar embedding de la consulta
    const queryEmbedding = await embeddingService.generateEmbedding(query);

    // Realizar búsqueda vectorial
    let searchQuery = this.table.search(queryEmbedding);
    
    // Aplicar filtros si existen
    if (filter) {
      searchQuery = searchQuery.where(filter);
    }

    // Ejecutar búsqueda
    const results = await searchQuery.limit(limit).toArray();

    // Parsear metadata y formatear resultados
    return results.map(result => ({
      id: result.id,
      documento_id: result.documento_id,
      chunk_text: result.chunk_text,
      metadata: JSON.parse(result.metadata || '{}'),
      score: result._distance || 0,  // Distancia del vector (menor = más similar)
    }));
  }

  /**
   * Busca chunks de un documento específico
   * @param {number} documentoId - ID del documento
   * @param {string} query - Texto de búsqueda
   * @param {number} limit - Cantidad de resultados
   */
  async searchInDocument(documentoId, query, limit = 5) {
    return this.search(query, {
      limit,
      filter: `documento_id = ${documentoId}`,
    });
  }

  /**
   * Elimina todos los chunks de un documento
   * @param {number} documentoId - ID del documento
   */
  async deleteByDocumentId(documentoId) {
    if (!this.table) {
      await this.initialize();
    }

    // LanceDB usa versionado, no soporta delete directo
    // Creamos una nueva tabla sin los registros eliminados
    const allData = await this.table.toArrow();
    const filtered = allData.filter(row => row.documento_id !== documentoId);
    
    await this.db.createTable(`${TABLE_NAME}_temp`, filtered, { mode: 'overwrite' });
    await this.db.dropTable(TABLE_NAME);
    await this.db.createTable(TABLE_NAME, filtered, { mode: 'overwrite' });
    await this.db.dropTable(`${TABLE_NAME}_temp`);
    
    this.table = await this.db.openTable(TABLE_NAME);
    
    console.log(`🗑️ Chunks del documento ${documentoId} eliminados`);
  }

  /**
   * Obtiene estadísticas de la colección
   */
  async getStats() {
    if (!this.table) {
      await this.initialize();
    }

    const count = await this.table.countRows();
    
    return {
      table: TABLE_NAME,
      totalChunks: count,
      embeddingDimensions: 768,
      embeddingModel: 'nomic-embed-text',
    };
  }

  /**
   * Limpia toda la base de datos (⚠️ Cuidado)
   */
  async clearAll() {
    if (!this.db) {
      await this.initialize();
    }

    await this.db.dropTable(TABLE_NAME);
    this.table = null;
    await this.initialize();
    
    console.log('🧹 Base de datos vectorial limpiada');
  }
}

// Singleton
const vectorStoreService = new VectorStoreService();

module.exports = vectorStoreService;
