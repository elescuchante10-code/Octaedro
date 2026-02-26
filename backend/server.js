/**
 * Octaedro 2.0 Backend
 * Servidor Express con infraestructura RAG + Multi-provider LLM
 */

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Cargar variables de entorno
dotenv.config();

// Importar servicios
const database = require('./config/database');
const vectorStoreService = require('./rag/vector-store.service');
const embeddingService = require('./rag/embedding.service');
const LLMFactory = require('./services/llm/llm-factory');
const logger = require('./services/logger.service');
const { rateLimit } = require('./middleware/rate-limit.middleware');

// Crear app Express
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging de requests
app.use((req, res, next) => {
  const startTime = Date.now();
  res.on('finish', () => {
    logger.logRequest(req, res, startTime);
  });
  next();
});

// Rate limiting general
app.use(rateLimit('default'));

// Servir archivos estáticos (uploads)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ============================================
// HEALTH CHECKS
// ============================================

// Health check general
app.get('/api/health', async (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Health check de servicios
app.get('/api/health/services', async (req, res) => {
  const checks = {
    timestamp: new Date().toISOString(),
    services: {}
  };

  // Check Ollama
  try {
    const ollamaHealth = await embeddingService.healthCheck();
    checks.services.ollama = ollamaHealth;
  } catch (error) {
    checks.services.ollama = { ok: false, error: error.message };
  }

  // Check LanceDB
  try {
    await vectorStoreService.initialize();
    const stats = await vectorStoreService.getStats();
    checks.services.lancedb = { 
      ok: true, 
      stats,
      path: process.env.LANCEDB_PATH || './lancedb'
    };
  } catch (error) {
    checks.services.lancedb = { ok: false, error: error.message };
  }

  // Check LLM Provider
  try {
    const llm = LLMFactory.create();
    checks.services.llm = {
      ok: true,
      provider: llm.getModelInfo(),
    };
  } catch (error) {
    checks.services.llm = { ok: false, error: error.message };
  }

  // Determinar status general
  const allOk = Object.values(checks.services).every(s => s.ok);
  checks.status = allOk ? 'healthy' : 'degraded';

  res.status(allOk ? 200 : 503).json(checks);
});

// ============================================
// ENDPOINTS DE CONFIGURACIÓN
// ============================================

// Obtener configuración actual
app.get('/api/config', (req, res) => {
  res.json({
    llm: {
      provider: process.env.LLM_PROVIDER || 'groq',
      available: LLMFactory.getAvailableProviders(),
    },
    embeddings: embeddingService.getInfo(),
    vectorStore: {
      type: 'lancedb',
      path: process.env.LANCEDB_PATH || './lancedb'
    },
    upload: {
      maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 52428800,
      maxFileSizeMB: Math.round((parseInt(process.env.MAX_FILE_SIZE) || 52428800) / 1024 / 1024)
    }
  });
});

// ============================================
// ENDPOINTS DE TEST (Desarrollo)
// ============================================

// Test de embedding
app.post('/api/test/embedding', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Texto requerido' });
    }

    const embedding = await embeddingService.generateEmbedding(text);
    
    res.json({
      text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
      dimensions: embedding.length,
      sample: embedding.slice(0, 5), // Primeros 5 valores
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Error generando embedding', 
      message: error.message 
    });
  }
});

// Test de LLM
app.post('/api/test/llm', async (req, res) => {
  try {
    const { message, provider } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Mensaje requerido' });
    }

    const llm = LLMFactory.create(provider ? { provider } : undefined);
    
    const response = await llm.chat([
      { role: 'system', content: 'Eres un asistente útil y conciso.' },
      { role: 'user', content: message }
    ]);

    res.json({
      provider: llm.getModelInfo().provider,
      model: llm.getModelInfo().model,
      response: response.content,
      usage: response.usage,
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Error en LLM', 
      message: error.message 
    });
  }
});

// ============================================
// RUTAS
// ============================================

const { authenticate, requireAdmin } = require('./middleware/auth.middleware');

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/admin', authenticate, requireAdmin, require('./routes/admin.routes'));
app.use('/api/enterprise', authenticate, require('./routes/enterprise.routes'));
app.use('/api/student', authenticate, require('./routes/student.routes'));

// ============================================
// ERROR HANDLER
// ============================================

app.use((err, req, res, next) => {
  logger.logError(err, req);
  
  // Errores de validación
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Datos inválidos',
      message: err.message
    });
  }
  
  // Errores de JWT
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      error: 'No autorizado',
      message: 'Token inválido o expirado'
    });
  }
  
  res.status(err.status || 500).json({
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Error interno'
  });
});

// ============================================
// INICIAR SERVIDOR
// ============================================

async function startServer() {
  try {
    // Conectar a MySQL
    await database.connect();
    
    // Inicializar vector store
    await vectorStoreService.initialize();
    
    console.log('✅ Servicios inicializados correctamente\n');
  } catch (error) {
    console.error('❌ Error inicializando servicios:', error.message);
    console.log('⚠️  El servidor continuará pero algunas funcionalidades pueden no estar disponibles\n');
  }

  app.listen(PORT, () => {
    console.log('\n🚀 ===========================================');
    console.log('   OCTAEDRO 2.0 BACKEND');
    console.log('   ===========================================');
    console.log(`   🌐 Server: http://localhost:${PORT}`);
    console.log(`   📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`   🤖 LLM Provider: ${process.env.LLM_PROVIDER || 'groq'}`);
    console.log(`   🔤 Embeddings: ${process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text'}`);
    console.log('   ===========================================\n');
    
    console.log('📋 Endpoints disponibles:');
    console.log('\n   [Health & Config]');
    console.log(`   • GET  http://localhost:${PORT}/api/health`);
    console.log(`   • GET  http://localhost:${PORT}/api/health/services`);
    console.log(`   • GET  http://localhost:${PORT}/api/config`);
    console.log('\n   [Tests]');
    console.log(`   • POST http://localhost:${PORT}/api/test/embedding`);
    console.log(`   • POST http://localhost:${PORT}/api/test/llm`);
    console.log('\n   [Admin - Gestión de Documentos]');
    console.log(`   • POST http://localhost:${PORT}/api/admin/documents`);
    console.log(`   • GET  http://localhost:${PORT}/api/admin/documents`);
    console.log(`   • GET  http://localhost:${PORT}/api/admin/stats`);
    console.log(`   • DEL  http://localhost:${PORT}/api/admin/documents/:id`);
    console.log('\n   [Enterprise - Chat RAG]');
    console.log(`   • POST http://localhost:${PORT}/api/enterprise/chat`);
    console.log(`   • GET  http://localhost:${PORT}/api/enterprise/conversations`);
    console.log(`   • GET  http://localhost:${PORT}/api/enterprise/search`);
    console.log('\n⚠️  Asegúrate de que Ollama esté corriendo:');
    console.log('   $ ollama serve');
    console.log('   $ ollama pull nomic-embed-text\n');
  });
}

startServer();

module.exports = app;
