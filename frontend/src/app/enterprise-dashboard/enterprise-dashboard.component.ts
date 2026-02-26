import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { EnterpriseService, Mensaje, Conversacion, Visualizacion, Fuente } from '../services/enterprise.service';

@Component({
  selector: 'app-enterprise-dashboard',
  templateUrl: './enterprise-dashboard.component.html',
  styleUrls: ['./enterprise-dashboard.component.css']
})
export class EnterpriseDashboardComponent implements OnInit {
  @ViewChild('chatContainer') chatContainer!: ElementRef;
  @ViewChild('messageInput') messageInput!: ElementRef;

  conversaciones: Conversacion[] = [];
  conversacionActual: Conversacion | null = null;
  mensajes: Mensaje[] = [];
  mensajeInput = '';
  loading = false;
  error: string | null = null;

  // Sidebar state
  sidebarOpen = true;

  // Sugerencias iniciales
  sugerencias = [
    '¿Qué carreras tienen mayor riesgo de ser reemplazadas por IA?',
    '¿Cuáles son las habilidades más demandadas para 2025?',
    'Compara el salario inicial de ingeniería vs medicina',
    '¿Qué sectores tendrán más crecimiento en los próximos 5 años?',
    'Análisis de automatización por industria'
  ];

  constructor(private enterpriseService: EnterpriseService) {}

  ngOnInit(): void {
    this.cargarConversaciones();
  }

  cargarConversaciones(): void {
    this.enterpriseService.getConversaciones(20).subscribe({
      next: (response) => {
        this.conversaciones = response.data;
        // Si hay conversaciones, cargar la primera
        if (this.conversaciones.length > 0 && !this.conversacionActual) {
          this.seleccionarConversacion(this.conversaciones[0]);
        }
      },
      error: (err) => {
        console.error('Error cargando conversaciones:', err);
      }
    });
  }

  seleccionarConversacion(conv: Conversacion): void {
    this.conversacionActual = conv;
    this.cargarMensajes(conv.id);
  }

  cargarMensajes(conversacionId: number): void {
    this.loading = true;
    this.enterpriseService.getConversacion(conversacionId).subscribe({
      next: (response) => {
        this.mensajes = response.conversacion.mensajes || [];
        this.loading = false;
        this.scrollToBottom();
      },
      error: (err) => {
        this.error = 'Error cargando mensajes: ' + err.message;
        this.loading = false;
      }
    });
  }

  enviarMensaje(): void {
    const mensaje = this.mensajeInput.trim();
    if (!mensaje || this.loading) return;

    this.loading = true;
    this.error = null;
    this.mensajeInput = '';

    // Agregar mensaje del usuario inmediatamente
    this.mensajes.push({
      role: 'user',
      content: mensaje,
      timestamp: new Date().toISOString()
    });

    this.scrollToBottom();

    this.enterpriseService.sendMessage(
      mensaje, 
      this.conversacionActual?.id
    ).subscribe({
      next: (response) => {
        // Agregar respuesta del asistente
        this.mensajes.push({
          role: 'assistant',
          content: response.respuesta,
          timestamp: new Date().toISOString(),
          fuentes: response.fuentes
        });

        // Actualizar conversación actual
        if (!this.conversacionActual) {
          this.conversacionActual = {
            id: response.conversacion_id,
            titulo: mensaje.substring(0, 50) + '...',
            fecha_inicio: new Date().toISOString(),
            estado: 'activa',
            total_mensajes: 2
          };
          this.conversaciones.unshift(this.conversacionActual);
        } else {
          this.conversacionActual.total_mensajes = this.mensajes.length;
        }

        this.loading = false;
        this.scrollToBottom();
      },
      error: (err) => {
        this.error = 'Error: ' + err.message;
        this.loading = false;
      }
    });
  }

  nuevaConversacion(): void {
    this.conversacionActual = null;
    this.mensajes = [];
    this.error = null;
    this.messageInput?.nativeElement.focus();
  }

  usarSugerencia(sugerencia: string): void {
    this.mensajeInput = sugerencia;
    this.enviarMensaje();
  }

  generarResumen(): void {
    if (!this.conversacionActual) return;

    this.loading = true;
    this.enterpriseService.generateSummary(this.conversacionActual.id).subscribe({
      next: (response) => {
        this.mensajes.push({
          role: 'assistant',
          content: '**Resumen Ejecutivo:**\n\n' + response.resumen,
          timestamp: new Date().toISOString()
        });
        this.loading = false;
        this.scrollToBottom();
      },
      error: (err) => {
        this.error = 'Error generando resumen: ' + err.message;
        this.loading = false;
      }
    });
  }

  scrollToBottom(): void {
    setTimeout(() => {
      if (this.chatContainer) {
        const element = this.chatContainer.nativeElement;
        element.scrollTop = element.scrollHeight;
      }
    }, 100);
  }

  formatRelativeDate(dateString: string): string {
    return this.enterpriseService.formatRelativeDate(dateString);
  }

  formatMessage(content: string): string {
    // Convertir markdown simple a HTML
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre class="code-block"><code>$2</code></pre>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }

  hasFuentes(mensaje: Mensaje): boolean {
    return !!mensaje.fuentes && mensaje.fuentes.length > 0;
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  onEnterPress(event: KeyboardEvent): void {
    if (!event.shiftKey) {
      event.preventDefault();
      this.enviarMensaje();
    }
  }
}
