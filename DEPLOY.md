# Guía de Deploy - Octaedro 2.0

## 🚀 Plataformas de Deploy

| Componente | Plataforma | URL |
|------------|------------|-----|
| **Backend + MySQL** | Railway | `https://railway.app` |
| **Frontend** | Vercel | `https://vercel.com` |

---

## 📋 PASO 1: Backend en Railway

### 1.1 Preparar tu cuenta

1. Ve a https://railway.app
2. Crea una cuenta (puedes usar GitHub)
3. Conecta tu repositorio de GitHub

### 1.2 Crear proyecto

**Opción A: Deploy desde GitHub (Recomendado)**
1. En Railway dashboard, clic "New Project"
2. Selecciona "Deploy from GitHub repo"
3. Selecciona el repositorio `elescuchante10-code/Octaedro`
4. Selecciona el directorio `backend/`

**Opción B: Deploy manual**
1. Clic "New Project"
2. "Empty Project"
3. "New" → "Database" → "Add MySQL"
4. "New" → "Service" → "Empty Service"

### 1.3 Configurar MySQL

1. En tu proyecto Railway, agrega un servicio MySQL
2. Railway generará automáticamente las variables:
   - `MYSQLDATABASE`
   - `MYSQLHOST`
   - `MYSQLPASSWORD`
   - `MYSQLPORT`
   - `MYSQLUSER`
   - `DATABASE_URL`

### 1.4 Variables de Entorno (Backend)

En Railway Dashboard → tu servicio backend → Variables:

```env
# Obligatorias
NODE_ENV=production
PORT=3001
JWT_SECRET=tu_jwt_secret_super_seguro_minimo_64_caracteres_para_produccion

# LLM (elegir uno)
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_tu_api_key_aqui

# O usar DeepSeek (más económico)
# LLM_PROVIDER=deepseek
# DEEPSEEK_API_KEY=sk-tu_api_key_aqui

# File Upload
MAX_FILE_SIZE=52428800
UPLOAD_PATH=./uploads

# Frontend URL (para CORS)
FRONTEND_URL=https://tu-frontend.vercel.app

# Railway proporciona automáticamente:
# MYSQLHOST, MYSQLUSER, MYSQLPASSWORD, MYSQLDATABASE, MYSQLPORT
# DATABASE_URL
```

### 1.5 Inicializar Base de Datos

Una vez deployado, ejecuta el schema.sql:

**Opción 1: Railway CLI**
```bash
# Instalar Railway CLI
npm install -g @railway/cli

# Login
railway login

# Conectar al proyecto
railway link

# Ejecutar script SQL
railway connect mysql < database/schema.sql
```

**Opción 2: MySQL Workbench / CLI**
```bash
# Obtener variables de Railway Dashboard
mysql -h $MYSQLHOST -u $MYSQLUSER -p$MYSQLPASSWORD $MYSQLDATABASE < database/schema.sql
```

### 1.6 Verificar Deploy Backend

```bash
# Health check
curl https://tu-app.railway.app/api/health

# Debe retornar:
# {"status":"ok","version":"2.0.0"}
```

---

## 📋 PASO 2: Frontend en Vercel

### 2.1 Preparar cuenta

1. Ve a https://vercel.com
2. Crea cuenta con GitHub
3. Importa tu repositorio

### 2.2 Configurar proyecto

1. "Add New Project"
2. Importa desde GitHub: `elescuchante10-code/Octaedro`
3. Framework Preset: **Other** (Angular no está en presets automáticos)
4. Root Directory: `frontend/`
5. Build Command: `npm run build`
6. Output Directory: `dist/frontend`

### 2.3 Variables de Entorno (Frontend)

En Vercel Dashboard → Settings → Environment Variables:

```env
# URL del backend en Railway
API_URL=https://tu-backend.railway.app
```

### 2.4 Build Settings

Asegúrate de que el build esté configurado correctamente:

**vercel.json** (ya creado):
```json
{
  "version": 2,
  "routes": [
    { "src": "/(.*)", "dest": "/index.html" }
  ]
}
```

### 2.5 Deploy

Clic en "Deploy"

Vercel automáticamente:
- Instala dependencias (`npm install`)
- Corre build (`npm run build`)
- Deploya a CDN global

### 2.6 Verificar Deploy Frontend

Visita: `https://tu-frontend.vercel.app`

---

## 📋 PASO 3: Configuración Post-Deploy

### 3.1 Actualizar CORS en Backend

En Railway, actualiza la variable:
```env
FRONTEND_URL=https://tu-frontend.vercel.app
```

Y redeploya.

### 3.2 Configurar Dominio Personalizado (Opcional)

**Railway:**
1. Dashboard → Settings → Domains
2. "Generate Domain" o "Custom Domain"

**Vercel:**
1. Dashboard → Settings → Domains
2. Agrega tu dominio
3. Sigue instrucciones de DNS

### 3.3 SSL/HTTPS

Railway y Vercel proporcionan SSL automáticamente. No requiere configuración adicional.

---

## 🔧 Troubleshooting

### Error: "Cannot connect to database"
```bash
# Verificar que MySQL está running en Railway
# Dashboard → MySQL service → Status debe ser "Running"

# Verificar variables de entorno
railway variables
```

### Error: "CORS policy"
```bash
# Asegúrate de que FRONTEND_URL está configurado correctamente
# En Railway Dashboard → Variables
```

### Error: "Build failed" en Vercel
```bash
# Verificar que package.json tiene el script build:
# "build": "ng build --prod"

# Verificar versión de Node
# Vercel usa Node 18 por defecto (configurado en vercel.json)
```

### Error: "404 Not Found" en rutas de Angular
```bash
# Asegúrate de que vercel.json tiene las rutas configuradas
# "routes": [{ "src": "/(.*)", "dest": "/index.html" }]
```

---

## 💰 Costos Estimados

### Railway (Backend + MySQL)
- **Plan Starter**: $5/mes
- Incluye: 512MB RAM, 1GB disco, tráfico ilimitado
- MySQL incluido

### Vercel (Frontend)
- **Plan Hobby**: Gratis
- Incluye: 100GB ancho de banda, builds ilimitados
- Para proyectos personales es suficiente

### Groq API (LLM)
- **Pago por uso**: ~$0.001 por conversación
- $5/mes cubre ~5000 conversaciones

**Total estimado: $10-15/mes**

---

## 📝 Checklist Pre-Deploy

### Backend
- [ ] Todas las variables de entorno configuradas en Railway
- [ ] MySQL service creado y corriendo
- [ ] Schema.sql ejecutado en la BD
- [ ] JWT_SECRET es seguro (64+ caracteres)
- [ ] API Keys de LLM configuradas

### Frontend
- [ ] API_URL apunta al backend de Railway
- [ ] Build funciona localmente (`ng build --prod`)
- [ ] vercel.json configurado

### Testing
- [ ] Health check responde OK
- [ ] Login funciona
- [ ] Chat responde
- [ ] No hay errores en consola del navegador

---

## 🚀 Comandos Útiles

### Railway CLI
```bash
# Instalar
npm install -g @railway/cli

# Login
railway login

# Ver logs
railway logs

# Variables
railway variables

# Conectar a MySQL
railway connect mysql
```

### Vercel CLI
```bash
# Instalar
npm install -g vercel

# Login
vercel login

# Deploy local
vercel --prod

# Logs
vercel logs
```

---

## 📞 Soporte

- **Railway Docs**: https://docs.railway.app
- **Vercel Docs**: https://vercel.com/docs
- **Railway Discord**: https://discord.gg/railway
- **Vercel Support**: https://vercel.com/support
