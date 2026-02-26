# 🎯 Octaedro - Plataforma de Orientación Profesional con IA

> **Laboratorio de Decisión Vocacional** - De la orientación tradicional a la experiencia inteligente.

[![Angular](https://img.shields.io/badge/Angular-11-red)](https://angular.io/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-green)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/MySQL-Database-blue)](https://www.mysql.com/)
[![Status](https://img.shields.io/badge/Status-En%20Desarrollo-yellow)]()

---

## 🚀 Visión

Octaedro transforma la orientación vocacional en una **experiencia inmersiva de 3 pasos**:

1. **🗣️ Diagnóstico Conversacional** - Chat IA que entiende quién eres
2. **📊 Análisis de Escenarios** - Compara opciones con datos reales del mercado laboral
3. **🎮 Laboratorio de Vida** - "Prueba vivir" tu carrera antes de elegirla

---

## 📁 Estructura del Proyecto

```
Octaedro/
├── frontend/                 # Angular 11 - Aplicación web
│   ├── src/app/
│   │   ├── diagnostico/     # Chat IA de diagnóstico
│   │   ├── dashboard/       # Panel de usuario
│   │   ├── test/            # Test Holland tradicional
│   │   └── ...
│   └── src/environments/    # Configuración de entornos
│
├── OctaedroProject/         # Backend Node.js
│   └── backend/
│       ├── routes/          # API endpoints
│       ├── controllers/     # Lógica de negocio
│       ├── services/        # Integración IA, Email, SQL
│       └── global-variables.env  # Variables de entorno
│
└── PROJECT_STATE.md         # 📋 Estado actual del desarrollo
```

---

## 🛠️ Tecnologías

### Frontend
- **Angular 11** - Framework SPA
- **TypeScript** - Tipado estático
- **Bootstrap + MDBootstrap** - UI/UX responsive
- **Lottie** - Animaciones
- **Chart.js** - Visualización de datos

### Backend
- **Node.js + Express** - Servidor API
- **MySQL** - Base de datos relacional
- **JWT** - Autenticación segura
- **Bcrypt** - Hash de contraseñas
- **Nodemailer** - Envío de emails
- **Multer** - Carga de archivos
- **MercadoPago** - Procesamiento de pagos

### Inteligencia Artificial
- **Groq** (recomendado) o **DeepSeek** - Modelos de lenguaje
- **Prompt Engineering** - Extracción estructurada de datos

---

## ⚡ Instalación Rápida

### 1. Clonar el repositorio
```bash
git clone https://github.com/elescuchante10-code/Octaedro.git
cd Octaedro
```

### 2. Backend
```bash
cd OctaedroProject/backend
npm install
```

Crear archivo `global-variables.env`:
```env
PORT=3001
hostDatabase="localhost"
userDatabase="tu_usuario"
passwordDatabase="tu_password"
databaseName="octaedro_db"
jwt_key="tu_clave_secreta_jwt"
recaptchaSecret="tu_secret_recaptcha"
recaptchaUrl="https://www.google.com/recaptcha/api/siteverify"
logoOctaedroUrl="https://tu-dominio.com/assets/img/octaedro/Logo.png"
octaedroPublicUrl="https://tu-dominio.com"
octaedroApiUrl="https://tu-api-dominio.com"
hostEmail="smtp.tu-servidor.com"
portEmail=465
securePort=true
userEmail="tu-email@dominio.com"
passwordEmail="tu-password-email"
fromEmail="noreply@tu-dominio.com"
contactEmail="contacto@tu-dominio.com"

# IA (Groq recomendado)
GROQ_API_KEY="gsk_tu_api_key_aqui"
GROQ_MODEL="llama3-70b-8192"
```

Iniciar servidor:
```bash
npm run start:server
```

### 3. Frontend
```bash
cd frontend
npm install
ng serve
```

Navegar a `http://localhost:4200`

---

## 📊 Estado del Desarrollo

| Fase | Descripción | Estado |
|------|-------------|--------|
| **1** | Diagnóstico Conversacional con IA | 🚧 En desarrollo |
| **2** | Análisis de Escenarios (riesgos + datos) | 📋 Planificado |
| **3** | Laboratorio de Vida (simulador) | 📋 Planificado |

Ver [`PROJECT_STATE.md`](PROJECT_STATE.md) para detalles completos.

---

## 🎯 Funcionalidades

### Actual
- ✅ Registro y autenticación de usuarios
- ✅ Test Holland tradicional (6 perfiles)
- ✅ Dashboard de usuario
- ✅ Buscadores: carreras, universidades, salarios, sectores
- ✅ Integración MercadoPago (pagos)
- ✅ Sistema de emails automatizados
- ✅ Panel de administración

### En Desarrollo (Fase 1)
- 🚧 Chat IA de diagnóstico conversacional
- 🚧 Extracción automática de perfil vocacional
- 🚧 Historial de conversaciones en dashboard
- 🚧 Integración con test tradicional

### Próximamente
- 📊 Análisis comparativo de carreras con IA
- 📈 Proyecciones salariales y riesgo de automatización
- 🎮 Simulador "Un día en tu carrera"
- 🤖 Agente de seguimiento personalizado

---

## 💼 Modelo de Negocio

| Plan | Precio | Incluye |
|------|--------|---------|
| **Gratis** | $0 | Diagnóstico básico + 1 simulación |
| **Completo** | $15-25 | Diagnóstico completo + Test + Análisis + Reporte |
| **Agente Personal** | $40-60 | Todo + Seguimiento IA 6 meses |
| **Institucional** | Cotización | Dashboard admin + API + Métricas |

---

## 🔒 Seguridad

- Encriptación JWT para autenticación
- Validación reCAPTCHA en formularios
- Variables de entorno para datos sensibles
- Protección de datos de menores (cumplimiento normativo)

---

## 📝 Licencia

Proyecto privado - Octaedro.

---

## 👥 Equipo

- **Desarrollo:** [Tu nombre/equipo]
- **Orientación Vocacional:** Expertos en psicología y educación
- **IA y Datos:** Modelos de lenguaje + estudios laborales

---

> 🚀 **Nota:** Este es un proyecto en desarrollo activo. Ver `PROJECT_STATE.md` para el estado actual y próximos pasos.
