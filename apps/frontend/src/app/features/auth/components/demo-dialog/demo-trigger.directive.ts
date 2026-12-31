import { Directive, inject, input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { DemoDialogData } from '../../models/demo-login';
import { DemoDialogComponent } from './demo-dialog.component';

@Directive({
  selector: 'button[appDemoTrigger]',
  host: { type: 'button', 'aria-haspopup': 'dialog', '(click)': 'open()' },
})
export class DemoTriggerDirective {
  // DEPENDENCIES
  private readonly dialog = inject(MatDialog);

  // INPUTS
  readonly returnUrl = input<string | null>(null);

  // ACTIONS
  protected open(): void {
    this.dialog.open<DemoDialogComponent, DemoDialogData>(DemoDialogComponent, {
      data: { returnUrl: this.returnUrl() },
      width: 'min(36rem, calc(100vw - 2rem))',
    });
  }
}
