-- ============================================
-- OCTAEDRO 2.0 - DATABASE SCHEMA
-- MySQL 8.0+
-- ============================================

-- Crear base de datos
CREATE DATABASE IF NOT EXISTS octaedro_db 
  CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;

USE octaedro_db;

-- ============================================
-- TABLA: users (Usuarios)
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id_user INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Datos básicos
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100),
  
  -- Tipo de usuario
  tipo_usuario ENUM('estudiante', 'empresa', 'colegio', 'padre', 'admin') 
    DEFAULT 'estudiante',
  
  -- Plan y suscripción
  plan ENUM('gratis', 'completo', 'agente', 'institucional', 'enterprise') 
    DEFAULT 'gratis',
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_ultimo_acceso TIMESTAMP NULL,
  
  -- Estado
  activo BOOLEAN DEFAULT TRUE,
  email_verificado BOOLEAN DEFAULT FALSE,
  token_verificacion VARCHAR(255),
  
  -- Datos de empresa (solo para tipo_usuario = 'empresa')
  empresa_nombre VARCHAR(255),
  empresa_sector VARCHAR(100),
  empresa_tamano ENUM('startup', 'pyme', 'corporacion'),
  empresa_nit VARCHAR(50),
  
  -- Datos de estudiante (solo para tipo_usuario = 'estudiante')
  edad INT,
  grado VARCHAR(50),
  colegio VARCHAR(255),
  ciudad VARCHAR(100),
  pais VARCHAR(100) DEFAULT 'Colombia',
  
  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_email (email),
  INDEX idx_tipo_usuario (tipo_usuario),
  INDEX idx_plan (plan)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLA: documentos (Documentos subidos por admin)
-- ============================================
CREATE TABLE IF NOT EXISTS documentos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Información del documento
  titulo VARCHAR(255) NOT NULL,
  descripcion TEXT,
  tipo ENUM('estudio_mercado', 'reporte_sector', 'ley_laboral', 
            'analisis_economico', 'whitepaper', 'otro') NOT NULL,
  
  -- Categorización
  sector VARCHAR(100),
  anio INT,
  autor VARCHAR(255),
  fuente VARCHAR(255),
  
  -- Archivo
  archivo_url VARCHAR(500) NOT NULL,
  archivo_original VARCHAR(255) NOT NULL,
  archivo_size BIGINT,
  archivo_mime VARCHAR(100),
  
  -- Procesamiento
  fecha_subida TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  subido_por INT NOT NULL,
  estado_procesamiento ENUM('pendiente', 'procesando', 'completado', 'error') 
    DEFAULT 'pendiente',
  error_mensaje TEXT,
  
  -- Estadísticas de procesamiento
  chunk_count INT DEFAULT 0,
  paginas INT,
  
  -- Metadata extraída
  metadata JSON,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (subido_por) REFERENCES users(id_user) ON DELETE CASCADE,
  
  INDEX idx_tipo (tipo),
  INDEX idx_sector (sector),
  INDEX idx_estado (estado_procesamiento),
  INDEX idx_fecha (fecha_subida)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLA: conversaciones_empresas (Chat RAG empresas)
-- ============================================
CREATE TABLE IF NOT EXISTS conversaciones_empresas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Referencias
  id_user INT NOT NULL,
  id_documento INT,  -- Si está vinculada a un documento específico
  
  -- Información de la conversación
  titulo VARCHAR(255),  -- Auto-generado o definido por usuario
  fecha_inicio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_ultimo_mensaje TIMESTAMP NULL,
  
  -- Estado
  estado ENUM('activa', 'archivada', 'eliminada') DEFAULT 'activa',
  
  -- Mensajes (almacenados como JSON para flexibilidad)
  -- Estructura: [{role, content, timestamp, tokens?, fuentes?}]
  mensajes JSON NOT NULL,
  
  -- Análisis
  resumen_ejecutivo TEXT,
  temas_detectados JSON,  -- ['automatización', 'salarios', 'etc']
  
  -- Estadísticas
  total_mensajes INT DEFAULT 0,
  tokens_usados_total INT DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE CASCADE,
  FOREIGN KEY (id_documento) REFERENCES documentos(id) ON DELETE SET NULL,
  
  INDEX idx_user (id_user),
  INDEX idx_documento (id_documento),
  INDEX idx_fecha (fecha_inicio),
  INDEX idx_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLA: conversaciones_diagnostico (Chat orientación vocacional)
-- ============================================
CREATE TABLE IF NOT EXISTS conversaciones_diagnostico (
  id INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Referencia al usuario
  id_user INT NOT NULL,
  
  -- Progreso del diagnóstico
  fecha_inicio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_fin TIMESTAMP NULL,
  estado ENUM('en_progreso', 'completado', 'abandonado') DEFAULT 'en_progreso',
  paso_actual INT DEFAULT 1,
  pasos_totales INT DEFAULT 8,
  
  -- Mensajes de la conversación
  mensajes JSON NOT NULL,
  
  -- Datos extraídos por la IA (perfil completo del estudiante)
  datos_extraidos JSON,
  
  -- Perfil Holland
  perfil_holland JSON,  -- {realista, investigador, social, emprendedor, artistico, convencional, dominante}
  
  -- Proyecto de vida
  proyecto_vida JSON,  -- {mision, vision, metas}
  
  -- Valores
  valores JSON,
  
  -- Necesidades
  necesidades JSON,  -- {materiales, inmateriales}
  
  -- Habilidades blandas
  habilidades_blandas JSON,
  
  -- Preferencias
  preferencias JSON,  -- {empresario_vs_investigador, emprendedor_vs_empleado}
  
  -- Carreras sugeridas (guardadas al completar)
  carreras_sugeridas JSON,  -- [{carrera_id, score, razones}]
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE CASCADE,
  
  INDEX idx_user (id_user),
  INDEX idx_estado (estado),
  INDEX idx_fecha (fecha_inicio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLA: carreras (Catálogo de carreras)
-- ============================================
CREATE TABLE IF NOT EXISTS carreras (
  id INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Información básica
  codigo VARCHAR(50) UNIQUE,
  nombre VARCHAR(255) NOT NULL,
  descripcion TEXT,
  
  -- Clasificación
  area_conocimiento VARCHAR(100),
  campo_laboral TEXT,
  
  -- Perfil Holland relacionado
  perfil_holland_primario ENUM('R', 'I', 'A', 'S', 'E', 'C'),
  perfil_holland_secundario ENUM('R', 'I', 'A', 'S', 'E', 'C'),
  
  -- Datos laborales
  salario_promedio_inicial DECIMAL(12,2),
  salario_promedio_5_anos DECIMAL(12,2),
  tasa_empleabilidad DECIMAL(5,2),  -- Porcentaje
  
  -- Riesgo de automatización (0-100)
  riesgo_automatizacion INT,
  
  -- Demanda futura
  demanda_futura ENUM('muy_alta', 'alta', 'media', 'baja', 'muy_baja'),
  
  -- Metadata
  activa BOOLEAN DEFAULT TRUE,
  metadata JSON,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_area (area_conocimiento),
  INDEX idx_holland (perfil_holland_primario),
  INDEX idx_demand (demanda_futura)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLA: universidades (Catálogo de universidades)
-- ============================================
CREATE TABLE IF NOT EXISTS universidades (
  id INT AUTO_INCREMENT PRIMARY KEY,
  
  nombre VARCHAR(255) NOT NULL,
  siglas VARCHAR(20),
  tipo ENUM('publica', 'privada') NOT NULL,
  
  -- Ubicación
  ciudad VARCHAR(100),
  departamento VARCHAR(100),
  pais VARCHAR(100) DEFAULT 'Colombia',
  direccion TEXT,
  
  -- Contacto
  telefono VARCHAR(50),
  email VARCHAR(255),
  website VARCHAR(255),
  
  -- Datos
  acreditacion VARCHAR(50),
  ranking_nacional INT,
  
  -- Metadata
  metadata JSON,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_ciudad (ciudad),
  INDEX idx_tipo (tipo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLA: carrera_universidad (Relación muchos a muchos + datos específicos)
-- ============================================
CREATE TABLE IF NOT EXISTS carrera_universidad (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_carrera INT NOT NULL,
  id_universidad INT NOT NULL,
  
  -- Datos específicos de esta carrera en esta universidad
  nombre_programa VARCHAR(255),  -- Puede variar ligeramente
  titulo_otorgado VARCHAR(100),
  duracion_semestres INT,
  
  -- Costos
  valor_semestre DECIMAL(12,2),
  valor_total_estimado DECIMAL(12,2),
  
  -- Modalidad
  modalidad ENUM('presencial', 'virtual', 'distancia', 'mixta') DEFAULT 'presencial',
  jornada ENUM('diurna', 'nocturna', 'mixta') DEFAULT 'diurna',
  
  -- Requisitos
  puntaje_minimo_icfes INT,
  requisitos_adicionales TEXT,
  
  -- Enlaces
  url_programa VARCHAR(500),
  
  -- Estado
  activo BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (id_carrera) REFERENCES carreras(id) ON DELETE CASCADE,
  FOREIGN KEY (id_universidad) REFERENCES universidades(id) ON DELETE CASCADE,
  
  UNIQUE KEY unique_carrera_univ (id_carrera, id_universidad),
  
  INDEX idx_universidad (id_universidad),
  INDEX idx_modalidad (modalidad)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLA: suscripciones (Pagos y suscripciones)
-- ============================================
CREATE TABLE IF NOT EXISTS suscripciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_user INT NOT NULL,
  
  -- Plan contratado
  plan ENUM('gratis', 'completo', 'agente', 'institucional', 'enterprise') NOT NULL,
  
  -- Periodo
  fecha_inicio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_fin TIMESTAMP,
  
  -- Estado
  estado ENUM('activa', 'pendiente_pago', 'cancelada', 'expirada') DEFAULT 'pendiente_pago',
  
  -- Pago
  metodo_pago ENUM('mercadopago', 'stripe', 'transferencia', 'efectivo'),
  monto DECIMAL(10,2),
  moneda VARCHAR(3) DEFAULT 'USD',
  
  -- IDs externos
  id_transaccion_externo VARCHAR(255),
  id_suscripcion_externo VARCHAR(255),
  
  -- Detalles del pago (JSON para flexibilidad)
  detalle_pago JSON,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE CASCADE,
  
  INDEX idx_user (id_user),
  INDEX idx_estado (estado),
  INDEX idx_fechas (fecha_inicio, fecha_fin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- TABLA: logs_actividad (Auditoría)
-- ============================================
CREATE TABLE IF NOT EXISTS logs_actividad (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_user INT,
  
  tipo_actividad VARCHAR(100) NOT NULL,  -- 'login', 'documento_subido', 'chat_mensaje', etc.
  descripcion TEXT,
  
  -- Datos técnicos
  ip_address VARCHAR(45),
  user_agent TEXT,
  
  -- Metadata
  metadata JSON,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE SET NULL,
  
  INDEX idx_user (id_user),
  INDEX idx_tipo (tipo_actividad),
  INDEX idx_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- VISTAS ÚTILES
-- ============================================

-- Vista de documentos con info del admin que los subió
CREATE OR REPLACE VIEW vista_documentos AS
SELECT 
  d.*,
  u.nombre as subido_por_nombre,
  u.email as subido_por_email
FROM documentos d
JOIN users u ON d.subido_por = u.id_user;

-- Vista de conversaciones con resumen
CREATE OR REPLACE VIEW vista_conversaciones_empresas AS
SELECT 
  c.*,
  u.nombre as usuario_nombre,
  u.email as usuario_email,
  u.empresa_nombre
FROM conversaciones_empresas c
JOIN users u ON c.id_user = u.id_user;

-- ============================================
-- DATOS INICIALES
-- ============================================

-- Usuario admin por defecto (cambiar contraseña en producción)
-- Password: admin123 (hasheado con bcrypt)
INSERT INTO users (email, password_hash, nombre, apellido, tipo_usuario, plan, activo, email_verificado)
VALUES (
  'admin@octaedro.com',
  '$2b$10$YourHashedPasswordHereChangeThisInProduction',  -- Cambiar!
  'Administrador',
  'Sistema',
  'admin',
  'institucional',
  TRUE,
  TRUE
) ON DUPLICATE KEY UPDATE id_user=id_user;

-- Carreras de ejemplo
INSERT INTO carreras (codigo, nombre, descripcion, area_conocimiento, perfil_holland_primario, perfil_holland_secundario, demanda_futura) VALUES
('ING-SIS', 'Ingeniería de Sistemas', 'Desarrollo de software y sistemas de información', 'Ingeniería', 'I', 'R', 'muy_alta'),
('PSI', 'Psicología', 'Estudio de la conducta humana y procesos mentales', 'Ciencias Sociales', 'S', 'I', 'alta'),
('MED', 'Medicina', 'Ciencias de la salud humana', 'Ciencias de la Salud', 'I', 'S', 'muy_alta'),
('DER', 'Derecho', 'Ciencias jurídicas y leyes', 'Ciencias Sociales', 'E', 'S', 'alta'),
('ADM', 'Administración de Empresas', 'Gestión organizacional', 'Ciencias Económicas', 'E', 'C', 'alta'),
('DIS-GRA', 'Diseño Gráfico', 'Comunicación visual', 'Artes', 'A', 'E', 'media'),
('ING-IND', 'Ingeniería Industrial', 'Optimización de procesos productivos', 'Ingeniería', 'R', 'I', 'alta')
ON DUPLICATE KEY UPDATE id=id;

-- ============================================
-- FIN DEL SCRIPT
-- ============================================
