import { Component, inject } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { MatListItem, MatListItemIcon, MatNavList } from '@angular/material/list';
import { RouterLink } from '@angular/router';
import { exhaustMap } from 'rxjs';
import { DialogService } from '../../../../shared/services/dialog.service';
import { ThemeService } from '../../../../shared/services/theme.service';
import { routePaths } from '../../../../shared/util/route-paths';
import { AuthService } from '../../../auth/services/auth.service';

@Component({
  selector: 'app-mobile-actions',
  imports: [MatIcon, MatListItem, MatListItemIcon, MatNavList, RouterLink],
  templateUrl: './mobile-actions.component.html',
  styleUrl: './mobile-actions.component.scss',
})
export class MobileActionsComponent {
  // DEPENDENCIES
  private readonly authService = inject(AuthService);
  private readonly dialogService = inject(DialogService);
  protected readonly themeService = inject(ThemeService);

  // STATE
  protected readonly routePaths = routePaths;

  // ACTIONS
  protected logout(): void {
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
