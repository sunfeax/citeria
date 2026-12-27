import { Component, computed, inject, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  applyEach,
  form,
  FormField,
  FormRoot,
  hidden,
  required,
  validate,
} from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { concat, firstValueFrom, forkJoin, Observable, tap, toArray } from 'rxjs';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { getFieldError, handleSubmitError } from '../../../../shared/util/form-errors';
import { SessionStore } from '../../../auth/session.store';
import { WEEK } from '../../../specialist/data/week';
import { DayOfWeek, WorkingHours } from '../../../specialist/models/specialist-detail';
import { SpecialistService } from '../../../specialist/services/specialist.service';
import { WorkingHoursService } from '../../services/working-hours.service';

const DEFAULT_START = '09:00';
const DEFAULT_END = '17:00';

interface DayRow {
  day: DayOfWeek;
  isWorking: boolean;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'app-working-hours',
  imports: [
    FormField,
    FormRoot,
    MatButton,
    MatError,
    MatFormField,
    MatIcon,
    MatInput,
    MatLabel,
    MatProgressBar,
    MatProgressSpinner,
    MatSlideToggle,
  ],
  templateUrl: './working-hours.component.html',
  styleUrl: './working-hours.component.scss',
})
export class WorkingHoursComponent {
  // DEPENDENCIES
  private readonly workingHoursService = inject(WorkingHoursService);
  private readonly specialistService = inject(SpecialistService);
  private readonly sessionStore = inject(SessionStore);
  private readonly snackbarService = inject(SnackbarService);

  // STATE
  protected readonly getFieldError = getFieldError;
  protected readonly week = WEEK;

  // DATA
  protected readonly scheduleRes = rxResource({
    params: () => this.sessionStore.user()?.id,
    stream: ({ params }) =>
      forkJoin({
        hours: this.workingHoursService.getAll(params),
        detail: this.specialistService.getDetail(params),
      }),
  });

  // COMPUTED
  private readonly loaded = computed(() =>
    this.scheduleRes.hasValue() ? this.scheduleRes.value() : null,
  );
  private readonly saved = linkedSignal(() => this.loaded()?.hours ?? []);
  protected readonly timeZone = computed(() => this.loaded()?.detail.timeZone ?? null);
  protected readonly hasWorkingDay = computed(() =>
    this.saved().some(item => item.isActive),
  );
  private readonly model = linkedSignal(() => ({
    days: this.toRows(this.loaded()?.hours ?? []),
  }));
  protected readonly hoursForm = form(
    this.model,
    s => {
      applyEach(s.days, row => {
        hidden(row.startTime, { when: ({ valueOf }) => !valueOf(row.isWorking) });
        hidden(row.endTime, { when: ({ valueOf }) => !valueOf(row.isWorking) });
        required(row.startTime);
        required(row.endTime);
        validate(row.endTime, ({ value, valueOf }) =>
          value() && valueOf(row.startTime) && value() <= valueOf(row.startTime)
            ? { kind: 'timeOrder', message: 'Must be after the start' }
            : undefined,
        );
      });
    },
    {
      submission: {
        action: async field => {
          try {
            await firstValueFrom(concat(...this.changes()).pipe(toArray()));
            this.hoursForm().reset();
            this.snackbarService.success('Your working hours have been updated.');
          } catch (err) {
            return handleSubmitError(
              field,
              err,
              'Unable to save working hours.',
              message => this.snackbarService.error(message),
            );
          }
          return undefined;
        },
      },
    },
  );

  // HELPERS
  private toRows(hours: WorkingHours[]): DayRow[] {
    return WEEK.map(({ day }) => {
      const item = hours.find(entry => entry.dayOfWeek === day);
      return {
        day,
        isWorking: item?.isActive ?? false,
        startTime: item?.startTime.slice(0, 5) ?? DEFAULT_START,
        endTime: item?.endTime.slice(0, 5) ?? DEFAULT_END,
      };
    });
  }

  private changes(): Observable<WorkingHours>[] {
    const savedRows = this.toRows(this.saved());
    return this.model().days.flatMap((row, index) => {
      const request = this.changeRequest(row, savedRows[index]);
      return request ? [request.pipe(tap(item => this.remember(item)))] : [];
    });
  }

  private changeRequest(row: DayRow, savedRow: DayRow): Observable<WorkingHours> | null {
    const id = this.saved().find(item => item.dayOfWeek === row.day)?.id;
    const { startTime, endTime, isWorking } = row;

    if (!isWorking) {
      return id && savedRow.isWorking
        ? this.workingHoursService.update(id, { isActive: false })
        : null;
    }
    if (!id) {
      return this.workingHoursService.create({ dayOfWeek: row.day, startTime, endTime });
    }
    return savedRow.isWorking &&
      savedRow.startTime === startTime &&
      savedRow.endTime === endTime
      ? null
      : this.workingHoursService.update(id, { startTime, endTime, isActive: true });
  }

  private remember(item: WorkingHours): void {
    this.saved.update(items => [...items.filter(({ id }) => id !== item.id), item]);
  }
}
