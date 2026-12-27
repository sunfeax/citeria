import { Routes } from '@angular/router';
import { accessGuard } from './core/guards/access.guard';
import { specialistGuard } from './core/guards/specialist.guard';
import { MainLayoutComponent } from './shared/layout/main-layout/main-layout.component';
import { SidebarLayoutComponent } from './shared/layout/sidebar-layout/sidebar-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Citeria — Find your next specialist',
        loadComponent: () =>
          import('./features/home/pages/home/home.component').then(m => m.HomeComponent),
      },
    ],
  },
  {
    path: '',
    component: SidebarLayoutComponent,
    children: [
      {
        path: 'profile',
        canActivate: [accessGuard],
        loadComponent: () =>
          import('./features/profile/pages/profile/profile.component').then(
            m => m.ProfileComponent,
          ),
      },
      {
        path: 'offerings',
        loadComponent: () =>
          import('./features/offering/pages/offering/offering.component').then(
            m => m.OfferingComponent,
          ),
      },
      {
        path: 'bookings',
        title: 'My bookings — Citeria',
        canActivate: [accessGuard],
        loadComponent: () =>
          import('./features/appointment/pages/bookings/bookings.component').then(
            m => m.BookingsComponent,
          ),
      },
      {
        path: 'my-services',
        title: 'My services — Citeria',
        canActivate: [accessGuard, specialistGuard],
        loadComponent: () =>
          import('./features/cabinet/pages/my-services/my-services.component').then(
            m => m.MyServicesComponent,
          ),
      },
      {
        path: 'help',
        title: 'Help — Citeria',
        loadComponent: () =>
          import('./features/help/pages/help/help.component').then(m => m.HelpComponent),
      },
      {
        path: 'specialists/:id',
        loadComponent: () =>
          import('./features/specialist/pages/specialist/specialist.component').then(
            m => m.SpecialistComponent,
          ),
      },
    ],
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/pages/forgot-password/forgot-password.component').then(
        m => m.ForgotPasswordComponent,
      ),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/pages/register/register.component').then(
        m => m.RegisterComponent,
      ),
  },
  {
    path: '**',
    component: SidebarLayoutComponent,
    children: [
      {
        path: '',
        title: 'Page not found — Citeria',
        loadComponent: () =>
          import('./features/not-found/pages/not-found/not-found.component').then(
            m => m.NotFoundComponent,
          ),
      },
    ],
  },
];
