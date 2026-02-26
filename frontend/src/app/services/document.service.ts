import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface Documento {
  id: number;
  titulo: string;
  descripcion?: string;
  tipo: string;
  sector?: string;
  anio?: number;
  autor?: string;
  fuente?: string;
  archivo_url: string;
  archivo_original: string;
  archivo_size: number;
  estado_procesamiento: 'pendiente' | 'procesando' | 'completado' | 'error';
  error_mensaje?: string;
  chunk_count: number;
  paginas?: number;
  fecha_subida: string;
  subido_por_nombre?: string;
  metadata?: any;
}

export interface DocumentoUpload {
  titulo: string;
  descripcion?: string;
  tipo: string;
  sector?: string;
  anio?: number;
  autor?: string;
  fuente?: string;
  archivo: File;
}

export interface DocumentosResponse {
  success: boolean;
  data: Documento[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class DocumentService {
  private apiUrl = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) {}

  /**
   * Lista todos los documentos
   */
  getDocumentos(filtros?: any): Observable<DocumentosResponse> {
    let params: any = {};
    if (filtros?.estado) params.estado = filtros.estado;
    if (filtros?.tipo) params.tipo = filtros.tipo;
    if (filtros?.sector) params.sector = filtros.sector;
    if (filtros?.limit) params.limit = filtros.limit;
    if (filtros?.offset) params.offset = filtros.offset;

    return this.http.get<DocumentosResponse>(`${this.apiUrl}/documents`, { params })
      .pipe(catchError(this.handleError));
  }

  /**
   * Obtiene un documento específico
   */
  getDocumento(id: number): Observable<{ success: boolean; documento: Documento }> {
    return this.http.get<{ success: boolean; documento: Documento }>(`${this.apiUrl}/documents/${id}`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Sube un nuevo documento
   */
  uploadDocumento(data: DocumentoUpload): Observable<any> {
    const formData = new FormData();
    formData.append('archivo', data.archivo);
    formData.append('titulo', data.titulo);
    formData.append('tipo', data.tipo);
    if (data.descripcion) formData.append('descripcion', data.descripcion);
    if (data.sector) formData.append('sector', data.sector);
    if (data.anio) formData.append('anio', data.anio.toString());
    if (data.autor) formData.append('autor', data.autor);
    if (data.fuente) formData.append('fuente', data.fuente);

    return this.http.post(`${this.apiUrl}/documents`, formData, {
      reportProgress: true,
      observe: 'events'
    }).pipe(
      map((event: HttpEvent<any>) => {
        if (event.type === HttpEventType.UploadProgress) {
          const progress = Math.round(100 * event.loaded / (event.total || 1));
          return { type: 'progress', progress };
        }
        if (event.type === HttpEventType.Response) {
          return { type: 'complete', data: event.body };
        }
        return { type: 'unknown' };
      }),
      catchError(this.handleError)
    );
  }

  /**
   * Elimina un documento
   */
  deleteDocumento(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/documents/${id}`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Reprocesa un documento
   */
  reprocessDocumento(id: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/documents/${id}/reprocess`, {})
      .pipe(catchError(this.handleError));
  }

  /**
   * Obtiene estadísticas
   */
  getStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/stats`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Formatea el tamaño del archivo
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Obtiene el color según el estado
   */
  getEstadoColor(estado: string): string {
    switch (estado) {
      case 'completado': return 'success';
      case 'procesando': return 'warning';
      case 'error': return 'danger';
      default: return 'secondary';
    }
  }

  private handleError(error: any): Observable<never> {
    console.error('Error en DocumentService:', error);
    return throwError(() => error);
  }
}
