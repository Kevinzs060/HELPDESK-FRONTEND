import { Component, Inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { HttpClient } from '@angular/common/http';
import { AlertService } from '../shared/services/alert.service';
import { firstValueFrom } from 'rxjs';

export interface TicketFormData {
  currentUserId: number;
  pendientesCount: number;
  rol: string;
}

@Component({
  selector: 'app-ticket-form-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatDividerModule
  ],
  template: `
    <div class="ticket-dialog">
      <h2 mat-dialog-title>
        <mat-icon class="dialog-title-icon">confirmation_number</mat-icon>
        Nuevo Ticket de Soporte
      </h2>
      <mat-divider></mat-divider>

      <mat-dialog-content>
        <form [formGroup]="form" class="ticket-form">
          <mat-form-field appearance="outline">
            <mat-label>Título del ticket *</mat-label>
            <input matInput formControlName="titulo" placeholder="Describe brevemente el problema" id="ticket-titulo">
            <mat-icon matPrefix>title</mat-icon>
            <mat-hint>{{ form.get('titulo')?.value?.length || 0 }}/120 caracteres</mat-hint>
            <mat-error *ngIf="form.get('titulo')?.hasError('required')">El título es obligatorio</mat-error>
            <mat-error *ngIf="form.get('titulo')?.hasError('minlength')">Mínimo 5 caracteres</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Prioridad</mat-label>
            <mat-select formControlName="prioridad" id="ticket-prioridad">
              <mat-option value="1">
                <mat-icon class="priority-icon priority-baja">radio_button_checked</mat-icon>
                Baja
              </mat-option>
              <mat-option value="2">
                <mat-icon class="priority-icon priority-media">radio_button_checked</mat-icon>
                Media
              </mat-option>
              <mat-option value="3">
                <mat-icon class="priority-icon priority-alta">radio_button_checked</mat-icon>
                Alta
              </mat-option>
            </mat-select>
            <mat-icon matPrefix>flag</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Descripción del problema</mat-label>
            <textarea matInput formControlName="descripcion" rows="5"
              placeholder="Describe en detalle el problema que estás experimentando..."
              id="ticket-descripcion"></textarea>
            <mat-icon matPrefix style="align-self: flex-start; margin-top: 14px;">description</mat-icon>
            <mat-hint>{{ form.get('descripcion')?.value?.length || 0 }} caracteres</mat-hint>
          </mat-form-field>
        </form>
      </mat-dialog-content>

      <mat-divider></mat-divider>
      <mat-dialog-actions align="end">
        <button mat-stroked-button mat-dialog-close [disabled]="isLoading" id="btn-cancel-ticket">
          <mat-icon>close</mat-icon> Cancelar
        </button>
        <button mat-raised-button color="primary" (click)="guardar()"
          [disabled]="isLoading" id="btn-save-ticket">
          <mat-spinner diameter="18" *ngIf="isLoading" class="btn-spinner"></mat-spinner>
          <mat-icon *ngIf="!isLoading">save</mat-icon>
          {{ isLoading ? 'Guardando...' : 'Guardar Ticket' }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .ticket-dialog { min-width: 500px; }
    [mat-dialog-title] {
      display: flex; align-items: center; gap: 10px;
      padding: 20px 24px 12px; margin: 0;
    }
    .dialog-title-icon { color: #3949AB; font-size: 28px; width: 28px; height: 28px; }
    .ticket-form {
      display: flex; flex-direction: column; gap: 8px;
      padding: 16px 0;
    }
    mat-dialog-content { padding: 0 24px; max-height: 65vh; }
    mat-dialog-actions { padding: 12px 24px 20px; gap: 8px; }
    .priority-icon { font-size: 14px; width: 14px; height: 14px; margin-right: 6px; }
    .priority-baja  { color: #16A34A; }
    .priority-media { color: #D97706; }
    .priority-alta  { color: #DC2626; }
    .btn-spinner { display: inline-block; margin-right: 6px; }
    mat-icon[matPrefix] { color: #64748B; margin-right: 4px; }

    @media (max-width: 599px) {
      .ticket-dialog { min-width: unset; }
    }
  `]
})
export class TicketFormDialogComponent {
  form: FormGroup;
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    private dialogRef: MatDialogRef<TicketFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TicketFormData
  ) {
    this.form = this.fb.group({
      titulo:      ['', [Validators.required, Validators.minLength(5), Validators.maxLength(120)]],
      prioridad:   ['2'],
      descripcion: ['', Validators.required]
    });
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.alert.showValidationError('El título y la descripción son obligatorios.');
      return;
    }

    if (this.data.rol === 'cliente' && this.data.pendientesCount >= 6) {
      this.alert.showWarning(
        'Límite alcanzado',
        'Has alcanzado el límite de 6 tickets pendientes. Resuelve algunos antes de crear nuevos.'
      );
      this.dialogRef.close(false);
      return;
    }

    const body = {
      titulo: this.form.value.titulo.trim(),
      descripcionInicial: this.form.value.descripcion.trim(),
      prioridadId: Number(this.form.value.prioridad)
    };

    this.isLoading = true;
    this.alert.showLoading('Creando ticket...');

    try {
      await firstValueFrom(this.http.post('http://localhost:8080/api/tickets', body));
      this.alert.closeLoading();
      this.alert.showSuccess('¡Ticket creado!', 'Tu ticket ha sido registrado exitosamente.');
      this.dialogRef.close(true);
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Error', err?.error?.message || 'No se pudo crear el ticket.');
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
