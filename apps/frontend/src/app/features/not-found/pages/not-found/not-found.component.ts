import { Component } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { routePaths } from '../../../../shared/util/route-paths';

@Component({
  selector: 'app-not-found',
  imports: [MatButton, MatIcon, RouterLink],
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.scss',
})
export class NotFoundComponent {
  protected readonly routePaths = routePaths;
}
