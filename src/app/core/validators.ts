import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function trimmedLength(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '').trim();
    if (value.length < min) return { trimmedMinLength: true };
    return value.length > max ? { maxlength: true } : null;
  };
}

export function mobileValidator(control: AbstractControl): ValidationErrors | null {
  const digits = String(control.value ?? '').replace(/[\s()+-]/g, '');
  return /^(?:91)?[6-9]\d{9}$/.test(digits) ? null : { mobile: true };
}

export function emailValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : { email: true };
}
