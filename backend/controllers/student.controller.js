/**
 * Controller para Dashboard de Estudiantes
 * Gestiona el diagnóstico vocacional y orientación
 */

const database = require('../config/database');
const LLMFactory = require('../services/llm/llm-factory');
const carreraService = require('../services/carrera.service');

class StudentController {
  constructor() {
    this.llm = LLMFactory.create();
  }

  /**
   * Chat de diagnóstico vocacional
   * Paso a paso: extrae perfil Holland, proyecto de vida, valores, etc.
   */
  async diagnosticoChat(req, res) {
    try {
      const { mensaje, conversacion_id } = req.body;
      const userId = req.user?.id;

      if (!mensaje) {
        return res.status(400).json({ error: 'Mensaje requerido' });
      }

      // Obtener o crear conversación de diagnóstico
      let conversacion;
      
      if (conversacion_id) {
        conversacion = await database.queryOne(
          'SELECT * FROM conversaciones_diagnostico WHERE id = ? AND id_user = ?',
          [conversacion_id, userId]
        );
      }

      if (!conversacion) {
        // Crear nueva conversación
        const result = await database.insert(
          `INSERT INTO conversaciones_diagnostico (id_user, mensajes, paso_actual, pasos_totales)
           VALUES (?, ?, 1, 8)`,
          [userId, '[]']
        );
        
        conversacion = {
          id: result.insertId,
          mensajes: '[]',
          paso_actual: 1,
          estado: 'en_progreso'
        };
      }

      const mensajes = JSON.parse(conversacion.mensajes || '[]');
      
      // Agregar mensaje del usuario
      mensajes.push({
        role: 'user',
        content: mensaje,
        timestamp: new Date().toISOString()
      });

      // Preparar prompt según el paso actual
      const systemPrompt = this.getPromptPorPaso(conversacion.paso_actual);

      // Llamar a LLM
      const messages = [
        { role: 'system', content: systemPrompt },
        ...mensajes.slice(-8).map(m => ({ role: m.role, content: m.content }))
      ];

      const respuesta = await this.llm.chat(messages, {
        temperature: 0.8,
        max_tokens: 1500
      });

      // Agregar respuesta
      mensajes.push({
        role: 'assistant',
        content: respuesta.content,
        timestamp: new Date().toISOString()
      });

      // Intentar extraer datos estructurados si estamos en pasos avanzados
      let datosExtraidos = null;
      if (conversacion.paso_actual >= 3) {
        datosExtraidos = await this.extraerDatosPerfil(mensajes);
      }

      // Avanzar al siguiente paso si es apropiado
      let nuevoPaso = conversacion.paso_actual;
      if (this.debeAvanzarPaso(respuesta.content)) {
        nuevoPaso = Math.min(conversacion.paso_actual + 1, 8);
      }

      // Guardar conversación
      await database.update(
        `UPDATE conversaciones_diagnostico 
         SET mensajes = ?, paso_actual = ?, datos_extraidos = ?
         WHERE id = ?`,
        [
          JSON.stringify(mensajes),
          nuevoPaso,
          datosExtraidos ? JSON.stringify(datosExtraidos) : conversacion.datos_extraidos,
          conversacion.id
        ]
      );

      // Si completamos todos los pasos, generar recomendaciones
      let recomendaciones = null;
      if (nuevoPaso === 8 && conversacion.paso_actual === 7) {
        recomendaciones = await this.generarRecomendaciones(conversacion.id);
      }

      res.json({
        success: true,
        conversacion_id: conversacion.id,
        paso_actual: nuevoPaso,
        pasos_totales: 8,
        respuesta: respuesta.content,
        progreso: Math.round((nuevoPaso / 8) * 100),
        recomendaciones
      });

    } catch (error) {
      console.error('Error en diagnóstico:', error);
      res.status(500).json({
        error: 'Error procesando mensaje',
        message: error.message
      });
    }
  }

  /**
   * Retorna el prompt del sistema según el paso actual
   */
  getPromptPorPaso(paso) {
    const prompts = {
      1: `Eres un orientador vocacional experto y empático. Este es el PASO 1 de 8 del diagnóstico vocacional.

TU OBJETIVO: Conocer al estudiante, sus intereses generales y su contexto actual.

INSTRUCCIONES:
- Preséntate como su orientador vocacional
- Pregunta sobre sus intereses, qué le gusta hacer, sus hobbies
- Pregunta sobre su situación actual (grado, edad, ciudad)
- Sé conversacional y amigable
- NO pidas toda la información de golpe, ve paso a paso
- Cuando tengas suficiente información, indica que podemos pasar al siguiente paso`,

      2: `Eres un orientador vocacional. PASO 2 de 8: Exploración de actividades.

TU OBJETIVO: Entender qué actividades disfruta hacer el estudiante y cuáles no.

INSTRUCCIONES:
- Pregunta sobre actividades que disfruta hacer (trabajo, estudio, ocio)
- Pregunta sobre actividades que NO le gustan o le resultan difíciles
- Intenta detectar patrones (trabajo manual, análisis, interacción social, creatividad)
- Relaciona con el perfil de Holland (R-I-A-S-E-C) pero NO expliques esto todavía
- Cuando tengas suficiente información, indica que podemos pasar al siguiente paso`,

      3: `Eres un orientador vocacional. PASO 3 de 8: Proyecto de vida.

TU OBJETIVO: Entender la visión de futuro del estudiante.

INSTRUCCIONES:
- Pregunta sobre su misión de vida (qué quiere lograr, su propósito)
- Pregunta sobre su visión a 10 años (dónde se ve, cómo quiere vivir)
- Pregunta sobre metas concretas a corto y mediano plazo
- Escucha activamente y haz preguntas de seguimiento
- Cuando tengas suficiente información, indica que podemos pasar al siguiente paso`,

      4: `Eres un orientador vocacional. PASO 4 de 8: Valores personales.

TU OBJETIVO: Identificar qué valores son más importantes para el estudiante.

INSTRUCCIONES:
- Explora valores: ayudar a otros, creatividad, estabilidad, dinero, reconocimiento, autonomía, seguridad, innovación
- Pregunta sobre dilemas: ¿prefiere trabajo seguro pero rutinario vs arriesgado pero emocionante?
- Pregunta sobre qué no estaría dispuesto a sacrificar
- Intenta identificar sus top 3 valores
- Cuando tengas suficiente información, indica que podemos pasar al siguiente paso`,

      5: `Eres un orientador vocacional. PASO 5 de 8: Habilidades y fortalezas.

TU OBJETIVO: Identificar habilidades blandas y fortalezas del estudiante.

INSTRUCCIONES:
- Pregunta sobre qué tareas le resultan fáciles
- Pregunta sobre qué habilidades destacan según otros (familia, amigos, profesores)
- Explora: comunicación, liderazgo, análisis, creatividad, organización, empatía, resolución de problemas
- Pregunta sobre debilidades también (importante ser realista)
- Cuando tengas suficiente información, indica que podemos pasar al siguiente paso`,

      6: `Eres un orientador vocacional. PASO 6 de 8: Preferencias de trabajo.

TU OBJETIVO: Entender el ambiente de trabajo ideal del estudiante.

INSTRUCCIONES:
- Pregunta sobre preferencia: trabajar solo vs en equipo
- Pregunta sobre: trabajar con datos/ideas vs personas
- Pregunta sobre: estructura/rutina vs variedad/cambio
- Pregunta sobre: estabilidad vs riesgo/emprendimiento
- Pregunta sobre: independencia vs guía/supervisión
- Cuando tengas suficiente información, indica que podemos pasar al siguiente paso`,

      7: `Eres un orientador vocacional. PASO 7 de 8: Restricciones y consideraciones prácticas.

TU OBJETIVO: Entender limitaciones y factores prácticos.

INSTRUCCIONES:
- Pregunta sobre restricciones presupuestarias (capacidad de pago universidad)
- Pregunta sobre ubicación geográfica (dónde puede/prefiere estudiar)
- Pregunta sobre restricciones familiares o personales
- Pregunta sobre puntaje ICFES o expectativas académicas
- Cuando tengas suficiente información, indica que podemos pasar al siguiente paso`,

      8: `Eres un orientador vocacional. PASO 8 de 8: Síntesis y recomendaciones.

TU OBJETIVO: Presentar un perfil completo y recomendaciones de carreras.

INSTRUCCIONES:
- Resume el perfil del estudiante: tipo Holland dominante, valores principales, fortalezas
- Presenta 3-5 carreras que hagan match con su perfil
- Para cada carrera explica POR QUÉ es adecuada según su perfil
- Presenta los datos objetivos: salario, demanda, universidades
- Ofrece próximos pasos concretos
- Cierra de manera motivadora`
    };

    return prompts[paso] || prompts[1];
  }

  /**
   * Determina si debe avanzar al siguiente paso
   */
  debeAvanzarPaso(respuesta) {
    const indicadores = [
      'siguiente paso',
      'continuemos',
      'avancemos',
      'paso siguiente',
      'próximo paso'
    ];
    return indicadores.some(ind => respuesta.toLowerCase().includes(ind));
  }

  /**
   * Extrae datos estructurados del perfil desde los mensajes
   */
  async extraerDatosPerfil(mensajes) {
    const textoConversacion = mensajes
      .map(m => `${m.role}: ${m.content}`)
      .join('\n\n');

    const schema = {
      perfil_holland: {
        realista: "number (1-10)",
        investigador: "number (1-10)",
        artistico: "number (1-10)",
        social: "number (1-10)",
        emprendedor: "number (1-10)",
        convencional: "number (1-10)",
        dominante: "string (R|I|A|S|E|C)"
      },
      proyecto_vida: {
        mision: "string",
        vision_10_anos: "string",
        metas_corto_plazo: ["string"]
      },
      valores: {
        top_3: ["string"]
      },
      habilidades_blandas: {
        fortalezas: ["string"],
        debilidades: ["string"]
      },
      preferencias_trabajo: {
        solo_vs_equipo: "string",
        datos_vs_personas: "string",
        rutina_vs_variedad: "string",
        estabilidad_vs_riesgo: "string"
      },
      restricciones: {
        presupuesto: "string",
        ubicacion: "string"
      }
    };

    const prompt = `Analiza esta conversación de orientación vocacional y extrae los datos estructurados.

CONVERSACIÓN:
${textoConversacion}

Extrae la información en este formato JSON exacto:
${JSON.stringify(schema, null, 2)}`;

    try {
      const response = await this.llm.chatWithJSON([
        { role: 'system', content: 'Eres un analizador de perfiles vocacionales. Extrae datos estructurados de conversaciones.' },
        { role: 'user', content: prompt }
      ]);
      
      return response;
    } catch (e) {
      console.error('Error extrayendo datos:', e);
      return null;
    }
  }

  /**
   * Genera recomendaciones de carreras basadas en el perfil
   */
  async generarRecomendaciones(conversacionId) {
    const conversacion = await database.queryOne(
      'SELECT datos_extraidos FROM conversaciones_diagnostico WHERE id = ?',
      [conversacionId]
    );

    if (!conversacion?.datos_extraidos) {
      return null;
    }

    const datos = JSON.parse(conversacion.datos_extraidos);
    const perfilHolland = datos.perfil_holland;

    if (!perfilHolland?.dominante) {
      return null;
    }

    // Buscar carreras compatibles
    const carreras = await carreraService.buscarPorPerfilHolland({
      dominante: perfilHolland.dominante,
      secundario: this.getSegundoMayor(perfilHolland)
    });

    // Calcular score de match
    const recomendaciones = carreras.map(c => ({
      ...c,
      match_score: c.score,
      match_razones: this.generarRazonesMatch(c, datos)
    }));

    return recomendaciones;
  }

  getSegundoMayor(perfil) {
    const valores = ['R', 'I', 'A', 'S', 'E', 'C'];
    let segundo = 'R';
    let max = 0;
    
    const campos = {
      'R': 'realista',
      'I': 'investigador',
      'A': 'artistico',
      'S': 'social',
      'E': 'emprendedor',
      'C': 'convencional'
    };

    valores.forEach(v => {
      if (v !== perfil.dominante && perfil[campos[v]] > max) {
        max = perfil[campos[v]];
        segundo = v;
      }
    });

    return segundo;
  }

  generarRazonesMatch(carrera, datos) {
    const razones = [];
    
    if (carrera.perfil_holland_primario === datos.perfil_holland?.dominante) {
      razones.push('Tu perfil Holland dominante coincide perfectamente');
    }
    
    if (datos.valores?.top_3?.some(v => carrera.descripcion?.toLowerCase().includes(v.toLowerCase()))) {
      razones.push('Se alinea con tus valores principales');
    }

    return razones;
  }

  /**
   * Obtiene filtros disponibles
   */
  async getFiltros(req, res) {
    try {
      const filtros = await carreraService.getFiltrosDisponibles();
      res.json({ success: true, filtros });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Lista carreras
   */
  async listarCarreras(req, res) {
    try {
      const carreras = await carreraService.listarCarreras(req.query);
      res.json({ success: true, data: carreras });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Obtiene detalle de una carrera
   */
  async getCarrera(req, res) {
    try {
      const carrera = await carreraService.getCarrera(req.params.id);
      
      // Calcular ROI
      const roi = await carreraService.calcularROI(req.params.id);
      
      res.json({ 
        success: true, 
        data: { ...carrera, roi }
      });
    } catch (error) {
      res.status(404).json({ error: error.message });
    }
  }
}

module.exports = new StudentController();
