import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface DiagnosticoResponse {
  success: boolean;
  conversacion_id: number;
  paso_actual: number;
  pasos_totales: number;
  respuesta: string;
  progreso: number;
  recomendaciones?: CarreraRecomendada[];
}

export interface Carrera {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  area_conocimiento: string;
  perfil_holland_primario: string;
  perfil_holland_secundario: string;
  salario_promedio_inicial: number;
  salario_promedio_5_anos: number;
  demanda_futura: string;
  riesgo_automatizacion: number;
}

export interface CarreraRecomendada extends Carrera {
  match_score: number;
  match_razones: string[];
}

export interface FiltrosDisponibles {
  areas: { value: string; label: string }[];
  ciudades: { value: string; label: string }[];
  tipos_universidad: { value: string; label: string }[];
  perfiles_holland: { value: string; label: string; desc: string }[];
}

@Injectable({
  providedIn: 'root'
})
export class StudentService {
  private apiUrl = `${environment.apiUrl}/student`;

  constructor(private http: HttpClient) {}

  /**
   * Envía mensaje al chat de diagnóstico
   */
  enviarMensajeDiagnostico(mensaje: string, conversacionId?: number): Observable<DiagnosticoResponse> {
    const body: any = { mensaje };
    if (conversacionId) body.conversacion_id = conversacionId;
    
    return this.http.post<DiagnosticoResponse>(`${this.apiUrl}/diagnostico/chat`, body)
      .pipe(catchError(this.handleError));
  }

  /**
   * Lista carreras con filtros
   */
  listarCarreras(filtros?: any): Observable<{ success: boolean; data: Carrera[] }> {
    return this.http.get<{ success: boolean; data: Carrera[] }>(
      `${this.apiUrl}/carreras`,
      { params: filtros }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Obtiene detalle de una carrera
   */
  getCarrera(id: number): Observable<{ success: boolean; data: Carrera & { roi?: any; universidades?: any[] } }> {
    return this.http.get<{ success: boolean; data: Carrera & { roi?: any; universidades?: any[] } }>(
      `${this.apiUrl}/carreras/${id}`
    ).pipe(catchError(this.handleError));
  }

  /**
   * Obtiene filtros disponibles
   */
  getFiltros(): Observable<{ success: boolean; filtros: FiltrosDisponibles }> {
    return this.http.get<{ success: boolean; filtros: FiltrosDisponibles }>(`${this.apiUrl}/filtros`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Formatea demanda futura
   */
  formatDemanda(demanda: string): { label: string; color: string } {
    const map: { [key: string]: { label: string; color: string } } = {
      'muy_alta': { label: 'Muy Alta', color: 'success' },
      'alta': { label: 'Alta', color: 'info' },
      'media': { label: 'Media', color: 'warning' },
      'baja': { label: 'Baja', color: 'secondary' },
      'muy_baja': { label: 'Muy Baja', color: 'danger' }
    };
    return map[demanda] || { label: demanda, color: 'secondary' };
  }

  /**
   * Traduce código Holland
   */
  getHollandLabel(codigo: string): string {
    const map: { [key: string]: string } = {
      'R': 'Realista',
      'I': 'Investigador',
      'A': 'Artístico',
      'S': 'Social',
      'E': 'Emprendedor',
      'C': 'Convencional'
    };
    return map[codigo] || codigo;
  }

  /**
   * Formatea salario
   */
  formatSalario(valor: number): string {
    if (!valor) return 'No disponible';
    return '$' + valor.toLocaleString('es-CO') + ' COP/mes';
  }

  private handleError(error: any): Observable<never> {
    console.error('Error en StudentService:', error);
    return throwError(() => error);
  }
}
