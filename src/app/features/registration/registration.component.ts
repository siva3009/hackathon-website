import { Component, computed, inject, signal } from '@angular/core';
import {
  LucideAngularModule,
  Ticket,
  QrCode,
  FileText,
  Package,
  Users,
  Clock,
  Check,
  Calculator,
  ArrowUpRight,
  Lock,
} from 'lucide-angular';
import {
  EventStateService,
  RegistrationCategory,
} from '../../core/services/event-state.service';
import { RegistrationDialogComponent } from './registration-dialog.component';

@Component({
  selector: 'app-registration',
  standalone: true,
  imports: [LucideAngularModule, RegistrationDialogComponent],
  templateUrl: './registration.component.html',
  styleUrl: './registration.component.scss',
})
export class RegistrationComponent {
  readonly eventState = inject(EventStateService);

  readonly ticketIcon = Ticket;
  readonly qrIcon = QrCode;
  readonly formIcon = FileText;
  readonly kitIcon = Package;
  readonly usersIcon = Users;
  readonly clockIcon = Clock;
  readonly checkIcon = Check;
  readonly calcIcon = Calculator;
  readonly arrowIcon = ArrowUpRight;
  readonly lockIcon = Lock;

  readonly selectedTeamSize = signal<2 | 3 | 4>(4);
  readonly dialogOpen = signal(false);
  readonly activeCategory = signal<RegistrationCategory>('early_bird');

  private lastTriggerEl: HTMLElement | null = null;

  readonly teamSizeOptions: readonly (2 | 3 | 4)[] = [2, 3, 4];

  readonly regConfig = this.eventState.effectiveRegistrationConfig;
  readonly regStatus = this.eventState.registrationStatus;

  readonly normalTierStartTeam = computed(() => this.regConfig().earlyBirdLimitTeams + 1);

  readonly earlyBirdPerMember = computed(() => {
    const fee = this.regConfig().earlyBirdFeeInr;
    const size = this.selectedTeamSize();
    return this.formatPerPerson(fee, size);
  });

  readonly regularPerMember = computed(() => {
    const fee = this.regConfig().regularFeeInr;
    const size = this.selectedTeamSize();
    return this.formatPerPerson(fee, size);
  });

  readonly earlyBirdButtonLabel = computed(() => {
    const status = this.regStatus();
    if (status.lifecycleState === 'REGISTRATION_COMING_SOON') {
      return 'OPENS 16 DECEMBER 2026';
    }
    if (!status.isOpenWindow) {
      return status.lifecycleState === 'REGISTRATION_CLOSED'
        ? 'REGISTRATION CLOSED'
        : 'REGISTRATION UNAVAILABLE';
    }
    if (!status.assetsReady) {
      return 'AWAITING OFFICIAL FORM & QR';
    }
    return status.earlyBirdSelectable
      ? 'REGISTER EARLY BIRD'
      : 'EARLY BIRD UNAVAILABLE';
  });

  readonly regularButtonLabel = computed(() => {
    const status = this.regStatus();
    if (status.lifecycleState === 'REGISTRATION_COMING_SOON') {
      return 'OPENS 16 DECEMBER 2026';
    }
    if (!status.isOpenWindow) {
      return status.lifecycleState === 'REGISTRATION_CLOSED'
        ? 'REGISTRATION CLOSED'
        : 'REGISTRATION UNAVAILABLE';
    }
    if (!status.assetsReady) {
      return 'AWAITING OFFICIAL FORM & QR';
    }
    return status.regularSelectable
      ? 'REGISTER NORMAL TEAM'
      : 'NORMAL REGISTRATION UNAVAILABLE';
  });

  private formatPerPerson(teamFee: number, members: 2 | 3 | 4): string {
    const exact = teamFee / members;
    const isExact = Math.abs(exact * 100 - Math.round(exact * 100)) < 1e-6;
    const formatted = exact.toFixed(2);
    return isExact ? `₹${formatted} per person` : `approximately ₹${formatted} per person`;
  }

  selectTeamSize(size: 2 | 3 | 4): void {
    this.selectedTeamSize.set(size);
  }

  openCategoryDialog(category: RegistrationCategory, event: Event): void {
    const status = this.regStatus();
    const isSelectable =
      category === 'early_bird'
        ? status.earlyBirdSelectable
        : status.regularSelectable;

    if (!isSelectable) {
      return;
    }

    this.lastTriggerEl = event.currentTarget as HTMLElement | null;
    this.activeCategory.set(category);
    this.dialogOpen.set(true);
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
    this.lastTriggerEl?.focus();
    this.lastTriggerEl = null;
  }
}
