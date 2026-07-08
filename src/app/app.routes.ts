import { Routes } from '@angular/router';
import { LoginComponent } from './login/login';
import { LayoutComponent } from './shared/layout/layout.component';
import { DashboardComponent } from './dashboard/dashboard';
import { AdminComponent } from './admin/admin';
import { AuthGuard } from './core/auth-guard';
import { AdminGuard } from './core/admin-guard';

export const routes: Routes = [
    { path: '', redirectTo: '/login', pathMatch: 'full' },
    { path: 'login', component: LoginComponent },
    {
        path: '',
        component: LayoutComponent,
        canActivate: [AuthGuard],
        children: [
            { path: 'dashboard', component: DashboardComponent },
            { path: 'admin', component: AdminComponent, canActivate: [AdminGuard] }
        ]
    },
    { path: '**', redirectTo: '/login' }
];