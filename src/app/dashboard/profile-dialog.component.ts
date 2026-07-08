import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../core/auth';
import { User } from '../core/models/user';
import { AlertService } from '../shared/services/alert.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-profile-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatProgressSpinnerModule, MatDividerModule
  ],
  template: `
    <div class="profile-dialog">
      <div class="profile-header" mat-dialog-title>
        <div class="profile-avatar">
          <span>{{ data.user.nombre?.charAt(0) || '?' }}</span>
        </div>
        <div>
          <h2>Mi Perfil</h2>
          <p class="profile-subtitle">Actualiza tus datos personales</p>
        </div>
      </div>
      <mat-divider></mat-divider>

      <mat-dialog-content>
        <form [formGroup]="form" class="profile-form">
          <mat-form-field appearance="outline">
            <mat-label>Nombre completo</mat-label>
            <input matInput formControlName="nombre" placeholder="Tu nombre">
            <mat-icon matPrefix>badge</mat-icon>
            <mat-error *ngIf="form.get('nombre')?.hasError('required')">El nombre es obligatorio</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Correo electrónico</mat-label>
            <input matInput formControlName="email" type="email" placeholder="tu@email.com">
            <mat-icon matPrefix>alternate_email</mat-icon>
            <mat-error *ngIf="form.get('email')?.hasError('required')">El correo es obligatorio</mat-error>
            <mat-error *ngIf="form.get('email')?.hasError('email')">Correo inválido</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Nueva contraseña (dejar vacío para mantener)</mat-label>
            <input matInput formControlName="password" [type]="hidePass ? 'password' : 'text'"
              placeholder="Mínimo 4 caracteres">
            <mat-icon matPrefix>lock_outline</mat-icon>
            <button mat-icon-button matSuffix type="button" (click)="hidePass = !hidePass">
              <mat-icon>{{ hidePass ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-error *ngIf="form.get('password')?.hasError('minlength')">Mínimo 4 caracteres</mat-error>
          </mat-form-field>

          <div class="profile-rol-info">
            <mat-icon>manage_accounts</mat-icon>
            <span>Rol: <strong>{{ data.user.rol }}</strong></span>
          </div>
        </form>
      </mat-dialog-content>

      <mat-divider></mat-divider>
      <mat-dialog-actions align="end">
        <button mat-stroked-button mat-dialog-close [disabled]="isLoading">
          <mat-icon>close</mat-icon> Cancelar
        </button>
        <button mat-raised-button color="primary" (click)="guardar()"
          [disabled]="isLoading">
          <mat-spinner diameter="18" *ngIf="isLoading" class="btn-spinner"></mat-spinner>
          <mat-icon *ngIf="!isLoading">save</mat-icon>
          {{ isLoading ? 'Guardando...' : 'Guardar cambios' }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .profile-dialog { min-width: 420px; }
    .profile-header {
      display: flex; align-items: center; gap: 16px;
      padding: 24px 24px 12px; margin: 0;
    }
    .profile-avatar {
      width: 52px; height: 52px; border-radius: 50%;
      background: linear-gradient(135deg, #3949AB, #5C6BC0);
      color: #fff; display: flex; align-items: center;
      justify-content: center; font-size: 22px; font-weight: 700;
      flex-shrink: 0;
    }
    .profile-header h2 { margin: 0; font-size: 20px; font-weight: 700; }
    .profile-subtitle { margin: 4px 0 0; font-size: 13px; color: #64748B; }
    .profile-form { display: flex; flex-direction: column; gap: 4px; padding: 16px 0; }
    mat-dialog-content { padding: 0 24px; max-height: 70vh; }
    mat-dialog-actions { padding: 12px 24px 20px; gap: 8px; }
    .btn-spinner { display: inline-block; margin-right: 6px; }
    mat-icon[matPrefix] { color: #64748B; margin-right: 4px; }
    .profile-rol-info {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 12px; background: #F8FAFC;
      border-radius: 8px; font-size: 13px; color: #475569;
      margin-top: 8px; border: 1px solid #E2E8F0;
    }
    .profile-rol-info mat-icon { color: #3949AB; font-size: 18px; width: 18px; }
    @media (max-width: 480px) {
      .profile-dialog { min-width: unset; }
    }
  `]
})
export class ProfileDialogComponent {
  form: FormGroup;
  isLoading = false;
  hidePass = true;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private auth: AuthService,
    private alert: AlertService,
    private dialogRef: MatDialogRef<ProfileDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { user: User }
  ) {
    this.form = this.fb.group({
      nombre:   [data.user.nombre || '', Validators.required],
      email:    [data.user.email || '', [Validators.required, Validators.email]],
      password: ['', [Validators.minLength(4)]]
    });
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.alert.showValidationError('Corrige los campos marcados en rojo.');
      return;
    }

    const body: any = {
      nombre: this.form.value.nombre,
      email: this.form.value.email
    };
    if (this.form.value.password) {
      body.password = this.form.value.password;
    }

    this.isLoading = true;
    this.alert.showLoading('Actualizando perfil...');

    try {
      await firstValueFrom(
        this.http.put(`http://localhost:8080/api/usuarios/${this.data.user.usuarioId}`, body)
      );
      const updatedUser: User = {
        ...this.data.user,
        nombre: body.nombre,
        email: body.email
      };
      localStorage.setItem('currentUser', JSON.stringify(updatedUser));
      this.alert.closeLoading();
      this.alert.showSuccess('Perfil actualizado', 'Tus datos fueron guardados correctamente.');
      this.dialogRef.close(true);
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Error', err?.error?.message || 'No se pudo actualizar el perfil.');
    } finally {
      this.isLoading = false;
    }
  }
}
