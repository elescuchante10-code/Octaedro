/**
 * Configuración de Base de Datos MySQL
 * Compatible con Railway y desarrollo local
 */

const mysql = require('mysql2/promise');

class Database {
  constructor() {
    this.pool = null;
  }

  /**
   * Inicializa el pool de conexiones
   * Soporta Railway MySQL y local
   */
  async connect() {
    try {
      // Configuración para Railway o local
      const config = this.getConfig();
      
      this.pool = mysql.createPool({
        ...config,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        enableKeepAlive: true,
        keepAliveInitialDelay: 0,
      });

      // Verificar conexión
      const connection = await this.pool.getConnection();
      console.log('✅ MySQL conectado correctamente');
      console.log('📊 Host:', config.host);
      connection.release();

      return this.pool;
    } catch (error) {
      console.error('❌ Error conectando a MySQL:', error.message);
      // No lanzamos error para permitir que el servidor inicie
      // Las rutas que necesiten BD fallarán individualmente
      return null;
    }
  }

  /**
   * Obtiene configuración según entorno
   */
  getConfig() {
    // Railway proporciona DATABASE_URL
    if (process.env.DATABASE_URL) {
      // Parsear DATABASE_URL de Railway
      // Format: mysql://user:password@host:port/database
      const url = new URL(process.env.DATABASE_URL);
      return {
        host: url.hostname,
        user: url.username,
        password: url.password,
        database: url.pathname.slice(1), // Eliminar / inicial
        port: parseInt(url.port) || 3306,
      };
    }

    // MySQL de Railway con variables separadas
    if (process.env.MYSQLHOST) {
      return {
        host: process.env.MYSQLHOST,
        user: process.env.MYSQLUSER,
        password: process.env.MYSQLPASSWORD,
        database: process.env.MYSQLDATABASE,
        port: parseInt(process.env.MYSQLPORT) || 3306,
      };
    }

    // Configuración local (desarrollo)
    return {
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'octaedro_db',
      port: parseInt(process.env.DB_PORT) || 3306,
    };
  }

  /**
   * Obtiene el pool de conexiones
   */
  getPool() {
    if (!this.pool) {
      throw new Error('Database no inicializada. Llama a connect() primero.');
    }
    return this.pool;
  }

  /**
   * Ejecuta una query
   */
  async query(sql, params = []) {
    const pool = this.getPool();
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  /**
   * Ejecuta una query y retorna el primer resultado
   */
  async queryOne(sql, params = []) {
    const rows = await this.query(sql, params);
    return rows[0] || null;
  }

  /**
   * Inserta datos
   */
  async insert(sql, params = []) {
    const pool = this.getPool();
    const [result] = await pool.execute(sql, params);
    return {
      insertId: result.insertId,
      affectedRows: result.affectedRows,
    };
  }

  /**
   * Actualiza datos
   */
  async update(sql, params = []) {
    const pool = this.getPool();
    const [result] = await pool.execute(sql, params);
    return {
      affectedRows: result.affectedRows,
      changedRows: result.changedRows,
    };
  }

  /**
   * Elimina datos
   */
  async delete(sql, params = []) {
    return this.update(sql, params);
  }

  /**
   * Inicia transacción
   */
  async beginTransaction() {
    const connection = await this.pool.getConnection();
    await connection.beginTransaction();
    return connection;
  }

  /**
   * Confirma transacción
   */
  async commit(connection) {
    await connection.commit();
    connection.release();
  }

  /**
   * Revierte transacción
   */
  async rollback(connection) {
    await connection.rollback();
    connection.release();
  }

  /**
   * Verifica estado
   */
  async healthCheck() {
    try {
      if (!this.pool) {
        return { ok: false, error: 'Pool no inicializado' };
      }
      const result = await this.query('SELECT 1 as health');
      return { ok: true, connected: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }
}

// Singleton
const database = new Database();

module.exports = database;
