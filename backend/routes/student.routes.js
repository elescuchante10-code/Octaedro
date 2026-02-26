/**
 * Rutas para Dashboard de Estudiantes
 * Base URL: /api/student
 */

const express = require('express');
const router = express.Router();
const studentController = require('../controllers/student.controller');

// ============================================
// DIAGNÓSTICO VOCACIONAL (CHAT)
// ============================================

// Enviar mensaje al chat de diagnóstico
router.post('/diagnostico/chat', studentController.diagnosticoChat.bind(studentController));

// ============================================
// CARRERAS
// ============================================

// Listar carreras con filtros
router.get('/carreras', studentController.listarCarreras.bind(studentController));

// Obtener detalle de una carrera
router.get('/carreras/:id', studentController.getCarrera.bind(studentController));

// Filtros disponibles
router.get('/filtros', studentController.getFiltros.bind(studentController));

module.exports = router;
