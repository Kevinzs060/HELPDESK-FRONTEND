import { Injectable } from '@angular/core';
import Swal, { SweetAlertResult } from 'sweetalert2';

@Injectable({ providedIn: 'root' })
export class AlertService {

  // ─── LOADING ────────────────────────────────────────────────────────────────

  /** Muestra un loading bloqueante con spinner. No permite cierre manual. */
  showLoading(title: string = 'Procesando...', text?: string): void {
    Swal.fire({
      title,
      text,
      allowOutsideClick: false,
      allowEscapeKey: false,
      preConfirm: () => false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
      customClass: { popup: 'swal-loading-popup' }
    });
  }

  /** Cierra cualquier alerta SweetAlert2 abierta (incluyendo loading). */
  closeLoading(): void {
    Swal.close();
  }

  // ─── ÉXITO ──────────────────────────────────────────────────────────────────

  showSuccess(title: string, text?: string): void {
    Swal.fire({
      icon: 'success',
      title,
      text,
      timer: 2500,
      timerProgressBar: true,
      showConfirmButton: false,
      allowOutsideClick: true,
      customClass: { popup: 'animate-fade-up' }
    });
  }

  // ─── ERROR ──────────────────────────────────────────────────────────────────

  showError(title: string, text?: string): void {
    Swal.fire({
      icon: 'error',
      title,
      text: text || 'Por favor, intenta nuevamente.',
      confirmButtonText: 'Entendido',
      confirmButtonColor: '#E53935',
      customClass: { popup: 'animate-fade-up' }
    });
  }

  // ─── ADVERTENCIA ────────────────────────────────────────────────────────────

  showWarning(title: string, text?: string): void {
    Swal.fire({
      icon: 'warning',
      title,
      text,
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#D97706',
      customClass: { popup: 'animate-fade-up' }
    });
  }

  // ─── INFORMACIÓN ────────────────────────────────────────────────────────────

  showInfo(title: string, text?: string): void {
    Swal.fire({
      icon: 'info',
      title,
      text,
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#3949AB',
      customClass: { popup: 'animate-fade-up' }
    });
  }

  // ─── CONFIRMACIÓN DE ELIMINACIÓN ────────────────────────────────────────────

  async confirmDelete(itemName?: string): Promise<boolean> {
    const result: SweetAlertResult = await Swal.fire({
      icon: 'warning',
      title: '¿Eliminar?',
      text: itemName
        ? `¿Estás seguro de que deseas eliminar "${itemName}"? Esta acción no se puede deshacer.`
        : '¿Estás seguro? Esta acción no se puede deshacer.',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#E53935',
      cancelButtonColor: '#64748B',
      focusCancel: true,
      customClass: { popup: 'animate-fade-up' }
    });
    return result.isConfirmed;
  }

  // ─── CONFIRMACIÓN GENÉRICA ──────────────────────────────────────────────────

  async confirmAction(title: string, text: string, confirmText = 'Sí, confirmar'): Promise<boolean> {
    const result: SweetAlertResult = await Swal.fire({
      icon: 'question',
      title,
      text,
      showCancelButton: true,
      confirmButtonText: confirmText,
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#3949AB',
      cancelButtonColor: '#64748B',
      focusCancel: true,
      customClass: { popup: 'animate-fade-up popup-z-top' }
    });
    return result.isConfirmed;
  }

  // ─── CONFIRMACIÓN DE ACTUALIZACIÓN ──────────────────────────────────────────

  async confirmUpdate(itemName?: string): Promise<boolean> {
    const result: SweetAlertResult = await Swal.fire({
      icon: 'question',
      title: '¿Guardar cambios?',
      text: itemName
        ? `Se actualizará "${itemName}". ¿Deseas continuar?`
        : '¿Deseas guardar los cambios realizados?',
      showCancelButton: true,
      confirmButtonText: 'Sí, guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#3949AB',
      cancelButtonColor: '#64748B',
      customClass: { popup: 'animate-fade-up' }
    });
    return result.isConfirmed;
  }

  // ─── ERROR DE VALIDACIÓN ────────────────────────────────────────────────────

  showValidationError(message: string): void {
    Swal.fire({
      icon: 'warning',
      title: 'Formulario incompleto',
      text: message,
      confirmButtonText: 'Entendido',
      confirmButtonColor: '#D97706',
      timer: 3500,
      timerProgressBar: true,
      customClass: { popup: 'animate-fade-up' }
    });
  }

  // ─── UTILIDAD: Ejecutar operación con loading automático ─────────────────────

  /**
   * Envuelve una Promise con loading automático.
   * Muestra loading → espera la operación → cierra loading → muestra resultado.
   *
   * @example
   * await this.alert.withLoading(
   *   'Guardando ticket...',
   *   () => firstValueFrom(this.http.post(...)),
   *   'Ticket guardado correctamente'
   * );
   */
  async withLoading<T>(
    loadingTitle: string,
    operation: () => Promise<T>,
    successTitle?: string,
    successText?: string
  ): Promise<T | null> {
    this.showLoading(loadingTitle);
    try {
      const result = await operation();
      this.closeLoading();
      if (successTitle) {
        this.showSuccess(successTitle, successText);
      }
      return result;
    } catch (error: any) {
      this.closeLoading();
      const msg = error?.error?.message || error?.message || 'Ocurrió un error inesperado.';
      this.showError('Error', msg);
      return null;
    }
  }
}
