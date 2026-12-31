import {
  Component,
  ElementRef,
  HostListener,
  OnChanges,
  SimpleChanges,
  ViewChild,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import {
  LucideAngularModule,
  X,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
} from 'lucide-angular';
import {
  EventStateService,
  RegistrationCategory,
} from '../../core/services/event-state.service';

@Component({
  selector: 'app-registration-dialog',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './registration-dialog.component.html',
  styleUrl: './registration-dialog.component.scss',
})
export class RegistrationDialogComponent implements OnChanges {
  readonly eventState = inject(EventStateService);

  readonly isOpen = input.required<boolean>();
  readonly category = input.required<RegistrationCategory>();
  readonly closed = output<void>();

  readonly closeIcon = X;
  readonly externalIcon = ExternalLink;
  readonly shieldIcon = ShieldCheck;
  readonly alertIcon = AlertCircle;

  @ViewChild('closeBtn')
  private closeBtnRef?: ElementRef<HTMLButtonElement>;

  readonly categoryTitle = computed(() =>
    this.category() === 'early_bird'
      ? 'Early Bird Team Registration'
      : 'Normal Team Registration'
  );

  readonly applicableFee = computed(() => {
    const reg = this.eventState.effectiveRegistrationConfig();
    return this.category() === 'early_bird'
      ? reg.earlyBirdFeeInr
      : reg.regularFeeInr;
  });

  readonly formUrl = computed(() =>
    this.eventState.getGoogleFormUrlForCategory(this.category())
  );

  readonly canProceed = computed(() => {
    const status = this.eventState.registrationStatus();
    if (!status.isOpenWindow || !status.assetsReady) {
      return false;
    }
    return this.category() === 'early_bird'
      ? status.earlyBirdSelectable
      : status.regularSelectable;
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue === true) {
      setTimeout(() => {
        this.closeBtnRef?.nativeElement.focus();
      }, 20);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.closed.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
