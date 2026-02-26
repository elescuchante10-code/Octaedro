/**
 * Rutas para Panel de Administrador
 * Base URL: /api/admin
 */

const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { upload, handleUploadError } = require('../middleware/upload.middleware');

// ============================================
// DOCUMENTOS
// ============================================

// Subir documento (con archivo)
router.post(
  '/documents',
  upload.single('archivo'),
  handleUploadError,
  adminController.uploadDocument.bind(adminController)
);

// Listar documentos
router.get('/documents', adminController.listDocuments.bind(adminController));

// Estadísticas
router.get('/stats', adminController.getStats.bind(adminController));

// Obtener documento específico
router.get('/documents/:id', adminController.getDocument.bind(adminController));

// Eliminar documento
router.delete('/documents/:id', adminController.deleteDocument.bind(adminController));

// Reprocesar documento
router.post('/documents/:id/reprocess', adminController.reprocessDocument.bind(adminController));

// ============================================
// USUARIOS (Placeholder - se implementará después)
// ============================================

router.get('/users', (req, res) => {
  res.json({ message: 'Listado de usuarios - Próximamente' });
});

module.exports = router;
