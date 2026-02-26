import { Component, OnInit } from '@angular/core';
import { DocumentService, Documento, DocumentoUpload } from '../services/document.service';

@Component({
  selector: 'app-admin-documents',
  templateUrl: './admin-documents.component.html',
  styleUrls: ['./admin-documents.component.css']
})
export class AdminDocumentsComponent implements OnInit {
  documentos: Documento[] = [];
  stats: any = null;
  loading = false;
  uploading = false;
  uploadProgress = 0;
  error: string | null = null;
  success: string | null = null;

  // Filtros
  filtroEstado = '';
  filtroTipo = '';
  
  // Formulario de upload
  showUploadForm = false;
  selectedFile: File | null = null;
  uploadData = {
    titulo: '',
    descripcion: '',
    tipo: 'estudio_mercado',
    sector: '',
    anio: new Date().getFullYear(),
    autor: '',
    fuente: ''
  };

  tiposDocumento = [
    { value: 'estudio_mercado', label: 'Estudio de Mercado' },
    { value: 'reporte_sector', label: 'Reporte de Sector' },
    { value: 'ley_laboral', label: 'Ley Laboral' },
    { value: 'analisis_economico', label: 'Análisis Económico' },
    { value: 'whitepaper', label: 'Whitepaper' },
    { value: 'otro', label: 'Otro' }
  ];

  sectores = [
    'Tecnología', 'Salud', 'Finanzas', 'Educación', 'Manufactura',
    'Retail', 'Energía', 'Transporte', 'Agricultura', 'Servicios'
  ];

  constructor(private documentService: DocumentService) {}

  ngOnInit(): void {
    this.cargarDocumentos();
    this.cargarStats();
  }

  cargarDocumentos(): void {
    this.loading = true;
    const filtros = {
      estado: this.filtroEstado,
      tipo: this.filtroTipo,
      limit: 50
    };
    
    this.documentService.getDocumentos(filtros).subscribe({
      next: (response) => {
        this.documentos = response.data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error cargando documentos: ' + err.message;
        this.loading = false;
      }
    });
  }

  cargarStats(): void {
    this.documentService.getStats().subscribe({
      next: (response) => {
        this.stats = response.stats;
      },
      error: (err) => {
        console.error('Error cargando stats:', err);
      }
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        this.error = 'El archivo es demasiado grande. Máximo 50MB.';
        return;
      }
      this.selectedFile = file;
      // Auto-llenar título si está vacío
      if (!this.uploadData.titulo) {
        this.uploadData.titulo = file.name.replace(/\.[^/.]+$/, '');
      }
    }
  }

  subirDocumento(): void {
    if (!this.selectedFile) {
      this.error = 'Selecciona un archivo';
      return;
    }
    if (!this.uploadData.titulo || !this.uploadData.tipo) {
      this.error = 'Título y tipo son requeridos';
      return;
    }

    this.uploading = true;
    this.uploadProgress = 0;
    this.error = null;

    const data: DocumentoUpload = {
      ...this.uploadData,
      archivo: this.selectedFile
    };

    this.documentService.uploadDocumento(data).subscribe({
      next: (event: any) => {
        if (event.type === 'progress') {
          this.uploadProgress = event.progress;
        } else if (event.type === 'complete') {
          this.uploading = false;
          this.success = 'Documento subido correctamente. Se está procesando...';
          this.resetUploadForm();
          this.cargarDocumentos();
          this.cargarStats();
          setTimeout(() => this.success = null, 5000);
        }
      },
      error: (err) => {
        this.uploading = false;
        this.error = 'Error subiendo documento: ' + err.message;
      }
    });
  }

  eliminarDocumento(id: number): void {
    if (!confirm('¿Estás seguro de eliminar este documento?')) return;

    this.documentService.deleteDocumento(id).subscribe({
      next: () => {
        this.success = 'Documento eliminado correctamente';
        this.cargarDocumentos();
        this.cargarStats();
        setTimeout(() => this.success = null, 3000);
      },
      error: (err) => {
        this.error = 'Error eliminando documento: ' + err.message;
      }
    });
  }

  reprocesarDocumento(id: number): void {
    this.documentService.reprocessDocumento(id).subscribe({
      next: () => {
        this.success = 'Documento en reprocesamiento';
        this.cargarDocumentos();
        setTimeout(() => this.success = null, 3000);
      },
      error: (err) => {
        this.error = 'Error reprocesando: ' + err.message;
      }
    });
  }

  resetUploadForm(): void {
    this.selectedFile = null;
    this.showUploadForm = false;
    this.uploadProgress = 0;
    this.uploadData = {
      titulo: '',
      descripcion: '',
      tipo: 'estudio_mercado',
      sector: '',
      anio: new Date().getFullYear(),
      autor: '',
      fuente: ''
    };
  }

  getEstadoClass(estado: string): string {
    switch (estado) {
      case 'completado': return 'badge-success';
      case 'procesando': return 'badge-warning';
      case 'error': return 'badge-danger';
      default: return 'badge-secondary';
    }
  }

  formatFileSize(bytes: number): string {
    return this.documentService.formatFileSize(bytes);
  }
}
