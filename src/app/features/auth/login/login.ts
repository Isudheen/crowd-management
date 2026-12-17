import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { KloudspotLogo } from '../../../shared/components/kloudspot-logo/kloudspot-logo';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, KloudspotLogo],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Controls whether the password field renders as plain text. */
  protected readonly showPassword = signal(false);

  /** Tracks an in-flight authentication request. */
  protected readonly isSubmitting = signal(false);

  /** Holds the API or network error message shown above the form. */
  protected readonly errorMessage = signal<string | null>(null);

  /** Marks whether a submission attempt has occurred to surface field errors. */
  protected readonly submitted = signal(false);

  /** Reactive login credentials form. */
  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  /** Toggles password masking on the input field. */
  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  /** Validates credentials and submits the login request. */
  protected onSubmit(): void {
    this.submitted.set(true);
    this.errorMessage.set(null);

    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const { email, password } = this.form.getRawValue();

    this.authService
      .login({ email: email.trim(), password })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          void this.router.navigate(['/dashboard']);
        },
        error: (err: unknown) => {
          this.errorMessage.set(this.extractErrorMessage(err));
        },
      });
  }

  /** Returns whether a form field should display its inline validation message. */
  protected hasFieldError(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  /** Maps HTTP or network errors into a user-facing message. */
  private extractErrorMessage(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const apiMessage = (err.error as { errorMessage?: string } | null)?.errorMessage;
      if (apiMessage) {
        return apiMessage;
      }
      if (err.status === 0) {
        return 'Unable to reach the server. Please check your connection.';
      }
    }
    return 'Sign in failed. Please verify your credentials and try again.';
  }
}
