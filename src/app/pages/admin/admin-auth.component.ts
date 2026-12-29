import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AdminService } from '../../core/admin.service';

@Component({
  selector: 'app-admin-auth',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './admin-auth.component.html',
  styleUrl: './admin.component.css'
})
export class AdminAuthComponent {
  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly loading = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.minLength(12)]]
  });

  constructor() {
    this.admin.me().subscribe({ next: () => this.router.navigateByUrl('/admin/dashboard'), error: () => {} });
  }

  submit(): void {
    this.error.set('');
    if (this.form.controls.email.invalid || this.form.controls.password.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { email, password } = this.form.getRawValue();
    this.admin.login(email.trim(), password).subscribe({
      next: () => this.router.navigateByUrl('/admin/verify'),
      error: (response: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(response.error?.error || 'Unable to continue. Please try again.');
      }
    });
  }
}
