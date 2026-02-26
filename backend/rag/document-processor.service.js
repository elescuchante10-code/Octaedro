/**
 * Servicio de procesamiento de documentos PDF
 * Extrae texto, divide en chunks y genera embeddings
 */

const pdfParse = require('pdf-parse');
const fs = require('fs').promises;
const path = require('path');
const vectorStoreService = require('./vector-store.service');
const { v4: uuidv4 } = require('uuid');

class DocumentProcessorService {
  constructor() {
    this.chunkSize = 1000;    // Caracteres por chunk
    this.chunkOverlap = 200;  // Overlap entre chunks
  }

  /**
   * Procesa un archivo PDF completo
   * @param {string} filePath - Ruta al archivo PDF
   * @param {Object} metadata - Metadata del documento {documento_id, titulo, tipo}
   * @returns {Promise<Object>} - Resultado del procesamiento
   */
  async processPDF(filePath, metadata) {
    console.log(`📄 Procesando PDF: ${path.basename(filePath)}`);

    try {
      // 1. Leer archivo
      const dataBuffer = await fs.readFile(filePath);
      
      // 2. Extraer texto
      const pdfData = await pdfParse(dataBuffer);
      const fullText = pdfData.text;
      
      console.log(`📝 Texto extraído: ${fullText.length} caracteres, ${pdfData.numpages} páginas`);

      // 3. Dividir en chunks
      const chunks = this.splitTextIntoChunks(fullText, metadata.documento_id);
      console.log(`✂️  Dividido en ${chunks.length} chunks`);

      // 4. Guardar en vector store
      await vectorStoreService.initialize();
      const added = await vectorStoreService.addChunks(chunks);

      return {
        success: true,
        documento_id: metadata.documento_id,
        pages: pdfData.numpages,
        totalChars: fullText.length,
        chunks: added,
        info: pdfData.info,
      };
    } catch (error) {
      console.error('❌ Error procesando PDF:', error);
      throw error;
    }
  }

  /**
   * Divide texto en chunks con overlap
   * @param {string} text - Texto completo
   * @param {number} documentoId - ID del documento
   * @returns {Array} - Array de chunks
   */
  splitTextIntoChunks(text, documentoId) {
    const chunks = [];
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    
    let currentChunk = '';
    let chunkIndex = 0;
    let pageEstimate = 1;
    const charsPerPage = 3000; // Estimación aproximada
    let charCount = 0;

    for (const paragraph of paragraphs) {
      const trimmedParagraph = paragraph.trim();
      
      // Estimar página actual
      charCount += trimmedParagraph.length;
      if (charCount > charsPerPage * pageEstimate) {
        pageEstimate++;
      }

      // Si agregar este párrafo excede el tamaño del chunk, guardar el actual
      if (currentChunk.length + trimmedParagraph.length > this.chunkSize && currentChunk.length > 0) {
        chunks.push({
          id: uuidv4(),
          documento_id: documentoId,
          chunk_text: currentChunk.trim(),
          metadata: {
            chunk_index: chunkIndex,
            page: pageEstimate,
            total_chunks: 0, // Se actualizará al final
          },
        });
        
        // Iniciar nuevo chunk con overlap
        const words = currentChunk.split(' ');
        const overlapWords = words.slice(-Math.floor(this.chunkOverlap / 5)); // ~5 chars per word
        currentChunk = overlapWords.join(' ') + '\n\n' + trimmedParagraph;
        chunkIndex++;
      } else {
        currentChunk += (currentChunk ? '\n\n' : '') + trimmedParagraph;
      }
    }

    // Agregar último chunk si queda contenido
    if (currentChunk.trim().length > 0) {
      chunks.push({
        id: uuidv4(),
        documento_id: documentoId,
        chunk_text: currentChunk.trim(),
        metadata: {
          chunk_index: chunkIndex,
          page: pageEstimate,
          total_chunks: 0,
        },
      });
    }

    // Actualizar total_chunks en cada chunk
    chunks.forEach(chunk => {
      chunk.metadata.total_chunks = chunks.length;
    });

    return chunks;
  }

  /**
   * Procesa texto plano (para archivos .txt, .md)
   * @param {string} filePath - Ruta al archivo
   * @param {Object} metadata - Metadata
   */
  async processTextFile(filePath, metadata) {
    console.log(`📝 Procesando archivo de texto: ${path.basename(filePath)}`);

    const text = await fs.readFile(filePath, 'utf-8');
    const chunks = this.splitTextIntoChunks(text, metadata.documento_id);
    
    await vectorStoreService.initialize();
    await vectorStoreService.addChunks(chunks);

    return {
      success: true,
      documento_id: metadata.documento_id,
      totalChars: text.length,
      chunks: chunks.length,
    };
  }

  /**
   * Elimina un documento del sistema
   * @param {number} documentoId - ID del documento
   */
  async deleteDocument(documentoId) {
    await vectorStoreService.initialize();
    await vectorStoreService.deleteByDocumentId(documentoId);
    
    return {
      success: true,
      documento_id: documentoId,
      message: 'Documento eliminado del sistema RAG',
    };
  }

  /**
   * Actualiza configuración de chunking
   * @param {Object} config - {chunkSize, chunkOverlap}
   */
  setConfig(config) {
    if (config.chunkSize) this.chunkSize = config.chunkSize;
    if (config.chunkOverlap) this.chunkOverlap = config.chunkOverlap;
  }

  /**
   * Obtiene información de un archivo PDF sin procesarlo completamente
   * @param {string} filePath - Ruta al archivo
   */
  async getPDFInfo(filePath) {
    const dataBuffer = await fs.readFile(filePath);
    const pdfData = await pdfParse(dataBuffer);
    
    return {
      pages: pdfData.numpages,
      textLength: pdfData.text.length,
      info: pdfData.info,
      encrypted: pdfData.encrypted,
    };
  }
}

// Singleton
const documentProcessorService = new DocumentProcessorService();

module.exports = documentProcessorService;
