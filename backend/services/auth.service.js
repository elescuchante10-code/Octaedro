/**
 * Servicio de Autenticación
 * Maneja registro, login, JWT
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const database = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '7d'; // Token válido por 7 días

class AuthService {
  /**
   * Hashea una contraseña
   */
  async hashPassword(password) {
    const saltRounds = 10;
    return await bcrypt.hash(password, saltRounds);
  }

  /**
   * Verifica una contraseña contra un hash
   */
  async verifyPassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  /**
   * Genera un token JWT
   */
  generateToken(user) {
    const payload = {
      id: user.id_user,
      email: user.email,
      tipo: user.tipo_usuario,
      plan: user.plan,
    };

    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });
  }

  /**
   * Verifica un token JWT
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      return null;
    }
  }

  /**
   * Registra un nuevo usuario
   */
  async register(userData) {
    const { email, password, nombre, apellido, tipo_usuario = 'estudiante', ...extras } = userData;

    // Verificar si el email ya existe
    const existing = await database.queryOne(
      'SELECT id_user FROM users WHERE email = ?',
      [email]
    );

    if (existing) {
      throw new Error('El email ya está registrado');
    }

    // Hashear contraseña
    const passwordHash = await this.hashPassword(password);

    // Crear usuario
    const result = await database.insert(
      `INSERT INTO users (email, password_hash, nombre, apellido, tipo_usuario, ${Object.keys(extras).join(', ')})
       VALUES (?, ?, ?, ?, ?, ${Object.keys(extras).map(() => '?').join(', ')})`,
      [email, passwordHash, nombre, apellido, tipo_usuario, ...Object.values(extras)]
    );

    return {
      id: result.insertId,
      email,
      nombre,
      tipo_usuario,
    };
  }

  /**
   * Login de usuario
   */
  async login(email, password) {
    // Buscar usuario
    const user = await database.queryOne(
      'SELECT * FROM users WHERE email = ? AND activo = TRUE',
      [email]
    );

    if (!user) {
      throw new Error('Usuario no encontrado o inactivo');
    }

    // Verificar contraseña
    const validPassword = await this.verifyPassword(password, user.password_hash);
    if (!validPassword) {
      throw new Error('Contraseña incorrecta');
    }

    // Actualizar último acceso
    await database.update(
      'UPDATE users SET fecha_ultimo_acceso = NOW() WHERE id_user = ?',
      [user.id_user]
    );

    // Generar token
    const token = this.generateToken(user);

    return {
      token,
      user: {
        id: user.id_user,
        email: user.email,
        nombre: user.nombre,
        apellido: user.apellido,
        tipo_usuario: user.tipo_usuario,
        plan: user.plan,
      },
    };
  }

  /**
   * Obtiene un usuario por ID
   */
  async getUserById(id) {
    const user = await database.queryOne(
      `SELECT id_user, email, nombre, apellido, tipo_usuario, plan, 
              empresa_nombre, empresa_sector, edad, ciudad, pais,
              fecha_registro, activo
       FROM users WHERE id_user = ?`,
      [id]
    );

    return user;
  }

  /**
   * Cambia la contraseña de un usuario
   */
  async changePassword(userId, currentPassword, newPassword) {
    // Obtener usuario con contraseña
    const user = await database.queryOne(
      'SELECT password_hash FROM users WHERE id_user = ?',
      [userId]
    );

    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    // Verificar contraseña actual
    const valid = await this.verifyPassword(currentPassword, user.password_hash);
    if (!valid) {
      throw new Error('Contraseña actual incorrecta');
    }

    // Hashear nueva contraseña
    const newHash = await this.hashPassword(newPassword);

    // Actualizar
    await database.update(
      'UPDATE users SET password_hash = ? WHERE id_user = ?',
      [newHash, userId]
    );

    return { success: true };
  }

  /**
   * Lista usuarios (solo admin)
   */
  async listUsers(filters = {}, pagination = { limit: 50, offset: 0 }) {
    let whereClause = '';
    const params = [];

    if (filters.tipo_usuario) {
      whereClause += ' AND tipo_usuario = ?';
      params.push(filters.tipo_usuario);
    }

    if (filters.plan) {
      whereClause += ' AND plan = ?';
      params.push(filters.plan);
    }

    if (filters.activo !== undefined) {
      whereClause += ' AND activo = ?';
      params.push(filters.activo);
    }

    const users = await database.query(
      `SELECT id_user, email, nombre, apellido, tipo_usuario, plan, 
              fecha_registro, fecha_ultimo_acceso, activo
       FROM users WHERE 1=1 ${whereClause}
       ORDER BY fecha_registro DESC
       LIMIT ? OFFSET ?`,
      [...params, pagination.limit, pagination.offset]
    );

    const [{ count }] = await database.query(
      `SELECT COUNT(*) as count FROM users WHERE 1=1 ${whereClause}`,
      params
    );

    return { users, total: count };
  }
}

module.exports = new AuthService();
