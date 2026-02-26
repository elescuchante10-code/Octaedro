/**
 * Rate Limiting Middleware
 * Protege la API contra abuso
 */

// Almacenamiento en memoria para rate limiting (en producción usar Redis)
const requests = new Map();

// Configuración por endpoint
const RATE_LIMITS = {
  default: { windowMs: 15 * 60 * 1000, max: 100 }, // 100 requests per 15 min
  auth: { windowMs: 15 * 60 * 1000, max: 5 },      // 5 login attempts per 15 min
  chat: { windowMs: 60 * 1000, max: 10 },          // 10 chat messages per minute
  upload: { windowMs: 60 * 60 * 1000, max: 10 },   // 10 uploads per hour
};

/**
 * Limpia requests antiguos del mapa
 */
function cleanup() {
  const now = Date.now();
  for (const [key, data] of requests.entries()) {
    if (now - data.resetTime > 0) {
      requests.delete(key);
    }
  }
}

// Limpiar cada 5 minutos
setInterval(cleanup, 5 * 60 * 1000);

/**
 * Middleware de rate limiting
 * @param {string} type - Tipo de rate limit (default, auth, chat, upload)
 */
function rateLimit(type = 'default') {
  const config = RATE_LIMITS[type] || RATE_LIMITS.default;

  return (req, res, next) => {
    const key = `${req.ip}-${type}`;
    const now = Date.now();

    let data = requests.get(key);

    if (!data || now > data.resetTime) {
      // Nueva ventana
      data = {
        count: 1,
        resetTime: now + config.windowMs,
      };
      requests.set(key, data);
    } else {
      // Incrementar contador
      data.count++;
    }

    // Headers informativos
    res.setHeader('X-RateLimit-Limit', config.max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, config.max - data.count));
    res.setHeader('X-RateLimit-Reset', new Date(data.resetTime).toISOString());

    if (data.count > config.max) {
      return res.status(429).json({
        error: 'Demasiadas solicitudes',
        message: `Límite de ${config.max} solicitudes excedido. Intenta más tarde.`,
        retryAfter: Math.ceil((data.resetTime - now) / 1000),
      });
    }

    next();
  };
}

module.exports = { rateLimit };
