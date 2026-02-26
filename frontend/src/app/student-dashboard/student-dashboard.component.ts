import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { StudentService, DiagnosticoResponse, CarreraRecomendada } from '../services/student.service';

interface Mensaje {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

@Component({
  selector: 'app-student-dashboard',
  templateUrl: './student-dashboard.component.html',
  styleUrls: ['./student-dashboard.component.css']
})
export class StudentDashboardComponent implements OnInit {
  @ViewChild('chatContainer') chatContainer!: ElementRef;

  // Estado del chat
  mensajes: Mensaje[] = [];
  mensajeInput = '';
  loading = false;
  error: string | null = null;
  conversacionId?: number;
  
  // Progreso del diagnóstico
  pasoActual = 1;
  pasosTotales = 8;
  progreso = 0;
  diagnosticoCompletado = false;

  // Recomendaciones
  recomendaciones: CarreraRecomendada[] = [];

  // Vista activa
  vistaActiva: 'chat' | 'recomendaciones' | 'carreras' = 'chat';

  constructor(private studentService: StudentService) {}

  ngOnInit(): void {
    // Mensaje inicial de bienvenida
    this.mensajes.push({
      role: 'assistant',
      content: `¡Hola! Soy tu orientador vocacional virtual. 🎯

Voy a ayudarte a descubrir tu perfil profesional ideal a través de una conversación de 8 pasos. Haremos preguntas sobre tus intereses, valores, habilidades y sueños.

No hay respuestas correctas o incorrectas. Sé honesto contigo mismo y responderé en base a lo que me cuentes.

¿Empezamos? Cuéntame un poco sobre ti: ¿qué te gusta hacer en tu tiempo libre? 🌟`,
      timestamp: new Date()
    });
  }

  enviarMensaje(): void {
    const mensaje = this.mensajeInput.trim();
    if (!mensaje || this.loading) return;

    this.loading = true;
    this.error = null;
    this.mensajeInput = '';

    // Agregar mensaje del usuario
    this.mensajes.push({
      role: 'user',
      content: mensaje,
      timestamp: new Date()
    });

    this.scrollToBottom();

    // Enviar al servidor
    this.studentService.enviarMensajeDiagnostico(mensaje, this.conversacionId).subscribe({
      next: (response: DiagnosticoResponse) => {
        // Agregar respuesta del asistente
        this.mensajes.push({
          role: 'assistant',
          content: response.respuesta,
          timestamp: new Date()
        });

        // Actualizar estado
        this.conversacionId = response.conversacion_id;
        this.pasoActual = response.paso_actual;
        this.pasosTotales = response.pasos_totales;
        this.progreso = response.progreso;

        // Si hay recomendaciones, guardarlas
        if (response.recomendaciones) {
          this.recomendaciones = response.recomendaciones;
          this.diagnosticoCompletado = true;
        }

        this.loading = false;
        this.scrollToBottom();
      },
      error: (err) => {
        this.error = 'Error al enviar mensaje. Intenta de nuevo.';
        this.loading = false;
      }
    });
  }

  onEnterPress(event: KeyboardEvent): void {
    if (!event.shiftKey) {
      event.preventDefault();
      this.enviarMensaje();
    }
  }

  scrollToBottom(): void {
    setTimeout(() => {
      if (this.chatContainer) {
        this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
      }
    }, 100);
  }

  verRecomendaciones(): void {
    this.vistaActiva = 'recomendaciones';
  }

  verChat(): void {
    this.vistaActiva = 'chat';
  }

  explorarCarreras(): void {
    this.vistaActiva = 'carreras';
  }

  reiniciarDiagnostico(): void {
    if (confirm('¿Quieres empezar el diagnóstico de nuevo? Se perderá tu progreso actual.')) {
      this.mensajes = [];
      this.conversacionId = undefined;
      this.pasoActual = 1;
      this.progreso = 0;
      this.diagnosticoCompletado = false;
      this.recomendaciones = [];
      this.vistaActiva = 'chat';
      this.ngOnInit();
    }
  }

  getProgresoColor(): string {
    if (this.progreso < 30) return 'bg-info';
    if (this.progreso < 60) return 'bg-warning';
    if (this.progreso < 100) return 'bg-success';
    return 'bg-success';
  }

  formatMessage(content: string): string {
    // Convertir markdown simple a HTML
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }
}
