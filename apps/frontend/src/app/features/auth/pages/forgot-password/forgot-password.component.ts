import { authReturnUrl } from '../../../../shared/util/auth-return-url';
import { BrandComponent } from '../../../../shared/components/brand/brand.component';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SUPPORT_EMAIL } from '../../../../core/config/support.config';
import { routePaths } from '../../../../shared/util/route-paths';

@Component({
  selector: 'app-forgot-password',
  imports: [BrandComponent, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent {
  /** ROUTES */
  readonly routePaths = routePaths;
  readonly supportEmail = SUPPORT_EMAIL;
  readonly returnUrl = authReturnUrl(
    inject(ActivatedRoute).snapshot.queryParamMap.get('returnUrl'),
  );
}
