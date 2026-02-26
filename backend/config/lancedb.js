/**
 * Configuración de LanceDB - Base de datos vectorial
 * LanceDB funciona como un archivo local (similar a SQLite pero para vectores)
 */

const lancedb = require('@lancedb/lancedb');
const path = require('path');

const DB_PATH = process.env.LANCEDB_PATH || path.join(__dirname, '../lancedb');

class LanceDBConfig {
  constructor() {
    this.db = null;
  }

  /**
   * Inicializa la conexión a LanceDB
   */
  async connect() {
    try {
      // Abrir o crear la base de datos
      this.db = await lancedb.connect(DB_PATH);
      console.log(`✅ LanceDB conectado en: ${DB_PATH}`);
      return this.db;
    } catch (error) {
      console.error('❌ Error conectando a LanceDB:', error);
      throw error;
    }
  }

  /**
   * Obtiene la conexión actual o crea una nueva
   */
  async getDB() {
    if (!this.db) {
      await this.connect();
    }
    return this.db;
  }

  /**
   * Crea o abre una tabla (colección)
   * @param {string} tableName - Nombre de la tabla
   * @param {Array} data - Datos iniciales (opcional)
   * @param {Object} schema - Esquema de la tabla
   */
  async openTable(tableName, data = null, schema = null) {
    const db = await this.getDB();
    
    try {
      // Intentar abrir tabla existente
      const table = await db.openTable(tableName);
      console.log(`📂 Tabla '${tableName}' abierta`);
      return table;
    } catch (error) {
      // Si no existe, crearla
      if (data && schema) {
        const table = await db.createTable(tableName, data, {
          schema,
          mode: 'create'
        });
        console.log(`✨ Tabla '${tableName}' creada`);
        return table;
      }
      throw new Error(`Tabla '${tableName}' no existe y no se proporcionaron datos para crearla`);
    }
  }

  /**
   * Lista todas las tablas en la base de datos
   */
  async listTables() {
    const db = await this.getDB();
    return await db.tableNames();
  }
}

// Singleton instance
const lanceDBConfig = new LanceDBConfig();

module.exports = lanceDBConfig;
