import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { CanActivateFn, Router } from '@angular/router';
import type { BeautyOffer, OfferInput } from './offer-catalog.service';

export interface AdminProfile { name: string; email: string }
export interface AdminRequest {
  reference: string;
  customerName: string;
  mobile: string;
  email: string;
  service: string;
  preferredDate: string;
  preferredTime: string;
  requirements: string | null;
  status: string;
  createdAtUtc: string;
  internalNotes: string | null;
  confirmedDate: string | null;
  confirmedTime: string | null;
  updatedAtUtc: string | null;
}
export type AdminRequestStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
export interface AdminRequestUpdate {
  status: AdminRequestStatus;
  internalNotes: string | null;
  confirmedDate: string | null;
  confirmedTime: string | null;
}
export interface AdminRequestPage { items: AdminRequest[]; total: number; page: number; pageSize: number }
export interface AdminOrder {
  reference: string;
  customerName: string;
  mobile: string;
  email: string;
  notes: string | null;
  total: number;
  status: AdminRequestStatus;
  internalNotes: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  items: { productId: string; productName: string; size: string; unitPrice: number; quantity: number }[];
}
export interface AdminOrderPage { items: AdminOrder[]; total: number; page: number; pageSize: number }
export interface AdminLoginResult extends AdminProfile { mfaRequired: boolean; setupRequired: boolean }

export type CollectionKind = 'services' | 'products' | 'gallery';
export type CollectionItem = { id: string } & Record<string, string | number | boolean | string[]>;
export interface Subscriber { email: string; createdAtUtc: string }
export interface ContentField {
  key: string;
  page: string;
  section: string;
  label: string;
  kind: 'text' | 'lines' | 'image' | 'url' | 'email' | 'phone' | 'time' | 'day';
  maxLength: number;
  isRequired: boolean;
  value: string;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly postOptions = { headers: { 'X-Requested-With': 'XMLHttpRequest' } };

  me() { return this.http.get<AdminProfile>('/api/admin/me'); }
  login(email: string, password: string) {
    return this.http.post<AdminLoginResult>('/api/admin/login', { email, password }, this.postOptions);
  }
  verifyMfa(code: string) { return this.http.post<AdminProfile>('/api/admin/mfa/verify', { code }, this.postOptions); }
  logout() { return this.http.post<void>('/api/admin/logout', {}, this.postOptions); }
  requests(page: number, search = '') { return this.http.get<AdminRequestPage>('/api/admin/requests', { params: { page, ...(search ? { search } : {}) } }); }
  updateRequest(reference: string, update: AdminRequestUpdate) {
    return this.http.put<AdminRequest>(`/api/admin/requests/${encodeURIComponent(reference)}`, update, this.postOptions);
  }
  orders(page: number, search = '') { return this.http.get<AdminOrderPage>('/api/admin/orders', { params: { page, ...(search ? { search } : {}) } }); }
  updateOrder(reference: string, update: Pick<AdminOrder, 'status' | 'internalNotes'>) {
    return this.http.put<AdminOrder>(`/api/admin/orders/${encodeURIComponent(reference)}`, update, this.postOptions);
  }
  list(kind: CollectionKind) { return this.http.get<CollectionItem[]>(`/api/admin/${kind}`); }
  create(kind: CollectionKind, input: object) { return this.http.post<CollectionItem>(`/api/admin/${kind}`, input, this.postOptions); }
  update(kind: CollectionKind, id: string, input: object) {
    return this.http.put<CollectionItem>(`/api/admin/${kind}/${encodeURIComponent(id)}`, input, this.postOptions);
  }
  remove(kind: CollectionKind | 'offers', id: string) {
    return this.http.delete<void>(`/api/admin/${kind}/${encodeURIComponent(id)}`, this.postOptions);
  }
  subscribers() { return this.http.get<Subscriber[]>('/api/admin/subscribers'); }
  removeSubscriber(email: string) { return this.http.delete<void>(`/api/admin/subscribers/${encodeURIComponent(email)}`, this.postOptions); }
  content() { return this.http.get<ContentField[]>('/api/admin/content'); }
  saveContent(changes: Record<string, string>) { return this.http.put<ContentField[]>('/api/admin/content', changes, this.postOptions); }
  offers() { return this.http.get<BeautyOffer[]>('/api/admin/offers'); }
  createOffer(input: OfferInput) { return this.http.post<BeautyOffer>('/api/admin/offers', input, this.postOptions); }
  updateOffer(id: string, input: OfferInput) {
    return this.http.put<BeautyOffer>(`/api/admin/offers/${encodeURIComponent(id)}`, input, this.postOptions);
  }
}

export const adminGuard: CanActivateFn = () => {
  const admin = inject(AdminService);
  const router = inject(Router);
  return admin.me().pipe(map(() => true), catchError(() => of(router.createUrlTree(['/admin/login']))));
};
