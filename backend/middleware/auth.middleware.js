/**
 * Middleware de Autenticación JWT
 * Protege rutas que requieren estar logueado
 */

const authService = require('../services/auth.service');
const database = require('../config/database');

/**
 * Verifica el token JWT y agrega el usuario al request
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'No autorizado',
        message: 'Token no proporcionado'
      });
    }

    const token = authHeader.substring(7);
    const decoded = authService.verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        error: 'No autorizado',
        message: 'Token inválido o expirado'
      });
    }

    // Verificar que el usuario existe y está activo
    const user = await database.queryOne(
      'SELECT id_user, email, tipo_usuario, plan, activo FROM users WHERE id_user = ?',
      [decoded.id]
    );

    if (!user || !user.activo) {
      return res.status(401).json({
        error: 'No autorizado',
        message: 'Usuario no encontrado o inactivo'
      });
    }

    // Agregar usuario al request
    req.user = {
      id: user.id_user,
      email: user.email,
      tipo: user.tipo_usuario,
      plan: user.plan
    };

    next();
  } catch (error) {
    res.status(401).json({
      error: 'No autorizado',
      message: error.message
    });
  }
};

/**
 * Verifica que el usuario sea admin
 */
const requireAdmin = (req, res, next) => {
  if (req.user?.tipo !== 'admin') {
    return res.status(403).json({
      error: 'Prohibido',
      message: 'Se requieren permisos de administrador'
    });
  }
  next();
};

/**
 * Verifica que el usuario sea empresa o admin
 */
const requireEnterprise = (req, res, next) => {
  if (!['empresa', 'admin', 'institucional'].includes(req.user?.tipo)) {
    return res.status(403).json({
      error: 'Prohibido',
      message: 'Se requieren permisos de empresa'
    });
  }
  next();
};

module.exports = {
  authenticate,
  requireAdmin,
  requireEnterprise
};
