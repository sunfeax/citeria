import { BrandComponent } from '../../components/brand/brand.component';
import { Component, computed, inject, signal } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { exhaustMap } from 'rxjs';
import { BookingBadgeStore } from '../../../features/appointment/services/booking-badge.store';
import { SessionStore } from '../../../features/auth/session.store';
import { DialogService } from '../../services/dialog.service';
import { ThemeService } from '../../services/theme.service';
import { avatarUrl } from '../../util/avatar-url';
import { SIDEBAR_CONFIG } from '../../util/sidebar.config';
import { routePaths } from '../../util/route-paths';
import { AuthService } from './../../../features/auth/services/auth.service';

@Component({
  selector: 'app-sidebar',
  imports: [BrandComponent, MatIcon, MatIconButton, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  /** INJECTORS */
  private readonly authService = inject(AuthService);
  private readonly sessionStore = inject(SessionStore);
  private readonly dialogService = inject(DialogService);
  protected readonly bookingBadgeStore = inject(BookingBadgeStore);
  readonly themeService = inject(ThemeService);

  /** DATA */
  protected readonly sidebarData = computed(() => {
    const type = this.sessionStore.user()?.type;
    return SIDEBAR_CONFIG.filter(item => !item.userType || item.userType === type);
  });
  protected readonly routePaths = routePaths;
  isExpandedSidebar = signal<boolean>(true);
  protected readonly displayName = computed(() => {
    const user = this.sessionStore.user();
    if (!user) return 'Guest';
    return user.firstName?.trim() || user.email;
  });
  protected readonly avatarSrc = computed(() => {
    const user = this.sessionStore.user();
    return user ? avatarUrl(user.id, user.avatarVersion) : null;
  });

  toggleSidebar(): void {
    this.isExpandedSidebar.update(currentState => !currentState);
  }

  toggleTheme(): void {
    this.themeService.toggle();
  }

  logout(): void {
    this.dialogService
      .confirm({
        title: 'Logout',
        message: 'Do you want to sign out?',
        confirmText: 'Logout',
        variant: 'danger',
      })
      .pipe(exhaustMap(() => this.authService.logout()))
      .subscribe();
  }
}
