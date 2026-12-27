import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { EMPTY, expand, forkJoin, map, Observable, reduce } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PageableContent } from '../../../shared/models/pageable';
import { OfferingList } from '../../offering/models/offering-list';
import { OfferingRequest } from '../models/offering-request';

const PAGE_SIZE = 50;

@Service()
export class MyOfferingService {
  // DEPENDENCIES
  private readonly http = inject(HttpClient);

  // STATE
  private readonly url = `${environment.baseUrl}/offerings`;

  // ACTIONS
  getAll(specialistId: string): Observable<OfferingList[]> {
    return forkJoin([
      this.getByState(specialistId, true),
      this.getByState(specialistId, false),
    ]).pipe(map(([active, inactive]) => [...active, ...inactive]));
  }

  create(payload: OfferingRequest): Observable<OfferingList> {
    return this.http.post<OfferingList>(this.url, payload);
  }

  update(id: string, payload: OfferingRequest): Observable<OfferingList> {
    return this.http.patch<OfferingList>(`${this.url}/${id}`, payload);
  }

  deactivate(id: string): Observable<OfferingList> {
    return this.http.delete<OfferingList>(`${this.url}/${id}`);
  }

  restore(id: string): Observable<OfferingList> {
    return this.http.patch<OfferingList>(`${this.url}/${id}/restore`, null);
  }

  // HELPERS
  private getByState(specialistId: string, active: boolean): Observable<OfferingList[]> {
    return this.getPage(specialistId, active, 0).pipe(
      expand(page =>
        page.last ? EMPTY : this.getPage(specialistId, active, page.page + 1),
      ),
      reduce<PageableContent<OfferingList>, OfferingList[]>(
        (all, page) => [...all, ...page.content],
        [],
      ),
    );
  }

  private getPage(
    specialistId: string,
    active: boolean,
    page: number,
  ): Observable<PageableContent<OfferingList>> {
    const params = new HttpParams()
      .set('specialistId', specialistId)
      .set('active', active)
      .set('page', page)
      .set('size', PAGE_SIZE)
      .set('sort', 'name,asc');
    return this.http.get<PageableContent<OfferingList>>(this.url, { params });
  }
}
