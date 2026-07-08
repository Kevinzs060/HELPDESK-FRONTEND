import { Component, Inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatListModule } from '@angular/material/list';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { HttpClient } from '@angular/common/http';
import { AlertService } from '../shared/services/alert.service';
import { firstValueFrom } from 'rxjs';

export interface TicketDetailData {
  ticket: any;
  comentarios: any[];
  bitacora: any[];
  rol: string;
  currentUserId: number;
}

@Component({
  selector: 'app-ticket-detail-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule,
    MatButtonModule, MatIconModule, MatDividerModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatTooltipModule,
    MatListModule, MatTableModule, MatChipsModule
  ],
  template: `
    <div class="detail-dialog" *ngIf="ticket">
      <!-- Título -->
      <div class="detail-header" mat-dialog-title>
        <button mat-icon-button mat-dialog-close class="close-btn" aria-label="Cerrar">
          <mat-icon>close</mat-icon>
        </button>
        <div class="detail-title-row">
          <mat-icon class="detail-icon">confirmation_number</mat-icon>
          <div>
            <span class="ticket-id">#{{ ticket.ticketId }}</span>
            <h2 class="ticket-title">{{ ticket.titulo }}</h2>
          </div>
        </div>
        <div class="ticket-badges">
          <span class="ticket-badge" [ngClass]="badgeEstadoClass(ticket.estado?.nombre)">
            <mat-icon class="badge-icon">{{ iconEstado(ticket.estado?.nombre) }}</mat-icon>
            {{ ticket.estado?.nombre || 'Sin estado' }}
          </span>
          <span class="ticket-badge" [ngClass]="badgePrioridadClass(ticket.prioridad?.nombre)">
            <mat-icon class="badge-icon">flag</mat-icon>
            {{ ticket.prioridad?.nombre || '—' }}
          </span>
        </div>
      </div>

      <mat-divider></mat-divider>

      <mat-dialog-content>
        <!-- Información general -->
        <div class="info-grid">
          <div class="info-item">
            <mat-icon>person</mat-icon>
            <div>
              <span class="info-label">Cliente</span>
              <span class="info-value">{{ ticket.cliente?.nombre || '—' }}</span>
            </div>
          </div>
          <div class="info-item">
            <mat-icon>support_agent</mat-icon>
            <div>
              <span class="info-label">Agente asignado</span>
              <span class="info-value">{{ ticket.agente?.nombre || 'Sin asignar' }}</span>
            </div>
          </div>
          <div class="info-item">
            <mat-icon>calendar_today</mat-icon>
            <div>
              <span class="info-label">Creado</span>
              <span class="info-value">{{ formatFecha(ticket.fechaCreacion) }}</span>
            </div>
          </div>
          <div class="info-item">
            <mat-icon>update</mat-icon>
            <div>
              <span class="info-label">Actualizado</span>
              <span class="info-value">{{ formatFecha(ticket.fechaActualizacion) }}</span>
            </div>
          </div>
        </div>

        <!-- Descripción -->
        <div class="description-box">
          <div class="section-label"><mat-icon>description</mat-icon> Descripción</div>
          <p class="description-text">{{ ticket.descripcionInicial || 'Sin descripción.' }}</p>
        </div>

        <mat-divider></mat-divider>

        <!-- Acciones de estado -->
        <div class="status-actions" *ngIf="ticket.estado?.nombre !== 'Cerrado' && rol !== 'cliente'">
          <div class="section-label"><mat-icon>sync_alt</mat-icon> Cambiar estado</div>
          <div class="action-buttons">
            <button mat-stroked-button (click)="cambiarEstado(1)" [disabled]="isLoading">
              <mat-icon>inbox</mat-icon> Abierto
            </button>
            <button mat-stroked-button (click)="cambiarEstado(2)" [disabled]="isLoading">
              <mat-icon>autorenew</mat-icon> En Proceso
            </button>
            <button mat-stroked-button color="primary" (click)="cambiarEstado(3)" [disabled]="isLoading">
              <mat-icon>check_circle</mat-icon> Resuelto
            </button>
            <button mat-stroked-button (click)="cambiarEstado(4)" [disabled]="isLoading">
              <mat-icon>lock</mat-icon> Cerrar
            </button>
          </div>
        </div>

        <!-- Asignar agente (solo admin) -->
        <div class="assign-section" *ngIf="rol === 'admin' && ticket.estado?.nombre !== 'Cerrado'">
          <div class="section-label"><mat-icon>assignment_ind</mat-icon> Asignar agente</div>
          <div class="assign-row">
            <mat-form-field appearance="outline" style="flex:1">
              <mat-label>ID del agente</mat-label>
              <input matInput type="number" [(ngModel)]="agenteId" placeholder="Ej: 5" id="agente-id-input">
              <mat-icon matPrefix>person_search</mat-icon>
            </mat-form-field>
            <button mat-raised-button color="primary" (click)="asignarAgente()"
              [disabled]="isLoading || !agenteId" id="btn-asignar-agente">
              <mat-icon>how_to_reg</mat-icon> Asignar
            </button>
          </div>
        </div>

        <!-- Cerrado notice -->
        <div class="closed-notice" *ngIf="ticket.estado?.nombre === 'Cerrado'">
          <mat-icon>lock</mat-icon>
          <span>Este ticket está cerrado y no puede modificarse.</span>
        </div>

        <!-- Vista cliente -->
        <div class="client-notice" *ngIf="rol === 'cliente' && ticket.estado?.nombre !== 'Cerrado'">
          <mat-icon>info</mat-icon>
          <span>Solo puedes visualizar este ticket. Contacta a soporte para cambios.</span>
        </div>

        <mat-divider></mat-divider>

        <!-- Comentarios -->
        <div class="section-label comments-label">
          <mat-icon>chat_bubble_outline</mat-icon>
          Comentarios
          <span class="count-badge">{{ comentarios.length }}</span>
        </div>

        <div class="comments-list" *ngIf="comentarios.length > 0">
          <div class="comment-item" *ngFor="let c of comentarios">
            <div class="comment-header">
              <div class="comment-avatar">{{ c.autor?.nombre?.charAt(0) || '?' }}</div>
              <div>
                <span class="comment-author">{{ c.autor?.nombre || 'Usuario' }}</span>
                <span class="comment-date">{{ formatFecha(c.fechaCreacion) }}</span>
              </div>
            </div>
            <p class="comment-text">{{ c.contenido }}</p>
          </div>
        </div>
        <p class="empty-hint" *ngIf="comentarios.length === 0">Aún no hay comentarios.</p>

        <!-- Agregar comentario (agente o admin) -->
        <div class="add-comment" *ngIf="(rol === 'agente' || rol === 'admin') && ticket.estado?.nombre !== 'Cerrado'">
          <mat-form-field appearance="outline">
            <mat-label>Agregar comentario</mat-label>
            <textarea matInput rows="3" [(ngModel)]="nuevoComentario"
              placeholder="Escribe tu comentario aquí..." id="nuevo-comentario"></textarea>
            <mat-icon matPrefix style="align-self: flex-start; margin-top: 14px;">edit</mat-icon>
          </mat-form-field>
          <div style="display:flex; justify-content: flex-end;">
            <button mat-raised-button color="primary" (click)="agregarComentario()"
              [disabled]="isLoading || !nuevoComentario?.trim()" id="btn-send-comment">
              <mat-spinner diameter="16" *ngIf="isLoading" class="btn-spinner"></mat-spinner>
              <mat-icon *ngIf="!isLoading">send</mat-icon>
              Enviar
            </button>
          </div>
        </div>

        <mat-divider></mat-divider>

        <!-- Bitácora -->
        <div class="section-label">
          <mat-icon>history</mat-icon> Bitácora
          <span class="count-badge">{{ bitacora.length }}</span>
        </div>

        <div class="bitacora-table-wrap" *ngIf="bitacora.length > 0">
          <table mat-table [dataSource]="bitacora" class="bitacora-table">
            <ng-container matColumnDef="fecha">
              <th mat-header-cell *matHeaderCellDef>Fecha</th>
              <td mat-cell *matCellDef="let b">{{ formatFecha(b.fechaCambio) }}</td>
            </ng-container>
            <ng-container matColumnDef="de">
              <th mat-header-cell *matHeaderCellDef>De</th>
              <td mat-cell *matCellDef="let b">{{ b.estadoAnterior?.nombre || '—' }}</td>
            </ng-container>
            <ng-container matColumnDef="a">
              <th mat-header-cell *matHeaderCellDef>A</th>
              <td mat-cell *matCellDef="let b"><strong>{{ b.estadoNuevo?.nombre || '—' }}</strong></td>
            </ng-container>
            <ng-container matColumnDef="usuario">
              <th mat-header-cell *matHeaderCellDef>Usuario</th>
              <td mat-cell *matCellDef="let b">{{ b.usuario?.nombre || '—' }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="bitacolumns"></tr>
            <tr mat-row *matRowDef="let row; columns: bitacolumns;"></tr>
          </table>
        </div>
        <p class="empty-hint" *ngIf="bitacora.length === 0">Sin registros en la bitácora.</p>
      </mat-dialog-content>

      <mat-divider></mat-divider>
      <mat-dialog-actions align="end">
        <button mat-stroked-button color="warn"
          *ngIf="rol === 'admin' && ticket.estado?.nombre !== 'Cerrado'"
          (click)="eliminar()" [disabled]="isLoading" id="btn-delete-ticket">
          <mat-icon>delete_outline</mat-icon> Eliminar
        </button>
        <button mat-raised-button mat-dialog-close id="btn-close-detail" style="background:#64748B;color:#fff">
          <mat-icon>close</mat-icon> Cerrar
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .detail-dialog { min-width: 600px; }
    [mat-dialog-title] {
      display: flex; flex-direction: column; gap: 4px;
      padding: 8px 48px 8px 24px; margin: 0;
      position: relative;
    }
    .close-btn { position: absolute; top: 8px; right: 8px; }
    .detail-title-row { display: flex; align-items: flex-start; gap: 12px; }
    .detail-icon { color: #3949AB; font-size: 28px; width: 28px; height: 28px; margin-top: 4px; }
    .ticket-id { font-size: 12px; color: #94A3B8; font-weight: 600; display: block; }
    .ticket-title { font-size: 18px; font-weight: 700; color: #1A202C; margin: 2px 0 0; }
    .ticket-badges { display: flex; gap: 8px; flex-wrap: wrap; }

    .ticket-badge {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 4px 10px; border-radius: 20px;
      font-size: 11px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase;
    }
    .badge-icon { font-size: 12px; width: 12px; height: 12px; }
    .estado-abierto    { background: rgba(217,119,6,0.12);  color: #B45309; }
    .estado-en-proceso { background: rgba(37,99,235,0.12);  color: #1D4ED8; }
    .estado-pendiente  { background: rgba(124,58,237,0.12); color: #7C3AED; }
    .estado-resuelto   { background: rgba(22,163,74,0.12);  color: #15803D; }
    .estado-cerrado    { background: rgba(71,85,105,0.12);  color: #475569; }
    .prioridad-baja    { background: rgba(22,163,74,0.12);  color: #15803D; }
    .prioridad-media   { background: rgba(217,119,6,0.12);  color: #B45309; }
    .prioridad-alta    { background: rgba(220,38,38,0.12);  color: #DC2626; }
    .prioridad-critica { background: rgba(127,29,29,0.15);  color: #7F1D1D; }

    mat-dialog-content { padding: 0 24px; max-height: 65vh; }
    mat-dialog-actions { padding: 12px 24px 20px; gap: 8px; }

    .info-grid {
      display: grid; grid-template-columns: 1fr 1fr;
      gap: 12px; padding: 16px 0;
    }
    .info-item {
      display: flex; align-items: flex-start; gap: 10px;
      padding: 10px 12px; background: #F8FAFC;
      border-radius: 8px; border: 1px solid #E2E8F0;
    }
    .info-item mat-icon { color: #64748B; font-size: 18px; width: 18px; margin-top: 2px; }
    .info-label { display: block; font-size: 10px; color: #94A3B8; font-weight: 600; text-transform: uppercase; }
    .info-value { display: block; font-size: 13px; color: #1A202C; font-weight: 500; margin-top: 2px; }

    .description-box {
      background: #F8FAFC; border-radius: 8px;
      padding: 14px 16px; margin: 12px 0;
      border: 1px solid #E2E8F0;
    }
    .description-text { font-size: 13px; color: #374151; line-height: 1.6; margin: 8px 0 0; }

    .section-label {
      display: flex; align-items: center; gap: 8px;
      font-size: 13px; font-weight: 700; color: #374151;
      margin: 16px 0 10px; text-transform: uppercase; letter-spacing: 0.5px;
    }
    .section-label mat-icon { font-size: 18px; width: 18px; color: #3949AB; }
    .count-badge {
      background: #E0E7FF; color: #3730A3;
      border-radius: 10px; padding: 1px 7px; font-size: 11px;
    }
    .comments-label { margin-top: 20px; }

    .status-actions { margin: 12px 0; }
    .action-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
    .action-buttons button { font-size: 12px !important; height: 36px !important; }

    .assign-section { margin: 12px 0; }
    .assign-row { display: flex; gap: 12px; align-items: flex-start; }

    .closed-notice, .client-notice {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 16px; border-radius: 8px;
      font-size: 13px; margin: 12px 0;
    }
    .closed-notice { background: #F1F5F9; color: #475569; }
    .closed-notice mat-icon { color: #475569; }
    .client-notice { background: #EFF6FF; color: #1D4ED8; }
    .client-notice mat-icon { color: #2563EB; }

    .comments-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; }
    .comment-item {
      background: #F8FAFC; border-radius: 10px;
      padding: 12px 14px; border: 1px solid #E2E8F0;
    }
    .comment-header { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
    .comment-avatar {
      width: 32px; height: 32px; border-radius: 50%;
      background: linear-gradient(135deg, #3949AB, #5C6BC0);
      color: #fff; display: flex; align-items: center;
      justify-content: center; font-size: 13px; font-weight: 700;
      flex-shrink: 0;
    }
    .comment-author { font-size: 13px; font-weight: 600; color: #1A202C; display: block; }
    .comment-date   { font-size: 11px; color: #94A3B8; }
    .comment-text   { font-size: 13px; color: #374151; margin: 0; line-height: 1.5; }

    .add-comment { margin: 12px 0; display: flex; flex-direction: column; gap: 8px; }

    .empty-hint { font-size: 13px; color: #94A3B8; font-style: italic; margin: 4px 0 12px; }

    .bitacora-table-wrap {
      border-radius: 8px; overflow: hidden;
      border: 1px solid #E2E8F0; margin-bottom: 16px;
    }
    .bitacora-table { width: 100%; }

    .btn-spinner { display: inline-block; margin-right: 6px; }
    mat-icon[matPrefix] { color: #64748B; margin-right: 4px; }

    @media (max-width: 659px) {
      .detail-dialog { min-width: unset; }
      .info-grid { grid-template-columns: 1fr; }
      .assign-row { flex-direction: column; }
    }
  `]
})
export class TicketDetailDialogComponent implements OnInit {
  ticket: any;
  comentarios: any[] = [];
  bitacora: any[] = [];
  rol: string;
  currentUserId: number;
  nuevoComentario = '';
  agenteId: number | null = null;
  isLoading = false;
  bitacolumns = ['fecha', 'de', 'a', 'usuario'];

  constructor(
    private http: HttpClient,
    private alert: AlertService,
    private dialogRef: MatDialogRef<TicketDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TicketDetailData,
    private cdr: ChangeDetectorRef
  ) {
    this.ticket = data.ticket;
    this.comentarios = data.comentarios;
    this.bitacora = data.bitacora;
    this.rol = data.rol;
    this.currentUserId = data.currentUserId;
  }

  ngOnInit(): void {}

  async cambiarEstado(estadoId: number): Promise<void> {
    console.log('Botón presionado, estado:', estadoId);
    this.isLoading = true;
    this.cdr.detectChanges();
    try {
      const actualizado: any = await firstValueFrom(
        this.http.patch(`http://localhost:8080/api/tickets/${this.ticket.ticketId}/estado/${estadoId}`, {})
      );
      this.ticket = actualizado;
      this.isLoading = false;
      this.cdr.detectChanges();
      this.alert.showSuccess('Estado actualizado', `El ticket pasó a "${actualizado.estado?.nombre}".`);
    } catch (err: any) {
      console.error('Error cambiando estado', err);
      this.isLoading = false;
      this.cdr.detectChanges();
      this.alert.showError('Error', err?.error?.message || 'No se pudo cambiar el estado.');
    }
  }

  async asignarAgente(): Promise<void> {
    if (!this.agenteId) return;
    this.isLoading = true;
    this.cdr.detectChanges();
    this.alert.showLoading('Asignando agente...');
    try {
      const actualizado: any = await firstValueFrom(
        this.http.patch(`http://localhost:8080/api/tickets/${this.ticket.ticketId}/asignar/${this.agenteId}`, {})
      );
      this.ticket.agente = actualizado.agente;
      this.ticket.estado = actualizado.estado;
      this.alert.closeLoading();
      this.alert.showSuccess('Agente asignado', `${actualizado.agente?.nombre || ''} fue asignado al ticket.`);
      this.isLoading = false;
      this.cdr.detectChanges();
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Error', err?.error?.message || 'No se pudo asignar el agente.');
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async agregarComentario(): Promise<void> {
    const contenido = this.nuevoComentario.trim();
    if (!contenido) {
      this.alert.showValidationError('Escribe un comentario antes de enviarlo.');
      return;
    }
    this.isLoading = true;
    this.cdr.detectChanges();
    this.alert.showLoading('Enviando comentario...');
    try {
      const nuevo: any = await firstValueFrom(
        this.http.post(`http://localhost:8080/api/tickets/${this.ticket.ticketId}/comments`, { contenido })
      );
      this.comentarios.push(nuevo);
      this.nuevoComentario = '';
      this.alert.closeLoading();
      this.alert.showSuccess('Comentario enviado', 'Tu comentario ha sido registrado.');
      this.isLoading = false;
      this.cdr.detectChanges();
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Error', 'No se pudo enviar el comentario.');
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async eliminar(): Promise<void> {
    const confirmado = await this.alert.confirmDelete(`ticket #${this.ticket.ticketId}`);
    if (!confirmado) return;

    this.isLoading = true;
    this.cdr.detectChanges();
    this.alert.showLoading('Eliminando ticket...');
    try {
      await firstValueFrom(this.http.delete(`http://localhost:8080/api/tickets/${this.ticket.ticketId}`));
      this.alert.closeLoading();
      this.alert.showSuccess('Eliminado', `El ticket #${this.ticket.ticketId} fue eliminado.`);
      this.dialogRef.close({ action: 'deleted' });
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Error', 'No se pudo eliminar el ticket.');
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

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
    return map[nombre || ''] || 'help';
  }

  formatFecha(fecha: string): string {
    if (!fecha) return '—';
    const d = new Date(fecha);
    return isNaN(d.getTime()) ? '—'
      : d.toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}
