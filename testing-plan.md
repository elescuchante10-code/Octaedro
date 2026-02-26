# Plan de Testing - Octaedro 2.0

## 1. Testing Backend API

### 1.1 Autenticación
- [ ] POST /api/auth/register - Crear usuario
- [ ] POST /api/auth/login - Login con credenciales válidas
- [ ] POST /api/auth/login - Login con credenciales inválidas
- [ ] GET /api/auth/profile - Obtener perfil con token válido
- [ ] GET /api/auth/profile - Acceso sin token (debe fallar)

### 1.2 Admin - Documentos
- [ ] POST /api/admin/documents - Subir PDF (con auth)
- [ ] GET /api/admin/documents - Listar documentos
- [ ] GET /api/admin/stats - Estadísticas del sistema
- [ ] DELETE /api/admin/documents/:id - Eliminar documento

### 1.3 Enterprise - Chat RAG
- [ ] POST /api/enterprise/chat - Enviar mensaje
- [ ] GET /api/enterprise/conversations - Listar conversaciones
- [ ] GET /api/enterprise/search - Búsqueda semántica

### 1.4 Student - Diagnóstico
- [ ] POST /api/student/diagnostico/chat - Iniciar diagnóstico
- [ ] GET /api/student/carreras - Listar carreras
- [ ] GET /api/student/filtros - Filtros disponibles

## 2. Testing Frontend

### 2.1 Navegación
- [ ] Ruta /login carga correctamente
- [ ] Ruta /register carga correctamente
- [ ] Ruta /admin/documents carga correctamente
- [ ] Ruta /enterprise carga correctamente
- [ ] Ruta /student carga correctamente

### 2.2 Funcionalidad Admin
- [ ] Formulario de subida de documentos
- [ ] Lista de documentos con filtros
- [ ] Botón de eliminar documento

### 2.3 Funcionalidad Enterprise
- [ ] Chat envía mensajes
- [ ] Historial de conversaciones
- [ ] Sidebar navegable

### 2.4 Funcionalidad Student
- [ ] Chat diagnóstico responde
- [ ] Progreso se actualiza
- [ ] Vista de recomendaciones

## 3. Testing Integración End-to-End

### 3.1 Flujo Completo Estudiante
1. Registro de usuario
2. Login
3. Completar diagnóstico (8 pasos)
4. Ver recomendaciones de carreras

### 3.2 Flujo Completo Admin/Enterprise
1. Login como admin
2. Subir documento PDF
3. Ir a Enterprise
4. Hacer preguntas sobre el documento

## 4. Testing Seguridad

### 4.1 Autenticación
- [ ] Rutas protegidas sin token devuelven 401
- [ ] Token expirado rechazado
- [ ] Token inválido rechazado

### 4.2 Autorización
- [ ] Usuario normal no puede acceder a /api/admin
- [ ] Solo admin puede eliminar documentos

## 5. Testing Performance

### 5.1 Tiempos de Respuesta
- [ ] Login < 500ms
- [ ] Chat < 2000ms
- [ ] Listar documentos < 500ms

### 5.2 Carga
- [ ] Sistema responde con 10 usuarios concurrentes
