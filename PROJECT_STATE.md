# 🎯 Octaedro - Estado del Proyecto

> **Documento vivo** - Última actualización: 2026-02-23
> Este archivo contiene el estado completo del proyecto, decisiones técnicas, y plan de trabajo.

---

## 📋 Información General

| Aspecto | Detalle |
|---------|---------|
| **Nombre del Proyecto** | Octaedro - Plataforma de Orientación Profesional |
| **Versión** | 2.0 (Rediseño con IA) |
| **Estado** | En desarrollo - Fase 1: Diagnóstico Conversacional |
| **Arquitectura** | Angular 11 (Frontend) + Node.js/Express (Backend) + MySQL (BD) |

---

## 🏗️ Estructura del Proyecto

```
Octaedro final/
├── frontend/                          # Aplicación Angular
│   ├── src/app/
│   │   ├── diagnostico/              # 🆕 NUEVO: Módulo de chat diagnóstico
│   │   │   ├── chat-diagnostico/
│   │   │   └── services/
│   │   ├── dashboard/                # MODIFICAR: Agregar widget chat
│   │   ├── test/                     # EXISTENTE: Test Holland tradicional
│   │   └── services/
│   └── src/environments/
│
├── OctaedroProject/                   # Backend Node.js
│   └── backend/
│       ├── routes/
│       │   └── diagnostico.js        # 🆕 NUEVO: Endpoint chat
│       ├── controllers/
│       │   └── diagnostico.controller.js  # 🆕 NUEVO: Lógica
│       ├── services/
│       │   ├── groq.service.js       # 🆕 NUEVO: Integración IA
│       │   └── sql.service.js        # EXISTENTE: Modificar para conversaciones
│       └── global-variables.env      # MODIFICAR: Agregar GROQ_API_KEY
│
└── octaedro.sergiomolina.me/          # Build de producción (legacy)
```

---

## 🎯 Visión del Producto

### Concepto
**"Octaedro 2.0 - Laboratorio de Decisión Vocacional"**

Transformar la plataforma de un "test estático" a una **experiencia de acompañamiento inteligente** de 3 pasos:

### Los 3 Pasos

| Paso | Nombre | Descripción | Estado |
|------|--------|-------------|--------|
| **1** | **Diagnóstico Conversacional** | Chat IA que reemplaza el formulario inicial del instrumento | 🚧 En desarrollo |
| **2** | **Análisis de Escenarios** | IA presenta 3 escenarios (Seguro/Equilibrio/Desafío) con riesgos y datos | 📋 Planificado |
| **3** | **Laboratorio de Vida** | Simulador interactivo: "Prueba vivir un día como [carrera]" | 📋 Planificado |

### Flujo del Usuario
```
Registro → Dashboard → Paso 1 (Chat) → Paso 2 (Análisis) → Paso 3 (Simulación) → Reporte Final
                    ↓
            Test Holland Tradicional (complementario)
```

---

## ⚙️ Decisiones Técnicas Confirmadas

### Proveedor de IA
| Aspecto | Decisión |
|---------|----------|
| **Proveedor** | Groq (recomendado) o DeepSeek |
| **Modelo** | llama3-70b-8192 (Groq) / deepseek-chat (DeepSeek) |
| **Razón** | Barato, rápido, buena calidad en español |
| **Costo estimado** | ~$0.0005-0.001 por conversación |
| **API Key** | Pendiente: Crear en groq.com o platform.deepseek.com |

### Arquitectura de Datos
```
Conversación IA (JSON) → Extracción estructurada → MySQL → Dashboard
```

### Integración
- **Paso 1** integrado en Dashboard existente (widget/card)
- **Historial** guardado en BD, visible en nueva pestaña "Mi Historial"
- **Complementariedad** Chat primero → Sugerir Test tradicional → Perfil combinado

---

## 🗄️ Esquema de Base de Datos

### Nueva Tabla: `conversaciones_diagnostico`

```sql
CREATE TABLE conversaciones_diagnostico (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_user INT NOT NULL,
  fecha_inicio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_fin TIMESTAMP NULL,
  estado ENUM('en_progreso', 'completado', 'abandonado') DEFAULT 'en_progreso',
  mensajes JSON NOT NULL,
  datos_extraidos JSON NULL,
  FOREIGN KEY (id_user) REFERENCES users(id_user)
);
```

### Estructura de `datos_extraidos` (JSON)
```json
{
  "perfil_holland": {
    "realista": 3,
    "investigador": 6,
    "social": 9,
    "emprendedor": 4,
    "artistico": 7,
    "convencional": 4,
    "dominante": "social"
  },
  "proyecto_vida": {
    "mision": "Realizar aporte a la sociedad...",
    "vision": "Estudiar sobre religiones...",
    "metas": ["Investigar individualmente", "Cursos de investigación"]
  },
  "valores": {
    "cultural": 3,
    "identidad": 5,
    "discurso_medios": 2,
    "poder_politica": 4
  },
  "necesidades": {
    "materiales": {
      "diseño_producto": 7,
      "marketing": 4,
      "tecnologia": 7
    },
    "inmateriales": {
      "innovacion": 8,
      "salud": 8,
      "cultura": 8
    }
  },
  "habilidades_blandas": {
    "pensamiento_critico": 8,
    "creatividad": 7,
    "resolucion_problemas": 6,
    "trabajo_equipo": 6,
    "comunicacion": 4,
    "flexibilidad": 9,
    "autonomia": 3
  },
  "preferencias": {
    "empresario_vs_investigador": "investigador",
    "emprendedor_vs_empleado": "empleado"
  }
}
```

---

## 🎨 Diseño UX/UI Confirmado

### Estilo del Chat
- **Tipo:** Chat moderno tipo ChatGPT/Claude
- **Burbujas:** Izquierda (IA - color primario), Derecha (Usuario - gris)
- **Indicadores:** "Escribiendo..." animado
- **Progreso:** Barra suave (no numérica), 8-10 interacciones
- **Botones:** "Guardar y continuar después" | "Finalizar diagnóstico"

### Colores
- Mantener paleta actual de Octaedro:
  - Naranja principal: `#F7941D` (o el actual)
  - Blanco: `#FFFFFF`
  - Azul/Acento: Según marca actual

### Ubicación
- Integrado como **widget en Dashboard** (no página aparte)
- Nueva pestaña: "Mi Historial" para conversaciones pasadas

---

## 🔐 Seguridad y Privacidad

### Datos de Menores
- Registro con verificación parental (checkbox + email)
- Datos encriptados en reposo y tránsito
- IA no almacena conversaciones (solo backend)
- Cumplimiento: Ley de protección de datos menores

### Variables de Entorno (.env)
```env
# IA
GROQ_API_KEY=sk_xxxxxxxxxxxxxxxxxxxx
GROQ_MODEL=llama3-70b-8192

# O DeepSeek
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxx
DEEPSEEK_MODEL=deepseek-chat

# Seguridad adicional
JWT_KEY=[cambiar_por_valor_seguro_64chars]
ENCRYPTION_KEY=[para_datos_sensibles]
```

---

## 💼 Modelo de Negocio

### Híbrido Confirmado

| Nivel | Precio | Incluye | Target |
|-------|--------|---------|--------|
| **Gratis** | $0 | Diagnóstico básico (5 preguntas) + 1 simulación | Usuarios individuales |
| **Completo** | $15-25 USD | Diagnóstico completo + Test + Paso 2 + Reporte PDF | Usuarios serios |
| **Agente Personal** | $40-60 USD | Todo + 3 sesiones chat IA + Seguimiento 6 meses | Premium |
| **Institucional** | Por cotización | Dashboard admin + Métricas agregadas + API | Colegios/Universidades |

---

## 📊 Datos del Cliente (Pendientes)

El usuario tiene estos datos y los proporcionará cuando se necesiten:

- [ ] Tabla de carreras con salarios iniciales y a 5 años
- [ ] Índice de riesgo de automatización por profesión
- [ ] Costos de universidades (semestre/carrera)
- [ ] Líneas de investigación por universidad
- [ ] Factores de selección de universidad por carrera

**Se usarán en:** Fase 2 (Paso 2 - Análisis de Escenarios)

---

## 🚀 Plan de Implementación

### FASE 1: Diagnóstico Conversacional (Ahora)
**Duración:** 1-2 sesiones de desarrollo

**Tareas:**
1. [ ] Crear servicio `groq.service.js` (integración API)
2. [ ] Crear componente `chat-diagnostico` (Angular)
3. [ ] Crear endpoint `/api/diagnostico` (backend)
4. [ ] Crear tabla `conversaciones_diagnostico` (MySQL)
5. [ ] Integrar widget en Dashboard existente
6. [ ] Crear prompts optimizados para extracción de datos
7. [ ] Testing con usuarios de prueba

**Archivos a crear:**
- `frontend/src/app/diagnostico/chat-diagnostico/*`
- `frontend/src/app/services/diagnostico.service.ts`
- `OctaedroProject/backend/routes/diagnostico.js`
- `OctaedroProject/backend/controllers/diagnostico.controller.js`
- `OctaedroProject/backend/services/groq.service.js`

### FASE 2: Análisis de Escenarios (Próxima)
**Duración:** 2-3 semanas (requiere datos del usuario)

**Tareas:**
- Integrar datos de salarios/riesgos del usuario
- Crear algoritmo de "3 escenarios"
- Visualización comparativa carreras
- Cálculo ROI educativo

### FASE 3: Laboratorio de Vida (Futuro)
**Duración:** 3-4 semanas

**Tareas:**
- Motor de escenarios interactivos
- Sistema de decisiones (árbol)
- Visualización "Story format"
- Reporte final descargable

---

## 📋 Checklist para Empezar (Fase 1)

### Requisitos Previos
- [ ] Tener API Key de Groq o DeepSeek
- [ ] Acceso a base de datos MySQL
- [ ] Node.js y Angular CLI funcionando

### Decisiones Pendientes
- [ ] **CONFIRMAR:** Groq vs DeepSeek (usuario: "una que sea barata pero buena")
- [ ] **CONFIRMAR:** Dominio donde se desplegará (para CORS)

### Recursos Externos
- [ ] Documentación: https://console.groq.com/docs (si elige Groq)
- [ ] Documentación: https://platform.deepseek.com/ (si elige DeepSeek)

---

## 📝 Notas y Decisiones Históricas

### 2026-02-23 - Sesión de Planificación
- ✅ Aprobada arquitectura de 3 pasos
- ✅ Confirmado modelo de negocio híbrido
- ✅ Decidido: Chat complementa test tradicional (no lo reemplaza)
- ✅ Decidido: Historial guardado en dashboard
- ✅ Propuesta: Usar Groq (rápido, barato) o DeepSeek (más barato)
- ✅ Creado este archivo PROJECT_STATE.md

### Próxima Sesión
**Objetivo:** Implementar Paso 1 (Diagnóstico Conversacional)
**Requisito:** Tener API Key lista

---

## 🔗 Recursos y Links

- **Repositorio:** Local (c:\Users\User\Downloads\Octaedro final)
- **Frontend actual:** `http://localhost:4200` (ng serve)
- **Backend actual:** `http://localhost:3000` (node server.js)
- **Dominio actual (legacy):** octaedro.sergiomolina.me

---

## 📞 Contacto y Responsabilidades

| Rol | Responsable | Tareas |
|-----|-------------|--------|
| **Desarrollo** | Kimi (IA) | Generar código, guías técnicas |
| **Datos** | Usuario | Proporcionar estudios/carreras/salarios |
| **Testing** | Usuario | Probar con usuarios reales |
| **Deploy** | Por definir | Vercel + Railway (opción A) o VPS (opción B) |

---

> **Nota:** Este documento se actualiza al final de cada sesión de trabajo.
> 
> **Próxima actualización:** Después de implementar Fase 1
