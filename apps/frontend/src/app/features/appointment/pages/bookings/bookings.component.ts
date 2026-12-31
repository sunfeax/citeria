import { BreakpointObserver } from '@angular/cdk/layout';
import { CurrencyPipe, formatDate } from '@angular/common';
import {
  Component,
  ElementRef,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import {
  rxResource,
  takeUntilDestroyed,
  toObservable,
  toSignal,
} from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatOption } from '@angular/material/core';
import {
  MatDatepickerToggle,
  MatDateRangeInput,
  MatDateRangePicker,
  MatEndDate,
  MatStartDate,
} from '@angular/material/datepicker';
import { MatFormField, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSelect } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { EMPTY, Observable, filter, finalize, interval, map, switchMap, tap } from 'rxjs';
import { PageableContent } from '../../../../shared/models/pageable';
import { DialogService } from '../../../../shared/services/dialog.service';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { provideAppDateAdapter } from '../../../../shared/util/app-date-adapter';
import {
  addDays,
  dateKeyInZone,
  startOfDayInZone,
  timeInZone,
} from '../../../../shared/util/zoned-date';
import { routePaths } from '../../../../shared/util/route-paths';
import { UserType } from '../../../auth/models/user-type';
import { SessionStore } from '../../../auth/session.store';
import {
  Appointment,
  AppointmentFilters,
  AppointmentStatus,
} from '../../models/appointment';
import { AppointmentService } from '../../services/appointment.service';
import { BookingBadgeStore } from '../../services/booking-badge.store';

const REFRESH_INTERVAL_MS = 5000;
const TABLET_QUERY = '(min-width: 600px)';

type AppointmentPage = PageableContent<Appointment>;
type ActionKey = 'accept' | 'reject' | 'pay' | 'cancel' | 'complete';
type StatusTone = 'warning' | 'info' | 'success' | 'neutral' | 'muted';

interface ActionView {
  key: ActionKey;
  label: string;
  icon: string;
  appearance: 'filled' | 'outlined' | 'text';
}

const STATUS_VIEW: Record<AppointmentStatus, { label: string; tone: StatusTone }> = {
  [AppointmentStatus.PENDING]: { label: 'Pending', tone: 'warning' },
  [AppointmentStatus.AWAITING_PAYMENT]: { label: 'Awaiting payment', tone: 'info' },
  [AppointmentStatus.CONFIRMED]: { label: 'Confirmed', tone: 'success' },
  [AppointmentStatus.COMPLETED]: { label: 'Completed', tone: 'neutral' },
  [AppointmentStatus.CANCELLED]: { label: 'Cancelled', tone: 'muted' },
  [AppointmentStatus.REJECTED]: { label: 'Rejected', tone: 'muted' },
  [AppointmentStatus.EXPIRED]: { label: 'Expired', tone: 'muted' },
};

@Component({
  selector: 'app-bookings',
  imports: [
    CurrencyPipe,
    FormsModule,
    MatButton,
    MatIconButton,
    MatFormField,
    MatDateRangeInput,
    MatDateRangePicker,
    MatDatepickerToggle,
    MatEndDate,
    MatStartDate,
    MatSuffix,
    MatIcon,
    MatOption,
    MatPaginator,
    MatProgressBar,
    MatProgressSpinner,
    MatSelect,
    RouterLink,
  ],
  providers: [provideAppDateAdapter()],
  templateUrl: './bookings.component.html',
  styleUrl: './bookings.component.scss',
})
export class BookingsComponent {
  /** INJECTORS */
  private readonly appointmentService = inject(AppointmentService);
  private readonly bookingBadgeStore = inject(BookingBadgeStore);
  private readonly sessionStore = inject(SessionStore);
  private readonly dialogService = inject(DialogService);
  private readonly snackbarService = inject(SnackbarService);

  /** DATA */
  protected readonly routePaths = routePaths;
  protected readonly statusOptions = [
    { value: '', label: 'All statuses' },
    ...Object.values(AppointmentStatus).map(value => ({
      value,
      label: STATUS_VIEW[value].label,
    })),
  ];
  protected readonly sortOptions = [
    { value: 'startTime,desc', label: 'Latest first' },
    { value: 'startTime,asc', label: 'Earliest first' },
    { value: 'createdAt,desc', label: 'Recently booked' },
  ];

  readonly status = signal<AppointmentStatus | ''>('');
  readonly rangeStart = signal<Date | null>(null);
  readonly rangeEnd = signal<Date | null>(null);
  readonly sort = signal(this.sortOptions[0].value);
  readonly busyId = signal<string | null>(null);
  readonly areControlsOpen = signal(false);
  readonly isPhone = toSignal(
    inject(BreakpointObserver)
      .observe(TABLET_QUERY)
      .pipe(map(({ matches }) => !matches)),
    { initialValue: false },
  );
  readonly timeZone = signal(Intl.DateTimeFormat().resolvedOptions().timeZone);

  private readonly filters = computed<AppointmentFilters>(() => ({
    status: this.status(),
    from: this.rangeStart() ? this.startOfDay(this.rangeStart()!) : '',
    to: this.rangeStart() ? this.endOfDay(this.rangeEnd() ?? this.rangeStart()!) : '',
    sort: this.sort(),
  }));

  protected readonly isSpecialist = computed(
    () => this.sessionStore.user()?.type === UserType.SPECIALIST,
  );

  readonly hasFilters = computed(() => {
    const { status, from, to } = this.filters();
    return status !== '' || from !== '' || to !== '';
  });

  readonly hasCustomControls = computed(
    () => this.status() !== '' || this.sort() !== this.sortOptions[0].value,
  );

  readonly filterSummary = computed(() => {
    const status = this.status();
    const statusLabel = status ? STATUS_VIEW[status].label : 'All statuses';
    const dates = this.rangeLabel(this.rangeStart(), this.rangeEnd());
    return dates ? `${dates} · ${statusLabel}` : statusLabel;
  });

  private readonly listTop = viewChild.required<ElementRef<HTMLElement>>('listTop');
  readonly page = linkedSignal({ source: this.filters, computation: () => 0 });
  readonly size = signal(10);
  readonly sizeOptions = [5, 10, 20, 50];

  private readonly appointmentsRes = rxResource({
    params: () => ({ page: this.page(), size: this.size(), filters: this.filters() }),
    stream: ({ params }) =>
      this.appointmentService
        .getList(params.page, params.size, params.filters)
        .pipe(tap(({ content }) => content[0] && this.timeZone.set(content[0].timeZone))),
  });

  private readonly lastPage = linkedSignal<
    AppointmentPage | undefined,
    AppointmentPage | undefined
  >({
    source: () =>
      this.appointmentsRes.hasValue() ? this.appointmentsRes.value() : undefined,
    computation: (value, previous) => value ?? previous?.value,
  });

  readonly isLoading = computed(
    () =>
      this.appointmentsRes.status() === 'loading' ||
      (this.appointmentsRes.isLoading() && !this.lastPage()),
  );
  readonly loadFailed = computed(() => this.appointmentsRes.status() === 'error');
  readonly hasLoaded = computed(() => this.lastPage() !== undefined);
  readonly appointments = computed(() => this.lastPage()?.content ?? []);
  readonly totalElements = computed(() => this.lastPage()?.totalElements ?? 0);
  private readonly isAwaitingReply = computed(() =>
    this.appointments().some(
      ({ status }) =>
        status === AppointmentStatus.PENDING ||
        status === AppointmentStatus.AWAITING_PAYMENT,
    ),
  );

  constructor() {
    this.refreshWhileAwaitingReply();
  }

  /** EFFECTS */
  private refreshWhileAwaitingReply(): void {
    toObservable(this.isAwaitingReply)
      .pipe(
        switchMap(isAwaiting => (isAwaiting ? interval(REFRESH_INTERVAL_MS) : EMPTY)),
        filter(() => document.visibilityState === 'visible' && this.busyId() === null),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.appointmentsRes.reload();
        this.bookingBadgeStore.refresh();
      });
  }

  /** ACTIONS */
  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.size.set(event.pageSize);
    this.listTop().nativeElement.scrollIntoView();
  }

  retry(): void {
    this.appointmentsRes.reload();
  }

  clearFilters(): void {
    this.status.set('');
    this.rangeStart.set(null);
    this.rangeEnd.set(null);
  }

  statusView(appointment: Appointment): { label: string; tone: StatusTone } {
    return STATUS_VIEW[appointment.status];
  }

  dayLabel(appointment: Appointment): string {
    const day = dateKeyInZone(appointment.startTime, appointment.timeZone);
    const today = dateKeyInZone(new Date(), appointment.timeZone);
    const isThisYear = day.slice(0, 4) === today.slice(0, 4);
    return this.formatDay(day, isThisYear ? 'EEE, d MMM' : 'EEE, d MMM y');
  }

  timeLabel({ startTime, endTime, timeZone }: Appointment): string {
    return `${timeInZone(startTime, timeZone)}–${timeInZone(endTime, timeZone)}`;
  }

  durationMinutes({ startTime, endTime }: Appointment): number {
    return (Date.parse(endTime) - Date.parse(startTime)) / 60_000;
  }

  deadlineLabel(deadline: string, timeZone: string): string {
    const day = this.formatDay(dateKeyInZone(deadline, timeZone), 'd MMM');
    return `${day}, ${timeInZone(deadline, timeZone)}`;
  }

  counterparty(appointment: Appointment): string {
    return this.isSpecialistSide(appointment)
      ? appointment.clientName
      : appointment.specialistName;
  }

  counterpartyRole(appointment: Appointment): string {
    return this.isSpecialistSide(appointment) ? 'Client' : 'Specialist';
  }

  actionsFor(appointment: Appointment): ActionView[] {
    const { status } = appointment;
    if (this.isSpecialistSide(appointment)) {
      switch (status) {
        case AppointmentStatus.PENDING:
          return [
            { key: 'accept', label: 'Accept', icon: 'check', appearance: 'filled' },
            { key: 'reject', label: 'Decline', icon: 'close', appearance: 'outlined' },
          ];
        case AppointmentStatus.AWAITING_PAYMENT:
          return [
            {
              key: 'cancel',
              label: 'Cancel',
              icon: 'event_busy',
              appearance: 'outlined',
            },
          ];
        case AppointmentStatus.CONFIRMED:
          return [
            {
              key: 'complete',
              label: 'Mark as done',
              icon: 'done_all',
              appearance: 'filled',
            },
            {
              key: 'cancel',
              label: 'Cancel',
              icon: 'event_busy',
              appearance: 'outlined',
            },
          ];
        default:
          return [];
      }
    }
    if (this.isClientSide(appointment)) {
      switch (status) {
        case AppointmentStatus.PENDING:
          return [
            {
              key: 'cancel',
              label: 'Cancel request',
              icon: 'event_busy',
              appearance: 'outlined',
            },
          ];
        case AppointmentStatus.AWAITING_PAYMENT:
          return [
            { key: 'pay', label: 'Pay now', icon: 'credit_card', appearance: 'filled' },
            {
              key: 'cancel',
              label: 'Cancel',
              icon: 'event_busy',
              appearance: 'outlined',
            },
          ];
        case AppointmentStatus.CONFIRMED:
          return [
            {
              key: 'cancel',
              label: 'Cancel',
              icon: 'event_busy',
              appearance: 'outlined',
            },
          ];
        default:
          return [];
      }
    }
    return [];
  }

  run(appointment: Appointment, action: ActionKey): void {
    switch (action) {
      case 'accept':
        this.perform(
          appointment,
          this.appointmentService.accept(appointment.id),
          'Request accepted.',
        );
        return;
      case 'complete':
        this.perform(
          appointment,
          this.appointmentService.complete(appointment.id),
          'Visit marked as completed.',
        );
        return;
      case 'reject':
        this.confirmThenPerform(
          appointment,
          {
            title: 'Decline this request',
            message: `${appointment.clientName} will be notified that the request was declined.`,
            confirmText: 'Decline',
            variant: 'danger',
          },
          () => this.appointmentService.reject(appointment.id),
          'Request declined.',
        );
        return;
      case 'cancel':
        this.confirmThenPerform(
          appointment,
          {
            title: 'Cancel this booking',
            message: 'The time slot will be released. This cannot be undone.',
            confirmText: 'Cancel booking',
            cancelText: 'Keep it',
            variant: 'danger',
          },
          () => this.appointmentService.cancel(appointment.id),
          'Booking cancelled.',
        );
        return;
      case 'pay':
        this.confirmThenPerform(
          appointment,
          {
            title: 'Pay for this visit',
            message: `€${appointment.priceAmount.toFixed(2)} will be charged to confirm ${appointment.offeringName}. This is a demo payment, no card is charged.`,
            confirmText: 'Pay',
            variant: 'info',
          },
          () => this.appointmentService.pay(appointment.id),
          'Payment received. Your visit is confirmed.',
        );
        return;
    }
  }

  /** HELPERS */
  private isSpecialistSide(appointment: Appointment): boolean {
    return this.sessionStore.user()?.id === appointment.specialistId;
  }

  private isClientSide(appointment: Appointment): boolean {
    return this.sessionStore.user()?.id === appointment.clientId;
  }

  private startOfDay(date: Date): string {
    return startOfDayInZone(this.pickedDay(date), this.timeZone());
  }

  private endOfDay(date: Date): string {
    return startOfDayInZone(addDays(this.pickedDay(date), 1), this.timeZone());
  }

  private pickedDay(date: Date): string {
    return formatDate(date, 'yyyy-MM-dd', 'en-US');
  }

  private rangeLabel(start: Date | null, end: Date | null): string {
    if (!start) {
      return '';
    }
    const first = formatDate(start, 'd MMM', 'en-US');
    const last = formatDate(end ?? start, 'd MMM', 'en-US');
    if (first === last) {
      return first;
    }
    const isSameMonth = start.getMonth() === end?.getMonth();
    return `${isSameMonth ? start.getDate() : first} – ${last}`;
  }

  private formatDay(dateKey: string, format: string): string {
    return formatDate(`${dateKey}T00:00:00Z`, format, 'en-US', 'UTC');
  }

  private confirmThenPerform(
    appointment: Appointment,
    dialog: Parameters<DialogService['confirm']>[0],
    request: () => Observable<Appointment>,
    successMessage: string,
  ): void {
    this.dialogService.confirm(dialog).subscribe(() => {
      this.perform(appointment, request(), successMessage);
    });
  }

  private perform(
    appointment: Appointment,
    request: Observable<Appointment>,
    successMessage: string,
  ): void {
    this.busyId.set(appointment.id);
    request.pipe(finalize(() => this.busyId.set(null))).subscribe({
      next: () => {
        this.snackbarService.success(successMessage);
        this.appointmentsRes.reload();
        this.bookingBadgeStore.refresh();
      },
      error: err => {
        this.snackbarService.requestError(err, 'Unable to update the booking.');
        this.appointmentsRes.reload();
      },
    });
  }
}
