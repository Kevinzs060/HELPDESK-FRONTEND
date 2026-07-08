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
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTabsModule } from '@angular/material/tabs';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatChipsModule } from '@angular/material/chips';
import { AuthService } from '../core/auth';
import { User } from '../core/models/user';
import { Ticket } from '../core/models/ticket';
import { AlertService } from '../shared/services/alert.service';
import { UserFormDialogComponent } from './user-form-dialog.component';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatButtonModule, MatIconModule, MatCardModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatTabsModule, MatBadgeModule, MatTooltipModule,
    MatProgressSpinnerModule, MatDividerModule, MatDialogModule, MatChipsModule
  ],
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class AdminComponent implements OnInit, AfterViewInit {
  @ViewChild('userPaginator') userPaginator!: MatPaginator;
  @ViewChild('ticketPaginator') ticketPaginator!: MatPaginator;
  @ViewChild('userSort') userSort!: MatSort;
  @ViewChild('ticketSort') ticketSort!: MatSort;

  currentAdmin: User | null = null;

  // Data sources para tablas Material
  userDataSource  = new MatTableDataSource<User>([]);
  ticketDataSource = new MatTableDataSource<Ticket>([]);

  usersColumns  = ['id', 'nombre', 'email', 'rol', 'acciones'];
  ticketColumns = ['id', 'titulo', 'cliente', 'prioridad', 'estado', 'fecha', 'acciones'];

  searchUser = '';
  ticketStatusFilter = 'all';
  searchTicket = '';

  isLoadingUsers   = true;
  isLoadingTickets = true;

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
    private alert: AlertService
  ) {}

  ngOnInit(): void {
    this.currentAdmin = this.auth.getCurrentUser();
    if (!this.currentAdmin) { this.auth.logout(); return; }
    this.loadUsers();
    this.loadTickets();
  }

  ngAfterViewInit(): void {
    this.userDataSource.paginator  = this.userPaginator;
    this.userDataSource.sort       = this.userSort;
    this.ticketDataSource.paginator= this.ticketPaginator;
    this.ticketDataSource.sort     = this.ticketSort;
  }

  // ── Usuarios ──────────────────────────────────────────────────────────────

  async loadUsers(): Promise<void> {
    this.isLoadingUsers = true;
    try {
      const data = await firstValueFrom(this.http.get<User[]>('http://localhost:8080/api/usuarios'));
      this.userDataSource.data = data;
      this.cdr.detectChanges();
    } catch (err) {
      this.alert.showError('Error', 'No se pudieron cargar los usuarios.');
    } finally {
      this.isLoadingUsers = false;
      this.cdr.detectChanges();
    }
  }

  onUserSearch(value: string): void {
    this.userDataSource.filter = value.trim().toLowerCase();
    if (this.userDataSource.paginator) this.userDataSource.paginator.firstPage();
  }

  openUserModal(user?: User): void {
    const ref = this.dialog.open(UserFormDialogComponent, {
      width: '480px',
      maxWidth: '96vw',
      disableClose: true,
      data: {
        user: user || null,
        currentAdminId: this.currentAdmin?.usuarioId
      }
    });
    ref.afterClosed().subscribe(result => {
      if (result) setTimeout(() => this.loadUsers());
    });
  }

  async deleteUser(user: User): Promise<void> {
    if (user.usuarioId === this.currentAdmin?.usuarioId) {
      this.alert.showWarning('Operación no permitida', 'No puedes eliminarte a ti mismo.');
      return;
    }
    const confirmado = await this.alert.confirmDelete(user.nombre);
    if (!confirmado) return;

    this.alert.showLoading('Eliminando usuario...');
    try {
      await firstValueFrom(this.http.delete(`http://localhost:8080/api/usuarios/${user.usuarioId}`));
      this.alert.closeLoading();
      this.alert.showSuccess('Usuario eliminado', `${user.nombre} fue eliminado correctamente.`);
      this.loadUsers();
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Error', err?.error?.message || 'No se pudo eliminar el usuario.');
    }
  }

  // ── Tickets ───────────────────────────────────────────────────────────────

  async loadTickets(): Promise<void> {
    this.isLoadingTickets = true;
    try {
      const data: any = await firstValueFrom(
        this.http.get<any>('http://localhost:8080/api/tickets?size=1000')
      );
      this.ticketDataSource.data = data.content || data;
      this.applyTicketFilter();
      this.cdr.detectChanges();
    } catch (err) {
      this.alert.showError('Error', 'No se pudieron cargar los tickets.');
    } finally {
      this.isLoadingTickets = false;
      this.cdr.detectChanges();
    }
  }

  applyTicketFilter(): void {
    const statusMap: Record<string, string> = {
      abierto: 'Abierto', 'en-proceso': 'En Proceso',
      resuelto: 'Resuelto', cerrado: 'Cerrado'
    };

    this.ticketDataSource.filterPredicate = (ticket: Ticket, filter: string) => {
      const status = this.ticketStatusFilter;
      const expected = statusMap[status];
      const matchStatus = status === 'all' || ticket.estado?.nombre === expected ||
        (expected === 'En Proceso' && (ticket.estado?.nombre === 'En Proceso' || ticket.estado?.nombre === 'En Progreso'));
      const search = filter.trim().toLowerCase();
      const matchSearch = !search ||
        ticket.titulo?.toLowerCase().includes(search) ||
        ticket.cliente?.nombre?.toLowerCase().includes(search);
      return matchStatus && matchSearch;
    };

    this.ticketDataSource.filter = this.searchTicket;
    if (this.ticketDataSource.paginator) this.ticketDataSource.paginator.firstPage();
  }

  onTicketSearch(value: string): void {
    this.searchTicket = value;
    this.applyTicketFilter();
  }

  onStatusFilterChange(): void {
    this.applyTicketFilter();
  }

  async deleteTicket(ticket: Ticket): Promise<void> {
    const confirmado = await this.alert.confirmDelete(`ticket #${ticket.ticketId}`);
    if (!confirmado) return;

    this.alert.showLoading('Eliminando ticket...');
    try {
      await firstValueFrom(this.http.delete(`http://localhost:8080/api/tickets/${ticket.ticketId}`));
      this.alert.closeLoading();
      this.alert.showSuccess('Ticket eliminado', `El ticket #${ticket.ticketId} fue eliminado.`);
      this.loadTickets();
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Error', err?.error?.message || 'No se pudo eliminar el ticket.');
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  rolClass(rol: string): string {
    const map: Record<string, string> = {
      'ADMIN': 'rol-admin', 'AGENTE': 'rol-agente', 'CLIENTE': 'rol-cliente'
    };
    return map[rol?.toUpperCase()] || 'rol-cliente';
  }

  rolIcon(rol: string): string {
    const map: Record<string, string> = {
      'ADMIN': 'admin_panel_settings', 'AGENTE': 'support_agent', 'CLIENTE': 'person'
    };
    return map[rol?.toUpperCase()] || 'person';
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

  formatFecha(fecha: string): string {
    if (!fecha) return '—';
    const d = new Date(fecha);
    return isNaN(d.getTime()) ? '—'
      : d.toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }


  get totalTickets(): number { return this.ticketDataSource.data.length; }
  get totalUsers(): number   { return this.userDataSource.data.length; }
  get abiertoCount(): number { return this.ticketDataSource.data.filter(t => t.estado?.nombre === 'Abierto').length; }
}