import { getCurrencySymbol } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  max,
  maxLength,
  min,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { firstValueFrom } from 'rxjs';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { getFieldError, handleSubmitError } from '../../../../shared/util/form-errors';
import { OfferingList } from '../../../offering/models/offering-list';
import { OfferingRequest } from '../../models/offering-request';
import { MyOfferingService } from '../../services/my-offering.service';

const DEFAULT_CURRENCY = 'EUR';

interface OfferingFormModel {
  name: string;
  description: string;
  durationMinutes: number | null;
  priceAmount: number | null;
}

@Component({
  selector: 'app-offering-dialog',
  imports: [
    FormField,
    FormRoot,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatProgressSpinner,
  ],
  templateUrl: './offering-dialog.component.html',
  styleUrl: './offering-dialog.component.scss',
})
export class OfferingDialogComponent {
  // DEPENDENCIES
  private readonly dialogRef =
    inject<MatDialogRef<OfferingDialogComponent, OfferingList>>(MatDialogRef);
  private readonly myOfferingService = inject(MyOfferingService);
  private readonly snackbarService = inject(SnackbarService);
  protected readonly offering = inject<OfferingList | null>(MAT_DIALOG_DATA);

  // STATE
  protected readonly getFieldError = getFieldError;
  protected readonly descriptionMaxLength = 500;
  private readonly currency = this.offering?.currency ?? DEFAULT_CURRENCY;
  protected readonly currencySymbol = getCurrencySymbol(this.currency, 'narrow');
  protected readonly model = signal<OfferingFormModel>({
    name: this.offering?.name ?? '',
    description: this.offering?.description ?? '',
    durationMinutes: this.offering?.durationMinutes ?? 60,
    priceAmount: this.offering?.priceAmount ?? null,
  });
  protected readonly offeringForm = form(
    this.model,
    s => {
      required(s.name);
      minLength(s.name, 3);
      maxLength(s.name, 120);
      validate(s.name, ({ value }) =>
        value() && value().trim().length < 3
          ? { kind: 'blank', message: 'Must be at least 3 characters' }
          : undefined,
      );
      maxLength(s.description, this.descriptionMaxLength);
      required(s.durationMinutes);
      min(s.durationMinutes, 15);
      max(s.durationMinutes, 480);
      validate(s.durationMinutes, ({ value }) =>
        value() !== null && !Number.isInteger(value())
          ? { kind: 'integer', message: 'Use whole minutes' }
          : undefined,
      );
      required(s.priceAmount);
      min(s.priceAmount, 0);
      max(s.priceAmount, 1_000_000);
      validate(s.priceAmount, ({ value }) => {
        const price = value();
        return price !== null && Number(price.toFixed(2)) !== price
          ? { kind: 'decimals', message: 'Use at most 2 decimals' }
          : undefined;
      });
    },
    {
      submission: {
        action: async field => {
          try {
            this.dialogRef.close(await firstValueFrom(this.save()));
          } catch (err) {
            return handleSubmitError(
              field,
              err,
              'Unable to save the service.',
              this.snackbarService,
            );
          }
          return undefined;
        },
      },
    },
  );

  // HELPERS
  private save() {
    const payload = this.payload();
    return this.offering
      ? this.myOfferingService.update(this.offering.id, payload)
      : this.myOfferingService.create(payload);
  }

  private payload(): OfferingRequest {
    const { name, description, durationMinutes, priceAmount } = this.model();
    return {
      name: name.trim(),
      description: description.trim(),
      durationMinutes: durationMinutes ?? 0,
      priceAmount: priceAmount ?? 0,
      currency: this.currency,
    };
  }
}
