import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, effect, inject, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, RouterLink } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { OfferCatalogService } from '../../core/offer-catalog.service';
import { emailValidator, mobileValidator, trimmedLength } from '../../core/validators';

interface SummaryRow {
  label: string;
  value: string;
}

interface Treatment {
  value: string;
  label: string;
}

interface ContactOptions {
  treatments: Treatment[];
  timeSlots: Treatment[];
  closedDay: string;
  timeZone: string;
}

interface SavedRequest {
  reference: string;
  status: string;
  createdAtUtc: string;
}

function studioDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function dateValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '');
  if (!value) return { required: true };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return { invalidDate: true };
  const date = new Date(`${value}T12:00:00+05:30`);
  if (Number.isNaN(date.getTime()) || studioDate(date) !== value) return { invalidDate: true };
  return value < studioDate(new Date()) ? { pastDate: true } : null;
}

function appointmentValidator(control: AbstractControl): ValidationErrors | null {
  const date = control.get('date')?.value as string;
  const time = control.get('time')?.value as string;
  if (!date || !time) return null;
  const appointment = new Date(`${date}T${time}:00+05:30`);
  return !Number.isNaN(appointment.getTime()) && appointment <= new Date() ? { pastTime: true } : null;
}
import { SiteContentService } from '../../core/site-content.service';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:focus)': 'refreshClock()' }
})
export class ContactComponent {
  readonly site = inject(SiteContentService);
  private readonly builder = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);
  private readonly offerCatalog = inject(OfferCatalogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly revision = signal(0);
  private previousPackageNote = '';

  @ViewChild('summaryTitle') private summaryTitle?: ElementRef<HTMLHeadingElement>;

  readonly treatments = signal<Treatment[]>([]);
  readonly timeSlots = signal<Treatment[]>([]);
  readonly closedDay = signal('');
  readonly optionsError = signal('');
  readonly saving = signal(false);
  readonly reference = signal('');
  readonly now = signal(Date.now());
  readonly today = signal(studioDate(new Date()));
  readonly submitted = signal(false);
  readonly summaryRows = signal<SummaryRow[] | null>(null);
  readonly status = signal('');
  readonly whatsappUrl = signal('https://wa.me/');
  private isClosed(date: string): boolean {
    return Boolean(date && this.closedDay()) && new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) === this.closedDay();
  }
  phoneDigits(): string { return this.site.text('contact.phone').replace(/[^\d+]/g, ''); }
  readonly openFaq = signal<number | null>(0);

  readonly form = this.builder.group({
    customerName: ['', [trimmedLength(2, 100)]],
    mobile: ['', [mobileValidator]],
    email: ['', [emailValidator]],
    service: ['', [Validators.required, control => !control.value || this.treatments().some(treatment => treatment.value === control.value) ? null : { service: true }]],
    date: ['', [dateValidator, control => this.isClosed(control.value) ? { closedDay: true } : null]],
    time: ['', [Validators.required, control => !control.value || this.timeSlots().some(slot => slot.value === control.value) ? null : { time: true }]],
    requirements: ['', [Validators.maxLength(1000)]]
  }, { validators: appointmentValidator });

  constructor() {
    this.loadOptions();
    this.offerCatalog.load();
    effect(() => {
      if (this.offerCatalog.state() === 'ready') this.applyPreset(this.route.snapshot.queryParamMap);
    });
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.revision.update(value => value + 1);
      this.now.set(Date.now());
      if (this.summaryRows() && !this.reference()) {
        this.summaryRows.set(null);
        this.status.set('Your details have changed. Preview your updated request when you are ready.');
      }
    });
    this.form.controls.date.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.refreshClock());
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => this.applyPreset(params));
  }

  refreshClock(): void {
    this.now.set(Date.now());
    this.today.set(studioDate(new Date()));
    this.form.controls.date.updateValueAndValidity({ emitEvent: false });
    const time = this.form.controls.time;
    if (time.value && this.isTimeUnavailable(time.value)) time.setValue('');
    this.form.updateValueAndValidity({ emitEvent: false });
    this.revision.update(value => value + 1);
  }

  isTimeUnavailable(time: string): boolean {
    this.revision();
    const date = this.form.controls.date.value;
    return Boolean(date && new Date(`${date}T${time}:00+05:30`).getTime() <= this.now());
  }

  markTouched(name: keyof typeof this.form.controls): void {
    this.form.controls[name].markAsTouched();
    this.revision.update(value => value + 1);
  }

  fieldError(name: keyof typeof this.form.controls): string {
    this.revision();
    const control = this.form.controls[name];
    if (!control.touched && !this.submitted()) return '';
    if (name === 'time' && this.form.hasError('pastTime')) return 'That time has passed. Please choose a future appointment time.';
    if (!control.errors) return '';
    switch (name) {
      case 'customerName': return control.hasError('maxlength') ? 'Please keep your name under 100 characters.' : 'Please enter your name (at least 2 characters).';
      case 'mobile': return 'Enter a valid 10-digit Indian mobile number, with or without +91.';
      case 'email': return 'Please enter a valid email address.';
      case 'service': return 'Please choose a treatment.';
      case 'date': return control.hasError('closedDay') ? `The studio is closed on ${this.closedDay()}s. Please choose another date.` : control.hasError('pastDate') ? 'Choose today or a future date.' : 'Please choose a valid preferred date.';
      case 'time': return 'Please choose your preferred time.';
      case 'requirements': return 'Please keep your requirements under 1,000 characters.';
    }
  }

  toggleFaq(index: number): void {
    this.openFaq.update(current => current === index ? null : index);
  }

  previewRequest(): void {
    if (this.saving() || this.reference()) return;
    this.submitted.set(true);
    this.refreshClock();
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.summaryRows.set(null);
      this.status.set('Please check the highlighted fields before previewing your request.');
      const names = Object.keys(this.form.controls) as (keyof typeof this.form.controls)[];
      const firstInvalid = names.find(name => this.fieldError(name));
      this.element.nativeElement.querySelector<HTMLElement>(`[formControlName="${firstInvalid ?? 'customerName'}"]`)?.focus();
      return;
    }

    const values = this.form.getRawValue();
    const appointment = new Date(`${values.date}T${values.time}:00+05:30`);
    const readableDate = appointment.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    const readableTime = `${appointment.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })} IST`;
    const rows: SummaryRow[] = [
      { label: 'Name', value: values.customerName.trim() },
      { label: 'Treatment', value: this.treatments().find(treatment => treatment.value === values.service)?.label ?? values.service },
      { label: 'Preferred date', value: readableDate },
      { label: 'Preferred time', value: readableTime },
      { label: 'Mobile', value: values.mobile.trim() },
      { label: 'Email', value: values.email.trim() }
    ];
    if (values.requirements.trim()) rows.push({ label: 'Your notes', value: values.requirements.trim() });
    const message = `Hello, I would like to request an appointment.\n${rows.map(row => `${row.label}: ${row.value}`).join('\n')}\nPlease confirm availability.`;
    this.whatsappUrl.set(this.site.whatsappLink(message));
    this.saving.set(true);
    this.status.set('Saving your appointment request…');
    this.http.post<SavedRequest>('/api/contact/requests', {
      customerName: values.customerName, mobile: values.mobile, email: values.email,
      service: values.service, date: values.date, time: values.time, requirements: values.requirements
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: result => {
        this.saving.set(false);
        this.reference.set(result.reference);
        this.summaryRows.set([{ label: 'Reference', value: result.reference }, ...rows]);
        this.form.disable({ emitEvent: false });
        this.status.set(`Request ${result.reference} received. The studio will confirm availability.`);
        requestAnimationFrame(() => this.summaryTitle?.nativeElement.focus());
      },
      error: (response: HttpErrorResponse) => {
        this.saving.set(false);
        this.status.set(response.error?.error || 'We could not save your request. Please try again.');
      }
    });
  }

  private loadOptions(): void {
    this.http.get<ContactOptions>('/api/contact/options').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: options => {
        this.treatments.set(options.treatments);
        this.timeSlots.set(options.timeSlots);
        this.closedDay.set(options.closedDay);
        this.form.controls.date.updateValueAndValidity({ emitEvent: false });
        this.form.controls.service.updateValueAndValidity({ emitEvent: false });
        this.form.controls.time.updateValueAndValidity({ emitEvent: false });
        this.applyPreset(this.route.snapshot.queryParamMap);
      },
      error: () => this.optionsError.set('Treatments are unavailable right now. Please try again later.')
    });
  }

  private applyPreset(params: ParamMap): void {
    const aliases: Record<string, string> = {
      hair: 'hair-styling', 'hair-care': 'hair-styling', 'hair-transformation': 'hair-coloring',
      bridal: 'bridal-makeup', 'bridal-package': 'bridal-makeup', makeup: 'party-makeup',
      facial: 'facial-skincare', skin: 'facial-skincare', skincare: 'facial-skincare', 'skin-care': 'facial-skincare',
      'skin-care-package': 'facial-skincare', nails: 'manicure-pedicure',
      'manicure-and-pedicure': 'manicure-pedicure', 'complete-beauty': 'consultation',
      'complete-beauty-package': 'consultation', complete: 'consultation', call: 'consultation'
    };
    const packageNames: Record<string, string> = {
      bridal: 'Bridal Makeup Package', hair: 'Hair Transformation Package', skin: 'Skin Care Package', complete: 'Complete Beauty Package'
    };
    const packageId = (params.get('package') ?? '').toLowerCase().trim();
    const offer = this.offerCatalog.offers().find(item => item.id === params.get('offer'));
    const requested = (params.get('service') || packageId).toLowerCase().trim().replace(/\s+/g, '-');
    const service = params.get('intent') === 'call' || offer ? 'consultation' : aliases[requested] || requested;
    if (this.treatments().some(treatment => treatment.value === service)) this.form.controls.service.setValue(service);

    const notes = this.form.controls.requirements;
    const packageNote = offer
      ? `I am interested in ${offer.title} offer. Please share availability and a personalised quote.`
      : packageNames[packageId] ? `I am interested in the ${packageNames[packageId]}. Please share the available treatments and a personalised quote.` : '';
    if (!notes.value || notes.value === this.previousPackageNote) notes.setValue(packageNote);
    this.previousPackageNote = packageNote;
  }
}
