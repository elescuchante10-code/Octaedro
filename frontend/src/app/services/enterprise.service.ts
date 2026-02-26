import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface Mensaje {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  fuentes?: Fuente[];
}

export interface Fuente {
  documento_id: number;
  chunk_id: string;
  preview: string;
  score: number;
}

export interface Visualizacion {
  tipo: 'pie' | 'bar' | 'line' | 'heatmap' | 'summary';
  titulo: string;
  descripcion: string;
}

export interface ChatResponse {
  success: boolean;
  conversacion_id: number;
  respuesta: string;
  fuentes: Fuente[];
  visualizaciones_sugeridas: Visualizacion[];
  tokens_usados?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  modelo: string;
}

export interface Conversacion {
  id: number;
  titulo: string;
  fecha_inicio: string;
  fecha_ultimo_mensaje?: string;
  estado: 'activa' | 'archivada' | 'eliminada';
  total_mensajes: number;
  mensajes?: Mensaje[];
}

export interface SearchResult {
  id: string;
  documento_id: number;
  preview: string;
  score: number;
  metadata?: any;
}

@Injectable({
  providedIn: 'root'
})
export class EnterpriseService {
  private apiUrl = `${environment.apiUrl}/enterprise`;

  constructor(private http: HttpClient) {}

  /**
   * Envía un mensaje al chat RAG
   */
  sendMessage(mensaje: string, conversacionId?: number, documentoId?: number): Observable<ChatResponse> {
    const body: any = { mensaje };
    if (conversacionId) body.conversacion_id = conversacionId;
    if (documentoId) body.documento_id = documentoId;

    return this.http.post<ChatResponse>(`${this.apiUrl}/chat`, body)
      .pipe(catchError(this.handleError));
  }

  /**
   * Lista las conversaciones del usuario
   */
  getConversaciones(limit: number = 10, offset: number = 0): Observable<{ success: boolean; data: Conversacion[]; total: number }> {
    return this.http.get<{ success: boolean; data: Conversacion[]; total: number }>(
      `${this.apiUrl}/conversations`,
      { params: { limit: limit.toString(), offset: offset.toString() } }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Obtiene una conversación específica
   */
  getConversacion(id: number): Observable<{ success: boolean; conversacion: Conversacion }> {
    return this.http.get<{ success: boolean; conversacion: Conversacion }>(`${this.apiUrl}/conversations/${id}`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Genera un resumen ejecutivo de la conversación
   */
  generateSummary(id: number): Observable<{ success: boolean; resumen: string }> {
    return this.http.post<{ success: boolean; resumen: string }>(`${this.apiUrl}/conversations/${id}/summary`, {})
      .pipe(catchError(this.handleError));
  }

  /**
   * Búsqueda semántica directa
   */
  search(query: string, limit: number = 5, documentoId?: number): Observable<{ success: boolean; query: string; resultados: SearchResult[] }> {
    let params: any = { query, limit: limit.toString() };
    if (documentoId) params.documento_id = documentoId.toString();

    return this.http.get<{ success: boolean; query: string; resultados: SearchResult[] }>(
      `${this.apiUrl}/search`,
      { params }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Formatea la fecha relativa
   */
  formatRelativeDate(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Ahora';
    if (minutes < 60) return `Hace ${minutes} min`;
    if (hours < 24) return `Hace ${hours} h`;
    if (days === 1) return 'Ayer';
    if (days < 7) return `Hace ${days} días`;
    
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }

  /**
   * Detecta si hay código en la respuesta
   */
  hasCodeBlock(text: string): boolean {
    return text.includes('```');
  }

  private handleError(error: any): Observable<never> {
    console.error('Error en EnterpriseService:', error);
    return throwError(() => error);
  }
}
