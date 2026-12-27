import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PageableContent } from '../../../shared/models/pageable';
import { WorkingHours } from '../../specialist/models/specialist-detail';
import {
  WorkingHoursCreateRequest,
  WorkingHoursUpdateRequest,
} from '../models/working-hours-request';

@Service()
export class WorkingHoursService {
  // DEPENDENCIES
  private readonly http = inject(HttpClient);

  // STATE
  private readonly url = `${environment.baseUrl}/working-hours`;

  // ACTIONS
  getAll(specialistId: string): Observable<WorkingHours[]> {
    const params = new HttpParams().set('specialistId', specialistId).set('size', 7);
    return this.http
      .get<PageableContent<WorkingHours>>(this.url, { params })
      .pipe(map(page => page.content));
  }

  create(payload: WorkingHoursCreateRequest): Observable<WorkingHours> {
    return this.http.post<WorkingHours>(this.url, payload);
  }

  update(id: string, payload: WorkingHoursUpdateRequest): Observable<WorkingHours> {
    return this.http.patch<WorkingHours>(`${this.url}/${id}`, payload);
  }
}
