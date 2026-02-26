/**
 * Rutas para Dashboard de Empresas
 * Base URL: /api/enterprise
 */

const express = require('express');
const router = express.Router();
const enterpriseController = require('../controllers/enterprise.controller');

// ============================================
// CHAT RAG
// ============================================

// Enviar mensaje al chat
router.post('/chat', enterpriseController.chat.bind(enterpriseController));

// ============================================
// CONVERSACIONES
// ============================================

// Listar conversaciones del usuario
router.get('/conversations', enterpriseController.getConversations.bind(enterpriseController));

// Obtener conversación específica
router.get('/conversations/:id', enterpriseController.getConversation.bind(enterpriseController));

// Generar resumen ejecutivo
router.post('/conversations/:id/summary', enterpriseController.generateSummary.bind(enterpriseController));

// ============================================
// BÚSQUEDA Y DOCUMENTOS
// ============================================

// Búsqueda semántica directa (debugging)
router.get('/search', enterpriseController.searchDocuments.bind(enterpriseController));

module.exports = router;
