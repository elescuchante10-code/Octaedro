# Guía de Testing - Octaedro 2.0

## 🧪 Tests Disponibles

### 1. Tests de Integración (Backend)

**Archivo:** `backend/tests/integration.test.js`

**Qué prueba:**
- Health check del servidor
- Registro de usuarios
- Login y autenticación JWT
- Seguridad de rutas protegidas
- Configuración del sistema

**Cómo ejecutar:**

```bash
cd backend

# Opción 1: Usando npm
npm test

# Opción 2: Directamente con node
node tests/integration.test.js
```

**Resultados esperados:**
```
🧪 TESTS DE INTEGRACIÓN - OCTAEDRO 2.0
=====================================

1️⃣  TEST: Health check
   ✅ Servidor responde correctamente
   📊 Versión: 2.0.0

2️⃣  TEST: Registro de usuario
   ✅ Usuario registrado correctamente

3️⃣  TEST: Login de usuario
   ✅ Login exitoso

4️⃣  TEST: Seguridad - Acceso sin token
   ✅ Correctamente rechazado (401)

5️⃣  TEST: Configuración del sistema
   ✅ Configuración obtenida
   🤖 LLM: groq
   🔤 Embeddings: ollama

=====================================
📊 RESUMEN DE TESTS
=====================================
✅ Pasados: 5
❌ Fallidos: 0
📈 Total: 5
=====================================

🎉 TODOS LOS TESTS PASARON
```

---

### 2. Tests Manuales (Frontend)

**URLs a probar:**

1. **Página principal:** `http://localhost:4200`
2. **Login:** `http://localhost:4200/login`
3. **Registro:** `http://localhost:4200/register`
4. **Admin:** `http://localhost:4200/admin/documents`
5. **Enterprise:** `http://localhost:4200/enterprise`
6. **Student:** `http://localhost:4200/student`

**Flujos a validar:**

#### Flujo 1: Estudiante
1. Registrar nueva cuenta
2. Login
3. Ir a `/student`
4. Completar diagnóstico de 8 pasos
5. Ver recomendaciones de carreras

#### Flujo 2: Admin + Enterprise
1. Login como admin
2. Ir a `/admin/documents`
3. Subir un PDF
4. Esperar procesamiento (ver estado "completado")
5. Ir a `/enterprise`
6. Hacer preguntas sobre el documento

---

### 3. Tests de API (Endpoints)

**Usando curl o Postman:**

```bash
# Health Check
curl http://localhost:3001/api/health

# Configuración
curl http://localhost:3001/api/config

# Registro
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456","nombre":"Test","apellido":"User"}'

# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456"}'

# Listar carreras (requiere token)
curl http://localhost:3001/api/student/carreras \
  -H "Authorization: Bearer TU_TOKEN_AQUI"
```

---

### 4. Tests de Performance

**Herramientas recomendadas:**
- Artillery.js
- Apache Bench (ab)
- Postman Collection Runner

**Comando básico con Apache Bench:**
```bash
# Instalar ab (si no lo tienes)
# Windows: https://httpd.apache.org/docs/current/platform/windows.html
# Linux: sudo apt-get install apache2-utils

# Test de carga simple
ab -n 100 -c 10 http://localhost:3001/api/health
```

---

## 🔧 Configuración para Testing

### Requisitos mínimos:

1. **Node.js** 18+ instalado
2. **MySQL** corriendo (para tests completos)
3. **Servidor backend** iniciado en puerto 3001
4. **Servidor frontend** iniciado en puerto 4200 (opcional para E2E)

### Variables de entorno para testing:

```bash
# .env (en backend/)
NODE_ENV=testing
PORT=3001
JWT_SECRET=test_secret_min_64_chars_for_testing_only
LLM_PROVIDER=groq
GROQ_API_KEY=tu_api_key_aqui
```

---

## 📊 Métricas de Calidad

### Cobertura actual:

| Componente | Tests | Estado |
|------------|-------|--------|
| Health Check | ✅ | Implementado |
| Autenticación | ✅ | Implementado |
| Seguridad JWT | ✅ | Implementado |
| Configuración | ✅ | Implementado |
| Registro | ⚠️ | Requiere MySQL |
| Login | ⚠️ | Requiere MySQL |
| Chat RAG | ⚠️ | Requiere documentos |
| Diagnóstico | ⚠️ | Requiere MySQL |

### Próximos tests a implementar:

- [ ] Tests unitarios para servicios
- [ ] Tests de integración completos (con MySQL)
- [ ] Tests E2E con Cypress o Playwright
- [ ] Tests de carga y estrés
- [ ] Tests de seguridad (OWASP Top 10)

---

## 🐛 Troubleshooting

### Error: "No se puede conectar al servidor"
```bash
# Verificar que el servidor esté corriendo
cd backend
npm start

# Verificar en otra terminal
curl http://localhost:3001/api/health
```

### Error: "MySQL no conectado"
```bash
# Verificar MySQL está corriendo
# Windows:
net start mysql

# Iniciar MySQL si está detenido
# O usar XAMPP/WAMP para Windows
```

### Error: "401 Unauthorized"
```bash
# El token JWT es inválido o expiró
# Obtener nuevo token haciendo login
```

---

## 📝 Notas

- Los tests de integración NO requieren MySQL para los tests básicos
- Para tests completos de funcionalidad, MySQL debe estar configurado
- Los tests usan datos de prueba que se limpian automáticamente
- En producción, usar base de datos de testing separada
