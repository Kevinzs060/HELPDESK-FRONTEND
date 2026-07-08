import { Component, OnInit, Inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../core/auth';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AlertService } from '../shared/services/alert.service';
import { firstValueFrom } from 'rxjs';

// ─── Componente de diálogo de registro ────────────────────────────────────────
@Component({
  selector: 'app-register-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatDialogModule,
    MatTooltipModule
  ],
  template: `
    <div class="register-dialog">
      <h2 mat-dialog-title>
        <mat-icon class="dialog-icon">person_add</mat-icon>
        Crear cuenta
      </h2>

      <mat-dialog-content>
        <form [formGroup]="form" class="register-form">
          <mat-form-field appearance="outline">
            <mat-label>Nombre completo</mat-label>
            <input matInput formControlName="nombre" placeholder="Ej: Juan Pérez" autocomplete="name">
            <mat-icon matPrefix>badge</mat-icon>
            <mat-error *ngIf="form.get('nombre')?.hasError('required')">El nombre es obligatorio</mat-error>
            <mat-error *ngIf="form.get('nombre')?.hasError('minlength')">Mínimo 3 caracteres</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Correo electrónico</mat-label>
            <input matInput formControlName="email" type="email" placeholder="usuario@email.com" autocomplete="email">
            <mat-icon matPrefix>alternate_email</mat-icon>
            <mat-error *ngIf="form.get('email')?.hasError('required')">El correo es obligatorio</mat-error>
            <mat-error *ngIf="form.get('email')?.hasError('email')">Correo inválido</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Contraseña</mat-label>
            <input matInput formControlName="password" [type]="hidePassword ? 'password' : 'text'"
              placeholder="Mínimo 6 caracteres" autocomplete="new-password">
            <mat-icon matPrefix>lock</mat-icon>
            <button mat-icon-button matSuffix type="button" (click)="hidePassword = !hidePassword"
              [matTooltip]="hidePassword ? 'Mostrar contraseña' : 'Ocultar contraseña'">
              <mat-icon>{{ hidePassword ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-error *ngIf="form.get('password')?.hasError('required')">La contraseña es obligatoria</mat-error>
            <mat-error *ngIf="form.get('password')?.hasError('minlength')">Mínimo 6 caracteres</mat-error>
          </mat-form-field>
        </form>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-stroked-button mat-dialog-close [disabled]="isLoading">
          Cancelar
        </button>
        <button mat-raised-button color="primary" (click)="onSubmit()" [disabled]="isLoading">
          <mat-spinner diameter="18" *ngIf="isLoading" class="btn-spinner"></mat-spinner>
          <mat-icon *ngIf="!isLoading">how_to_reg</mat-icon>
          {{ isLoading ? 'Registrando...' : 'Crear cuenta' }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .register-dialog { padding: 8px; min-width: 380px; }
    [mat-dialog-title] { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
    .dialog-icon { color: #3949AB; }
    .register-form { display: flex; flex-direction: column; gap: 4px; padding-top: 8px; }
    mat-dialog-content { max-height: 70vh; }
    mat-dialog-actions { padding: 16px 0 0; gap: 8px; }
    .btn-spinner { display: inline-block; margin-right: 6px; }
    mat-icon[matPrefix] { margin-right: 4px; color: #64748B; }

    @media (max-width: 480px) {
      .register-dialog { min-width: unset; }
    }
  `]
})
export class RegisterDialogComponent {
  form: FormGroup;
  isLoading = false;
  hidePassword = true;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private alert: AlertService,
    private dialogRef: MatDialogRef<RegisterDialogComponent>
  ) {
    this.form = this.fb.group({
      nombre:   ['', [Validators.required, Validators.minLength(3)]],
      email:    ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.alert.showValidationError('Por favor completa todos los campos correctamente.');
      return;
    }

    const { nombre, email, password } = this.form.value;
    this.isLoading = true;
    this.alert.showLoading('Creando tu cuenta...');

    try {
      await firstValueFrom(this.auth.register(nombre, email, password));
      this.alert.closeLoading();
      this.alert.showSuccess('¡Cuenta creada!', 'Ya puedes iniciar sesión con tus datos.');
      this.dialogRef.close(true);
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Error al registrarse', err?.error?.message || 'Intenta con otro correo.');
    } finally {
      this.isLoading = false;
    }
  }
}

// ─── Componente Login principal ───────────────────────────────────────────────
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    MatDialogModule, MatTooltipModule
  ],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent implements OnInit {
  form: FormGroup;
  isLoading = false;
  hidePassword = true;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private dialog: MatDialog,
    private alert: AlertService
  ) {
    this.form = this.fb.group({
      email:    ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(1)]]
    });
  }

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      const user = this.auth.getCurrentUser();
      const rol = (user?.rol || '').trim().toLowerCase();
      this.router.navigate([rol === 'admin' ? '/admin' : '/dashboard']);
    }
  }

  async onLoginSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.alert.showValidationError('Ingresa tu correo y contraseña para continuar.');
      return;
    }

    const { email, password } = this.form.value;
    this.isLoading = true;
    this.alert.showLoading('Iniciando sesión...');

    try {
      const data = await firstValueFrom(this.auth.login(email, password));
      this.auth.setSession(data);
      this.alert.closeLoading();
      const rol = (data.rol || data.usuario?.rol || '').trim().toLowerCase();
      this.router.navigate([rol === 'admin' ? '/admin' : '/dashboard']);
    } catch (err: any) {
      this.alert.closeLoading();
      this.alert.showError('Acceso denegado', err?.error?.message || 'Credenciales incorrectas.');
    } finally {
      this.isLoading = false;
    }
  }

  openRegisterDialog(): void {
    this.dialog.open(RegisterDialogComponent, {
      width: '460px',
      maxWidth: '95vw',
      disableClose: false,
      panelClass: 'register-dialog-panel'
    });
  }
}