/**
 * Servicio de Carreras y Universidades
 * Gestiona el catálogo de carreras, universidades y sus relaciones
 */

const database = require('../config/database');

class CarreraService {
  /**
   * Lista todas las carreras con filtros opcionales
   */
  async listarCarreras(filtros = {}) {
    let whereClause = 'WHERE activa = TRUE';
    const params = [];

    if (filtros.area) {
      whereClause += ' AND area_conocimiento = ?';
      params.push(filtros.area);
    }

    if (filtros.holland) {
      whereClause += ' AND (perfil_holland_primario = ? OR perfil_holland_secundario = ?)';
      params.push(filtros.holland, filtros.holland);
    }

    if (filtros.demanda) {
      whereClause += ' AND demanda_futura = ?';
      params.push(filtros.demanda);
    }

    if (filtros.busqueda) {
      whereClause += ' AND (nombre LIKE ? OR descripcion LIKE ?)';
      params.push(`%${filtros.busqueda}%`, `%${filtros.busqueda}%`);
    }

    const carreras = await database.query(
      `SELECT * FROM carreras ${whereClause} ORDER BY nombre`,
      params
    );

    return carreras;
  }

  /**
   * Obtiene una carrera específica
   */
  async getCarrera(id) {
    const carrera = await database.queryOne(
      'SELECT * FROM carreras WHERE id = ? AND activa = TRUE',
      [id]
    );

    if (!carrera) {
      throw new Error('Carrera no encontrada');
    }

    // Obtener universidades donde se ofrece
    const universidades = await database.query(
      `SELECT u.*, cu.*
       FROM carrera_universidad cu
       JOIN universidades u ON cu.id_universidad = u.id
       WHERE cu.id_carrera = ? AND cu.activo = TRUE`,
      [id]
    );

    return { ...carrera, universidades };
  }

  /**
   * Busca carreras por compatibilidad con perfil Holland
   */
  async buscarPorPerfilHolland(perfil) {
    const { dominante, secundario } = perfil;

    // Puntuar carreras según coincidencia
    const carreras = await database.query(
      `SELECT *,
        CASE 
          WHEN perfil_holland_primario = ? THEN 100
          WHEN perfil_holland_secundario = ? THEN 80
          WHEN perfil_holland_primario = ? THEN 60
          WHEN perfil_holland_secundario = ? THEN 40
          ELSE 0
        END as score
       FROM carreras
       WHERE activa = TRUE
       ORDER BY score DESC, nombre
       LIMIT 10`,
      [dominante, dominante, secundario, secundario]
    );

    return carreras.filter(c => c.score > 0);
  }

  /**
   * Lista universidades con filtros
   */
  async listarUniversidades(filtros = {}) {
    let whereClause = '';
    const params = [];

    if (filtros.ciudad) {
      whereClause += ' AND ciudad = ?';
      params.push(filtros.ciudad);
    }

    if (filtros.tipo) {
      whereClause += ' AND tipo = ?';
      params.push(filtros.tipo);
    }

    const universidades = await database.query(
      `SELECT * FROM universidades WHERE 1=1 ${whereClause} ORDER BY nombre`,
      params
    );

    return universidades;
  }

  /**
   * Obtiene opciones de filtro disponibles
   */
  async getFiltrosDisponibles() {
    const [areas, ciudades, tipos] = await Promise.all([
      database.query('SELECT DISTINCT area_conocimiento as value, area_conocimiento as label FROM carreras WHERE activa = TRUE ORDER BY area_conocimiento'),
      database.query('SELECT DISTINCT ciudad as value, ciudad as label FROM universidades ORDER BY ciudad'),
      database.query('SELECT DISTINCT tipo as value, tipo as label FROM universidades')
    ]);

    return {
      areas: [{ value: '', label: 'Todas' }, ...areas],
      ciudades: [{ value: '', label: 'Todas' }, ...ciudades],
      tipos_universidad: [{ value: '', label: 'Todos' }, ...tipos],
      perfiles_holland: [
        { value: 'R', label: 'Realista (R)', desc: 'Práctico, manual, concreto' },
        { value: 'I', label: 'Investigador (I)', desc: 'Analítico, científico, observador' },
        { value: 'A', label: 'Artístico (A)', desc: 'Creativo, expresivo, original' },
        { value: 'S', label: 'Social (S)', desc: 'Cooperativo, asistente, comprensivo' },
        { value: 'E', label: 'Emprendedor (E)', desc: 'Directivo, persuasivo, organizador' },
        { value: 'C', label: 'Convencional (C)', desc: 'Organizado, detallista, eficiente' }
      ]
    };
  }

  /**
   * Calcula el ROI educativo de una carrera
   */
  async calcularROI(carreraId) {
    const carrera = await this.getCarrera(carreraId);
    
    if (!carrera.salario_promedio_inicial || !carrera.valor_total_estimado) {
      return null;
    }

    const inversion = carrera.valor_total_estimado;
    const salarioAnualInicial = carrera.salario_promedio_inicial * 12;
    const salarioAnual5Anos = carrera.salario_promedio_5_anos * 12;
    
    // ROI simplificado: cuántos años para recuperar inversión
    const anosRecuperacion = inversion / salarioAnualInicial;
    
    // ROI a 5 años
    const ganancia5Anos = (salarioAnualInicial + salarioAnual5Anos) * 2.5; // promedio
    const roi5Anos = ((ganancia5Anos - inversion) / inversion) * 100;

    return {
      inversion_total: inversion,
      salario_anual_inicial: salarioAnualInicial,
      salario_anual_5_anos: salarioAnual5Anos,
      anos_recuperacion_inversion: anosRecuperacion.toFixed(1),
      roi_5_anos: roi5Anos.toFixed(0) + '%'
    };
  }
}

module.exports = new CarreraService();
