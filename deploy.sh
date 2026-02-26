#!/bin/bash

echo "🚀 OCTAEDRO 2.0 - Deploy Helper"
echo "================================"
echo ""

# Verificar que estamos en el directorio correcto
if [ ! -f "package.json" ] && [ ! -f "frontend/package.json" ]; then
    echo "❌ Error: No estás en el directorio raíz del proyecto"
    echo "   Navega a: c:/Users/User/Octaedro"
    exit 1
fi

echo "📋 Opciones disponibles:"
echo ""
echo "1. Preparar Backend para Railway"
echo "2. Preparar Frontend para Vercel"
echo "3. Verificar configuración"
echo "4. Ver guía de deploy"
echo ""
read -p "Selecciona una opción (1-4): " option

case $option in
    1)
        echo ""
        echo "📦 Preparando Backend..."
        cd backend
        
        # Verificar archivos necesarios
        if [ ! -f "Procfile" ]; then
            echo "❌ Falta Procfile"
            exit 1
        fi
        
        if [ ! -f "railway.json" ]; then
            echo "❌ Falta railway.json"
            exit 1
        fi
        
        echo "✅ Backend preparado"
        echo ""
        echo "Siguientes pasos:"
        echo "1. Ve a https://railway.app"
        echo "2. Crea un nuevo proyecto"
        echo "3. Selecciona 'Deploy from GitHub repo'"
        echo "4. Selecciona tu repositorio y directorio 'backend/'"
        echo "5. Agrega un servicio MySQL"
        echo "6. Configura las variables de entorno"
        echo ""
        echo "📖 Ver guía completa: DEPLOY.md"
        ;;
        
    2)
        echo ""
        echo "📦 Preparando Frontend..."
        cd frontend
        
        # Verificar build funciona
        echo "🔨 Probando build local..."
        npm run build
        
        if [ $? -eq 0 ]; then
            echo "✅ Build exitoso"
            echo ""
            echo "Siguientes pasos:"
            echo "1. Ve a https://vercel.com"
            echo "2. Importa tu repositorio de GitHub"
            echo "3. Framework Preset: Other"
            echo "4. Root Directory: frontend/"
            echo "5. Build Command: npm run build"
            echo "6. Output Directory: dist/frontend"
            echo ""
            echo "📖 Ver guía completa: DEPLOY.md"
        else
            echo "❌ Build falló. Corrige los errores antes de deployar"
        fi
        ;;
        
    3)
        echo ""
        echo "🔍 Verificando configuración..."
        echo ""
        
        # Backend
        echo "Backend:"
        if [ -f "backend/Procfile" ]; then
            echo "  ✅ Procfile"
        else
            echo "  ❌ Procfile"
        fi
        
        if [ -f "backend/railway.json" ]; then
            echo "  ✅ railway.json"
        else
            echo "  ❌ railway.json"
        fi
        
        if [ -f "backend/.dockerignore" ]; then
            echo "  ✅ .dockerignore"
        else
            echo "  ❌ .dockerignore"
        fi
        
        # Frontend
        echo ""
        echo "Frontend:"
        if [ -f "frontend/vercel.json" ]; then
            echo "  ✅ vercel.json"
        else
            echo "  ❌ vercel.json"
        fi
        
        if [ -f "frontend/.vercelignore" ]; then
            echo "  ✅ .vercelignore"
        else
            echo "  ❌ .vercelignore"
        fi
        
        # Documentación
        echo ""
        echo "Documentación:"
        if [ -f "DEPLOY.md" ]; then
            echo "  ✅ DEPLOY.md"
        else
            echo "  ❌ DEPLOY.md"
        fi
        
        if [ -f "TESTING.md" ]; then
            echo "  ✅ TESTING.md"
        else
            echo "  ❌ TESTING.md"
        fi
        
        echo ""
        echo "✅ Verificación completada"
        ;;
        
    4)
        echo ""
        echo "📖 Abriendo guía de deploy..."
        if command -v code &> /dev/null; then
            code DEPLOY.md
        else
            cat DEPLOY.md
        fi
        ;;
        
    *)
        echo "❌ Opción inválida"
        exit 1
        ;;
esac
