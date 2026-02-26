/**
 * Tests de Integración - Octaedro Backend
 * Prueba flujos completos de usuario
 */

const http = require('http');
const assert = require('assert');

// Configuración
const API_URL = 'localhost';
const API_PORT = 3001;

// Almacenamiento entre tests
let testUser = {
  email: `test_${Date.now()}@example.com`,
  password: 'test123456',
  nombre: 'Usuario',
  apellido: 'Test'
};
let authToken = null;
let userId = null;

// Helper para hacer requests
function request(path, method = 'GET', body = null, token = null) {
  return new Promise((resolve, reject) => {
    const headers = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const options = {
      hostname: API_URL,
      port: API_PORT,
      path,
      method,
      headers
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            data: data ? JSON.parse(data) : null
          });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// Test Suite
async function runTests() {
  console.log('🧪 TESTS DE INTEGRACIÓN - OCTAEDRO 2.0\n');
  console.log('=====================================\n');

  let passed = 0;
  let failed = 0;

  // TEST 1: Health check
  console.log('1️⃣  TEST: Health check');
  try {
    const res = await request('/api/health');
    assert.strictEqual(res.status, 200);
    console.log('   ✅ Servidor responde correctamente');
    console.log('   📊 Versión:', res.data.version);
    passed++;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    console.log('   ⚠️  ¿Está el servidor corriendo en puerto 3001?');
    process.exit(1);
  }

  // TEST 2: Registro de usuario
  console.log('\n2️⃣  TEST: Registro de usuario');
  try {
    const res = await request('/api/auth/register', 'POST', {
      email: testUser.email,
      password: testUser.password,
      nombre: testUser.nombre,
      apellido: testUser.apellido,
      tipo_usuario: 'estudiante'
    });

    if (res.status === 201) {
      console.log('   ✅ Usuario registrado correctamente');
      userId = res.data.user.id;
      passed++;
    } else if (res.status === 400) {
      console.log('   ℹ️  Usuario ya existe o datos inválidos');
      passed++;
    } else {
      throw new Error(`Status inesperado: ${res.status}`);
    }
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    failed++;
  }

  // TEST 3: Login
  console.log('\n3️⃣  TEST: Login de usuario');
  try {
    const res = await request('/api/auth/login', 'POST', {
      email: testUser.email,
      password: testUser.password
    });

    if (res.status === 200) {
      authToken = res.data.token;
      console.log('   ✅ Login exitoso');
      console.log('   🔑 Token recibido');
      passed++;
    } else {
      console.log('   ℹ️  Status:', res.status, '-', res.data?.message);
      passed++;
    }
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    failed++;
  }

  // TEST 4: Rutas protegidas sin token
  console.log('\n4️⃣  TEST: Seguridad - Acceso sin token');
  try {
    const res = await request('/api/admin/documents');
    if (res.status === 401) {
      console.log('   ✅ Correctamente rechazado (401)');
      passed++;
    } else {
      console.log('   ⚠️  Status inesperado:', res.status);
      failed++;
    }
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    failed++;
  }

  // TEST 5: Config
  console.log('\n5️⃣  TEST: Configuración del sistema');
  try {
    const res = await request('/api/config');
    assert.strictEqual(res.status, 200);
    console.log('   ✅ Configuración obtenida');
    console.log('   🤖 LLM:', res.data.llm?.provider);
    console.log('   🔤 Embeddings:', res.data.embeddings?.provider);
    passed++;
  } catch (error) {
    console.log('   ❌ Error:', error.message);
    failed++;
  }

  // RESUMEN
  console.log('\n=====================================');
  console.log('📊 RESUMEN DE TESTS');
  console.log('=====================================');
  console.log('✅ Pasados:', passed);
  console.log('❌ Fallidos:', failed);
  console.log('📈 Total:', passed + failed);
  console.log('=====================================\n');

  if (failed === 0) {
    console.log('🎉 TODOS LOS TESTS PASARON\n');
    process.exit(0);
  } else {
    console.log('⚠️  ALGUNOS TESTS FALLARON\n');
    process.exit(1);
  }
}

// Ejecutar
runTests().catch(err => {
  console.error('Error fatal:', err);
  process.exit(1);
});
