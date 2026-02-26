/**
 * Rutas de Autenticación
 * Base URL: /api/auth
 */

const express = require('express');
const router = express.Router();
const authService = require('../services/auth.service');
const { body, validationResult } = require('express-validator');

// Middleware de validación
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: 'Datos inválidos', 
      details: errors.array() 
    });
  }
  next();
};

// ============================================
// REGISTRO
// ============================================

router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('nombre').trim().notEmpty(),
    body('tipo_usuario').optional().isIn(['estudiante', 'empresa', 'colegio', 'padre']),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const user = await authService.register(req.body);
      res.status(201).json({
        success: true,
        message: 'Usuario registrado correctamente',
        user
      });
    } catch (error) {
      res.status(400).json({
        error: 'Error en registro',
        message: error.message
      });
    }
  }
);

// ============================================
// LOGIN
// ============================================

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      res.json({
        success: true,
        ...result
      });
    } catch (error) {
      res.status(401).json({
        error: 'Error de autenticación',
        message: error.message
      });
    }
  }
);

// ============================================
// PERFIL
// ============================================

router.get('/profile', async (req, res) => {
  try {
    // TODO: Obtener user ID del JWT token
    const userId = req.user?.id || 1;
    const user = await authService.getUserById(userId);
    
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    
    res.json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      error: 'Error obteniendo perfil',
      message: error.message
    });
  }
});

// ============================================
// CAMBIAR CONTRASEÑA
// ============================================

router.post(
  '/change-password',
  [
    body('currentPassword').notEmpty(),
    body('newPassword').isLength({ min: 6 }),
    handleValidationErrors
  ],
  async (req, res) => {
    try {
      const userId = req.user?.id || 1;
      const { currentPassword, newPassword } = req.body;
      
      await authService.changePassword(userId, currentPassword, newPassword);
      
      res.json({
        success: true,
        message: 'Contraseña actualizada correctamente'
      });
    } catch (error) {
      res.status(400).json({
        error: 'Error cambiando contraseña',
        message: error.message
      });
    }
  }
);

module.exports = router;
