import { CurrencyPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { filter, finalize, Observable } from 'rxjs';
import { DialogService } from '../../../../shared/services/dialog.service';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { SessionStore } from '../../../auth/session.store';
import { OfferingList } from '../../../offering/models/offering-list';
import { OfferingDialogComponent } from '../../components/offering-dialog/offering-dialog.component';
import { WorkingHoursComponent } from '../../components/working-hours/working-hours.component';
import { MyOfferingService } from '../../services/my-offering.service';

@Component({
  selector: 'app-my-services',
  imports: [
    CurrencyPipe,
    MatButton,
    MatIcon,
    MatProgressBar,
    MatProgressSpinner,
    NgTemplateOutlet,
    WorkingHoursComponent,
  ],
  templateUrl: './my-services.component.html',
  styleUrl: './my-services.component.scss',
})
export class MyServicesComponent {
  // DEPENDENCIES
  private readonly myOfferingService = inject(MyOfferingService);
  private readonly sessionStore = inject(SessionStore);
  private readonly dialogService = inject(DialogService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly matDialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  // STATE
  protected readonly busyId = signal<string | null>(null);

  // DATA
  protected readonly offeringsRes = rxResource({
    params: () => this.sessionStore.user()?.id,
    stream: ({ params }) => this.myOfferingService.getAll(params),
  });

  // COMPUTED
  protected readonly offerings = computed(() =>
    this.offeringsRes.hasValue() ? this.offeringsRes.value() : [],
  );
  protected readonly activeOfferings = computed(() =>
    this.offerings().filter(({ isActive }) => isActive),
  );
  protected readonly inactiveOfferings = computed(() =>
    this.offerings().filter(({ isActive }) => !isActive),
  );

  // ACTIONS
  protected openForm(offering: OfferingList | null): void {
    this.matDialog
      .open<OfferingDialogComponent, OfferingList | null, OfferingList>(
        OfferingDialogComponent,
        { data: offering, width: 'min(36rem, calc(100vw - 2rem))' },
      )
      .afterClosed()
      .pipe(
        filter(saved => saved !== undefined),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.snackbarService.success(
          offering ? 'Service updated.' : 'Service added to the catalog.',
        );
        this.offeringsRes.reload();
      });
  }

  protected deactivate(offering: OfferingList): void {
    this.dialogService
      .confirm({
        title: 'Deactivate this service',
        message: `${offering.name} will disappear from the catalog. Existing bookings stay, and you can restore the service later.`,
        confirmText: 'Deactivate',
        variant: 'danger',
      })
      .subscribe(() =>
        this.perform(
          offering,
          this.myOfferingService.deactivate(offering.id),
          'Service deactivated.',
        ),
      );
  }

  protected restore(offering: OfferingList): void {
    this.perform(
      offering,
      this.myOfferingService.restore(offering.id),
      'Service is back in the catalog.',
    );
  }

  private perform(
    offering: OfferingList,
    request: Observable<OfferingList>,
    successMessage: string,
  ): void {
    this.busyId.set(offering.id);
    request.pipe(finalize(() => this.busyId.set(null))).subscribe({
      next: () => {
        this.snackbarService.success(successMessage);
        this.offeringsRes.reload();
      },
      error: err =>
        this.snackbarService.requestError(err, 'Unable to update the service.'),
    });
  }
}
