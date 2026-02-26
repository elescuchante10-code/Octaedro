/**
 * Controller para Panel de Administrador
 * Gestión de documentos y usuarios con MySQL
 */

const documentProcessorService = require('../rag/document-processor.service');
const vectorStoreService = require('../rag/vector-store.service');
const database = require('../config/database');
const path = require('path');
const fs = require('fs').promises;

class AdminController {
  /**
   * Subir y procesar un documento
   */
  async uploadDocument(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No se proporcionó ningún archivo' });
      }

      const { titulo, tipo, sector, anio, descripcion, autor, fuente } = req.body;
      
      if (!titulo || !tipo) {
        await fs.unlink(req.file.path);
        return res.status(400).json({ error: 'Título y tipo son requeridos' });
      }

      // Obtener admin ID del token (o usar 1 para desarrollo)
      const adminId = req.user?.id || 1;

      // Insertar en base de datos
      const result = await database.insert(
        `INSERT INTO documentos (titulo, descripcion, tipo, sector, anio, autor, fuente,
                                archivo_url, archivo_original, archivo_size, archivo_mime,
                                subido_por, estado_procesamiento, paginas)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'procesando', ?)`,
        [
          titulo,
          descripcion || null,
          tipo,
          sector || null,
          anio || new Date().getFullYear(),
          autor || null,
          fuente || null,
          `/uploads/${path.basename(req.file.path)}`,
          req.file.originalname,
          req.file.size,
          req.file.mimetype,
          adminId,
          0 // páginas, se actualizará después
        ]
      );

      const documentoId = result.insertId;

      // Procesar documento en background
      this.processDocumentAsync(documentoId, req.file.path, {
        documento_id: documentoId,
        titulo,
        tipo,
      });

      res.status(201).json({
        success: true,
        message: 'Documento subido y en proceso de indexación',
        documento: {
          id: documentoId,
          titulo,
          tipo,
          estado: 'procesando',
        }
      });

    } catch (error) {
      console.error('Error subiendo documento:', error);
      
      if (req.file) {
        try { await fs.unlink(req.file.path); } catch (e) {}
      }
      
      res.status(500).json({
        error: 'Error interno al procesar documento',
        message: error.message
      });
    }
  }

  /**
   * Procesa documento de forma asíncrona
   */
  async processDocumentAsync(documentoId, filePath, metadata) {
    try {
      console.log(`🔄 Procesando documento ${documentoId}...`);
      
      const ext = path.extname(filePath).toLowerCase();
      let result;

      if (ext === '.pdf') {
        result = await documentProcessorService.processPDF(filePath, metadata);
      } else if (ext === '.txt' || ext === '.md') {
        result = await documentProcessorService.processTextFile(filePath, metadata);
      } else {
        throw new Error(`Formato no soportado: ${ext}`);
      }

      // Actualizar estado en base de datos
      await database.update(
        `UPDATE documentos 
         SET estado_procesamiento = 'completado', 
             chunk_count = ?,
             paginas = ?,
             metadata = ?
         WHERE id = ?`,
        [
          result.chunks,
          result.pages || 0,
          JSON.stringify({
            texto_extraido: result.textLength || result.totalChars,
            info_pdf: result.info || null
          }),
          documentoId
        ]
      );

      console.log(`✅ Documento ${documentoId} procesado: ${result.chunks} chunks`);

    } catch (error) {
      console.error(`❌ Error procesando documento ${documentoId}:`, error);
      
      await database.update(
        `UPDATE documentos 
         SET estado_procesamiento = 'error',
             error_mensaje = ?
         WHERE id = ?`,
        [error.message.substring(0, 500), documentoId]
      );
    }
  }

  /**
   * Listar todos los documentos
   */
  async listDocuments(req, res) {
    try {
      const { estado, tipo, sector, limit = 50, offset = 0 } = req.query;
      
      let whereClause = '';
      const params = [];
      
      if (estado) {
        whereClause += ' AND d.estado_procesamiento = ?';
        params.push(estado);
      }
      if (tipo) {
        whereClause += ' AND d.tipo = ?';
        params.push(tipo);
      }
      if (sector) {
        whereClause += ' AND d.sector = ?';
        params.push(sector);
      }

      const docs = await database.query(
        `SELECT d.*, u.nombre as subido_por_nombre, u.email as subido_por_email
         FROM documentos d
         JOIN users u ON d.subido_por = u.id_user
         WHERE 1=1 ${whereClause}
         ORDER BY d.fecha_subida DESC
         LIMIT ? OFFSET ?`,
        [...params, parseInt(limit), parseInt(offset)]
      );

      const [{ count }] = await database.query(
        `SELECT COUNT(*) as count FROM documentos d WHERE 1=1 ${whereClause}`,
        params
      );

      // Parsear metadata JSON
      const docsParsed = docs.map(d => ({
        ...d,
        metadata: d.metadata ? JSON.parse(d.metadata) : null
      }));

      res.json({
        success: true,
        data: docsParsed,
        pagination: {
          total: count,
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: count > parseInt(offset) + parseInt(limit)
        }
      });

    } catch (error) {
      res.status(500).json({
        error: 'Error listando documentos',
        message: error.message
      });
    }
  }

  /**
   * Obtener un documento específico
   */
  async getDocument(req, res) {
    try {
      const { id } = req.params;
      
      const documento = await database.queryOne(
        `SELECT d.*, u.nombre as subido_por_nombre, u.email as subido_por_email
         FROM documentos d
         JOIN users u ON d.subido_por = u.id_user
         WHERE d.id = ?`,
        [id]
      );
      
      if (!documento) {
        return res.status(404).json({ error: 'Documento no encontrado' });
      }

      // Parsear metadata
      if (documento.metadata) {
        documento.metadata = JSON.parse(documento.metadata);
      }
      
      res.json({
        success: true,
        documento
      });

    } catch (error) {
      res.status(500).json({
        error: 'Error obteniendo documento',
        message: error.message
      });
    }
  }

  /**
   * Eliminar un documento
   */
  async deleteDocument(req, res) {
    try {
      const { id } = req.params;
      
      // Obtener documento
      const documento = await database.queryOne(
        'SELECT archivo_url FROM documentos WHERE id = ?',
        [id]
      );
      
      if (!documento) {
        return res.status(404).json({ error: 'Documento no encontrado' });
      }
      
      // Eliminar archivo físico
      try {
        const filePath = path.join(__dirname, '..', documento.archivo_url);
        await fs.unlink(filePath);
      } catch (e) {
        console.warn('No se pudo eliminar archivo físico:', e.message);
      }
      
      // Eliminar de vector store
      try {
        await vectorStoreService.deleteByDocumentId(parseInt(id));
      } catch (e) {
        console.warn('No se pudieron eliminar embeddings:', e.message);
      }
      
      // Eliminar de base de datos
      await database.delete('DELETE FROM documentos WHERE id = ?', [id]);
      
      res.json({
        success: true,
        message: 'Documento eliminado correctamente'
      });

    } catch (error) {
      res.status(500).json({
        error: 'Error eliminando documento',
        message: error.message
      });
    }
  }

  /**
   * Reprocesar un documento
   */
  async reprocessDocument(req, res) {
    try {
      const { id } = req.params;
      
      const documento = await database.queryOne(
        'SELECT * FROM documentos WHERE id = ?',
        [id]
      );
      
      if (!documento) {
        return res.status(404).json({ error: 'Documento no encontrado' });
      }
      
      // Actualizar estado
      await database.update(
        'UPDATE documentos SET estado_procesamiento = ?, error_mensaje = NULL WHERE id = ?',
        ['procesando', id]
      );
      
      // Reprocesar
      const filePath = path.join(__dirname, '..', documento.archivo_url);
      this.processDocumentAsync(parseInt(id), filePath, {
        documento_id: parseInt(id),
        titulo: documento.titulo,
        tipo: documento.tipo,
      });
      
      res.json({
        success: true,
        message: 'Documento en reprocesamiento'
      });

    } catch (error) {
      res.status(500).json({
        error: 'Error reprocesando documento',
        message: error.message
      });
    }
  }

  /**
   * Estadísticas del sistema
   */
  async getStats(req, res) {
    try {
      // Estadísticas de documentos
      const docStats = await database.queryOne(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN estado_procesamiento = 'completado' THEN 1 ELSE 0 END) as completados,
          SUM(CASE WHEN estado_procesamiento = 'procesando' THEN 1 ELSE 0 END) as procesando,
          SUM(CASE WHEN estado_procesamiento = 'error' THEN 1 ELSE 0 END) as errores,
          SUM(CASE WHEN estado_procesamiento = 'pendiente' THEN 1 ELSE 0 END) as pendientes
        FROM documentos
      `);

      // Documentos por tipo
      const docsPorTipo = await database.query(`
        SELECT tipo, COUNT(*) as count 
        FROM documentos 
        GROUP BY tipo
      `);

      // Usuarios por tipo
      const usersPorTipo = await database.query(`
        SELECT tipo_usuario, COUNT(*) as count 
        FROM users 
        GROUP BY tipo_usuario
      `);

      // Estadísticas de vector store
      let vectorStats;
      try {
        vectorStats = await vectorStoreService.getStats();
      } catch (e) {
        vectorStats = { error: e.message };
      }
      
      res.json({
        success: true,
        stats: {
          documentos: {
            ...docStats,
            por_tipo: docsPorTipo
          },
          usuarios: {
            por_tipo: usersPorTipo
          },
          vector_store: vectorStats
        }
      });

    } catch (error) {
      res.status(500).json({
        error: 'Error obteniendo estadísticas',
        message: error.message
      });
    }
  }
}

module.exports = new AdminController();
