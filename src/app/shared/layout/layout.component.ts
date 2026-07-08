import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { map, shareReplay } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth';
import { User } from '../../core/models/user';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatSidenavModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatTooltipModule
  ],
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.css']
})
export class LayoutComponent implements OnInit {
  @ViewChild('sidenav') sidenav!: MatSidenav;

  currentUser: User | null = null;
  rol: string = '';
  isCollapsed = false;

  isHandset$: Observable<boolean>;

  constructor(
    private auth: AuthService,
    private router: Router,
    private breakpointObserver: BreakpointObserver
  ) {
    this.isHandset$ = this.breakpointObserver.observe(Breakpoints.Handset)
      .pipe(
        map(result => result.matches),
        shareReplay()
      );
  }

  ngOnInit(): void {
    this.currentUser = this.auth.getCurrentUser();
    if (!this.currentUser) {
      this.auth.logout();
      return;
    }
    this.rol = (this.currentUser.rol || '').trim().toLowerCase();
  }

  toggleSidenav(): void {
    this.isHandset$.subscribe(isHandset => {
      if (isHandset) {
        this.sidenav.toggle();
      } else {
        this.isCollapsed = !this.isCollapsed;
      }
    });
  }

  logout(): void {
    this.auth.logout();
  }

  getRolIcon(): string {
    const map: Record<string, string> = { admin: 'admin_panel_settings', agente: 'support_agent', cliente: 'person' };
    return map[this.rol] || 'person';
  }

  getRolLabel(): string {
    const map: Record<string, string> = { admin: 'Administrador', agente: 'Agente', cliente: 'Cliente' };
    return map[this.rol] || this.rol.toUpperCase();
  }
}
