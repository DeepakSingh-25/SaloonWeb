import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminService } from '../../core/admin.service';

@Component({
  selector: 'app-admin-mfa',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './admin-mfa.component.html',
  styleUrl: './admin.component.css'
})
export class AdminMfaComponent {
  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly loading = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({ code: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]] });

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.error.set('');
    this.loading.set(true);
    this.admin.verifyMfa(this.form.controls.code.value).subscribe({
      next: () => this.router.navigateByUrl('/admin/dashboard'),
      error: (response: HttpErrorResponse) => {
        this.loading.set(false);
        if (response.status === 401 && !response.error?.error) {
          this.router.navigateByUrl('/admin/login');
          return;
        }
        this.error.set(response.error?.error || (response.status >= 500
          ? 'The server is unavailable. Please try again in a moment.'
          : 'Code could not be verified. Please try again.'));
      }
    });
  }
}
