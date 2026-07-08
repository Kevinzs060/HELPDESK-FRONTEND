import { Component, Inject } from '@angular/core';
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
import { User } from '../core/models/user';
import { firstValueFrom } from 'rxjs';

export interface UserFormData {
  user?: User;
  currentAdminId: number;
}

@Component({
  selector: 'app-user-form-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatDividerModule
  ],
  template: `
    <div class="user-dialog">
      <h2 mat-dialog-title>
        <mat-icon class="dialog-icon">{{ data.user ? 'edit' : 'person_add' }}</mat-icon>
        {{ data.user ? 'Editar Usuario' : 'Nuevo Usuario' }}
      </h2>
      <mat-divider></mat-divider>

      <mat-dialog-content>
        <form [formGroup]="form" class="user-form">
          <mat-form-field appearance="outline">
            <mat-label>Nombre completo *</mat-label>
            <input matInput formControlName="nombre" placeholder="Ej: María González" id="user-nombre">
            <mat-icon matPrefix>badge</mat-icon>
            <mat-error *ngIf="form.get('nombre')?.hasError('required')">El nombre es obligatorio</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Correo electrónico *</mat-label>
            <input matInput formControlName="email" type="email" placeholder="usuario@empresa.com" id="user-email">
            <mat-icon matPrefix>alternate_email</mat-icon>
            <mat-error *ngIf="form.get('email')?.hasError('required')">El correo es obligatorio</mat-error>
            <mat-error *ngIf="form.get('email')?.hasError('email')">Correo inválido</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Rol del usuario</mat-label>
            <mat-select formControlName="rol" id="user-rol">
              <mat-option value="CLIENTE">
                <mat-icon>person</mat-icon> Cliente
              </mat-option>
              <mat-option value="AGENTE">
                <mat-icon>support_agent</mat-icon> Agente
              </mat-option>
              <mat-option value="ADMIN">
                <mat-icon>admin_panel_settings</mat-icon> Administrador
              </mat-option>
            </mat-select>
            <mat-icon matPrefix>manage_accounts</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>{{ data.user ? 'Nueva contraseña (dejar vacío para mantener)' : 'Contraseña *' }}</mat-label>
            <input matInput formControlName="password" [type]="hidePass ? 'password' : 'text'"
              placeholder="Mínimo 4 caracteres" id="user-password">
            <mat-icon matPrefix>lock_outline</mat-icon>
            <button mat-icon-button matSuffix type="button" (click)="hidePass = !hidePass">
              <mat-icon>{{ hidePass ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-error *ngIf="form.get('password')?.hasError('required')">La contraseña es obligatoria</mat-error>
            <mat-error *ngIf="form.get('password')?.hasError('minlength')">Mínimo 4 caracteres</mat-error>
          </mat-form-field>
        </form>
      </mat-dialog-content>

      <mat-divider></mat-divider>
      <mat-dialog-actions align="end">
        <button mat-stroked-button mat-dialog-close [disabled]="isLoading" id="btn-cancel-user">
          <mat-icon>close</mat-icon> Cancelar
        </button>
        <button mat-raised-button color="primary" (click)="guardar()"
          [disabled]="isLoading" id="btn-save-user">
          <mat-spinner diameter="18" *ngIf="isLoading" class="btn-spinner"></mat-spinner>
          <mat-icon *ngIf="!isLoading">{{ data.user ? 'save' : 'person_add' }}</mat-icon>
          {{ isLoading ? 'Guardando...' : (data.user ? 'Guardar cambios' : 'Crear usuario') }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .user-dialog { min-width: 420px; }
    [mat-dialog-title] {
      display: flex; align-items: center; gap: 10px;
      padding: 20px 24px 12px; margin: 0;
    }
    .dialog-icon { color: #3949AB; }
    .user-form { display: flex; flex-direction: column; gap: 4px; padding: 16px 0; }
    mat-dialog-content { padding: 0 24px; max-height: 70vh; }
    mat-dialog-actions { padding: 12px 24px 20px; gap: 8px; }
    .btn-spinner { display: inline-block; margin-right: 6px; }
    mat-icon[matPrefix] { color: #64748B; margin-right: 4px; }

    @media (max-width: 480px) {
      .user-dialog { min-width: unset; }
    }
  `]
})
export class UserFormDialogComponent {
  form: FormGroup;
  isLoading = false;
  hidePass = true;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private alert: AlertService,
    private dialogRef: MatDialogRef<UserFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: UserFormData
  ) {
    const isEdit = !!data.user;
    this.form = this.fb.group({
      nombre:   [data.user?.nombre || '', Validators.required],
      email:    [data.user?.email || '', [Validators.required, Validators.email]],
      rol:      [data.user?.rol?.toUpperCase() || 'CLIENTE'],
      password: ['', isEdit ? [Validators.minLength(4)] : [Validators.required, Validators.minLength(4)]]
    });
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.alert.showValidationError('Por favor completa todos los campos correctamente.');
      return;
    }

    const body = {
      nombre:   this.form.value.nombre,
      email:    this.form.value.email,
      rol:      this.form.value.rol,
      password: this.form.value.password
    };

    const isEdit = !!this.data.user;
    this.isLoading = true;
    this.alert.showLoading(isEdit ? 'Actualizando usuario...' : 'Creando usuario...');

    try {
      if (isEdit) {
        await firstValueFrom(
          this.http.put(`http://localhost:8080/api/usuarios/${this.data.user!.usuarioId}`, body)
        );
        this.alert.closeLoading();
        this.alert.showSuccess('Usuario actualizado', `Los datos de ${body.nombre} fueron guardados.`);
      } else {
        await firstValueFrom(this.http.post('http://localhost:8080/api/usuarios', body));
        this.alert.closeLoading();
        this.alert.showSuccess('Usuario creado', `${body.nombre} fue registrado correctamente.`);
      }
      this.isLoading = false;
      this.dialogRef.close(true);
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Error', err?.error?.message || 'No se pudo guardar el usuario.');
      this.isLoading = false;
    }
  }
}
