import {
  Component, OnInit, ViewChild, ChangeDetectorRef, AfterViewInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { AuthService } from '../core/auth';
import { User } from '../core/models/user';
import { Ticket } from '../core/models/ticket';
import { AlertService } from '../shared/services/alert.service';
import { TicketFormDialogComponent } from './ticket-form-dialog.component';
import { TicketDetailDialogComponent } from './ticket-detail-dialog.component';
import { ProfileDialogComponent } from './profile-dialog.component';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatButtonModule, MatIconModule, MatCardModule,
    MatFormFieldModule, MatInputModule, MatBadgeModule, MatTooltipModule,
    MatProgressSpinnerModule, MatDividerModule, MatPaginatorModule,
    MatChipsModule, MatDialogModule
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class DashboardComponent implements OnInit, AfterViewInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  currentUser: User | null = null;
  rol: string = '';

  allTickets: Ticket[] = [];
  filteredTickets: Ticket[] = [];
  pagedTickets: Ticket[] = [];

  filtroEstado: string | null = null;
  searchText: string = '';
  searchTimeout: any;

  // Contadores
  totalCount = 0;
  abiertoCount = 0;
  procesoCount = 0;
  resueltoCount = 0;
  cerradoCount = 0;

  // Paginación
  pageSize = 9;
  pageIndex = 0;

  isLoadingTickets = true;

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
    private alert: AlertService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.auth.getCurrentUser();
    if (!this.currentUser) { this.auth.logout(); return; }
    this.rol = this.currentUser.rol.trim().toLowerCase();
    this.cargarTickets();
  }

  ngAfterViewInit(): void {
    if (this.paginator) {
      this.paginator.page.subscribe((e: PageEvent) => {
        this.pageIndex = e.pageIndex;
        this.pageSize  = e.pageSize;
        this.updatePage();
      });
    }
  }

  // ── Carga de tickets ───────────────────────────────────────────────────────

  async cargarTickets(): Promise<void> {
    this.isLoadingTickets = true;
    try {
      const data: any = await firstValueFrom(
        this.http.get<any>('http://localhost:8080/api/tickets')
      );
      this.allTickets = data.content || data;
      this.actualizarContadores(this.allTickets);
      this.applyFilters();
    } catch (err) {
      this.alert.showError('Error', 'No se pudieron cargar los tickets.');
    } finally {
      this.isLoadingTickets = false;
      this.cdr.detectChanges();
    }
  }

  applyFilters(): void {
    let filtered = [...this.allTickets];
    if (this.filtroEstado) {
      filtered = filtered.filter(t =>
        t.estado?.nombre === this.filtroEstado ||
        (this.filtroEstado === 'En Proceso' && this.esProceso(t.estado?.nombre))
      );
    }
    if (this.searchText.trim()) {
      const s = this.searchText.toLowerCase();
      filtered = filtered.filter(t =>
        (t.titulo?.toLowerCase().includes(s)) ||
        (t.cliente?.nombre?.toLowerCase().includes(s))
      );
    }
    this.filteredTickets = filtered;
    this.pageIndex = 0;
    if (this.paginator) this.paginator.firstPage();
    this.updatePage();
    this.cdr.detectChanges();
  }

  updatePage(): void {
    const start = this.pageIndex * this.pageSize;
    this.pagedTickets = this.filteredTickets.slice(start, start + this.pageSize);
  }

  esProceso(nombre: string | undefined): boolean {
    return nombre === 'En Proceso' || nombre === 'En Progreso';
  }

  actualizarContadores(list: Ticket[]): void {
    this.totalCount   = list.length;
    this.abiertoCount = list.filter(t => t.estado?.nombre === 'Abierto').length;
    this.procesoCount = list.filter(t => this.esProceso(t.estado?.nombre)).length;
    this.resueltoCount= list.filter(t => t.estado?.nombre === 'Resuelto').length;
    this.cerradoCount = list.filter(t => t.estado?.nombre === 'Cerrado').length;
  }

  filtrarPorEstado(estado: string | null): void {
    this.filtroEstado = estado;
    this.applyFilters();
  }

  onSearchChange(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => this.applyFilters(), 350);
  }

  // ── Diálogos ──────────────────────────────────────────────────────────────

  abrirProfile(): void {
    this.dialog.open(ProfileDialogComponent, {
      width: '480px',
      maxWidth: '96vw',
      disableClose: false,
      data: { user: this.currentUser }
    });
  }

  abrirModalNuevoTicket(): void {
    const pendientes = this.allTickets.filter(
      t => t.estado?.nombre !== 'Cerrado' && t.estado?.nombre !== 'Resuelto'
    );
    const ref = this.dialog.open(TicketFormDialogComponent, {
      width: '560px',
      maxWidth: '96vw',
      disableClose: true,
      data: {
        currentUserId: this.currentUser?.usuarioId,
        pendientesCount: pendientes.length,
        rol: this.rol
      }
    });
    ref.afterClosed().subscribe(result => {
      if (result === true) setTimeout(() => this.cargarTickets());
    });
  }

  async abrirDetalleTicket(ticket: Ticket): Promise<void> {
    if (ticket.estado?.nombre === 'Cerrado') return;
    try {
      const [detalle, comentarios, bitacora] = await Promise.all([
        firstValueFrom(this.http.get<any>(`http://localhost:8080/api/tickets/${ticket.ticketId}`)),
        firstValueFrom(this.http.get<any[]>(`http://localhost:8080/api/tickets/${ticket.ticketId}/comments`)),
        firstValueFrom(this.http.get<any[]>(`http://localhost:8080/api/tickets/${ticket.ticketId}/bitacora`))
      ]);

      const ref = this.dialog.open(TicketDetailDialogComponent, {
        width: '680px',
        maxWidth: '96vw',
        maxHeight: '90vh',
        disableClose: false,
        data: {
          ticket: detalle,
          comentarios: comentarios || [],
          bitacora: bitacora || [],
          rol: this.rol,
          currentUserId: this.currentUser?.usuarioId
        }
      });

      ref.afterClosed().subscribe(() => {
        setTimeout(() => this.cargarTickets());
      });
    } catch (err) {
      this.alert.showError('Error', 'No se pudo cargar el detalle del ticket.');
    }
  }


  // ── Helpers ──────────────────────────────────────────────────────────────

  priorityClass(nombre: string | undefined): string {
    const map: Record<string, string> = {
      'Baja': 'priority-baja', 'Media': 'priority-media',
      'Alta': 'priority-alta', 'Critica': 'priority-critica'
    };
    return map[nombre || ''] || 'priority-default';
  }

  badgeEstadoClass(nombre: string | undefined): string {
    const map: Record<string, string> = {
      'Abierto': 'estado-abierto', 'En Proceso': 'estado-en-proceso',
      'Pendiente': 'estado-pendiente', 'Resuelto': 'estado-resuelto', 'Cerrado': 'estado-cerrado'
    };
    return map[nombre || ''] || 'estado-cerrado';
  }

  badgePrioridadClass(nombre: string | undefined): string {
    const map: Record<string, string> = {
      'Baja': 'prioridad-baja', 'Media': 'prioridad-media',
      'Alta': 'prioridad-alta', 'Critica': 'prioridad-critica'
    };
    return map[nombre || ''] || 'prioridad-baja';
  }

  iconEstado(nombre: string | undefined): string {
    const map: Record<string, string> = {
      'Abierto': 'inbox', 'En Proceso': 'autorenew', 'Pendiente': 'hourglass_empty',
      'Resuelto': 'check_circle', 'Cerrado': 'lock'
    };
    return map[nombre || ''] || 'help_outline';
  }

  formatFecha(fecha: string): string {
    if (!fecha) return '—';
    const d = new Date(fecha);
    return isNaN(d.getTime()) ? '—'
      : d.toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  getRolLabel(): string {
    const map: Record<string, string> = { admin: 'Administrador', agente: 'Agente', cliente: 'Cliente' };
    return map[this.rol] || this.rol.toUpperCase();
  }

  getRolIcon(): string {
    const map: Record<string, string> = { admin: 'admin_panel_settings', agente: 'support_agent', cliente: 'person' };
    return map[this.rol] || 'person';
  }
}