import { Component, computed, inject } from '@angular/core';
import { EventStateService } from '../../core/services/event-state.service';

@Component({
  selector: 'app-countdown',
  standalone: true,
  templateUrl: './countdown.component.html',
  styleUrl: './countdown.component.scss',
})
export class CountdownComponent {
  readonly eventState = inject(EventStateService);

  readonly headingLabel = computed(() => {
    switch (this.eventState.lifecycleState()) {
      case 'REGISTRATION_COMING_SOON':
        return 'REGISTRATION OPENS IN';
      case 'REGISTRATION_OPEN':
        return 'THE HACKATHON BEGINS IN';
      case 'REGISTRATION_CLOSED':
        return 'LAUNCH COUNTDOWN';
      case 'EVENT_DAY':
        return 'EVENT BEGINS IN';
      case 'EVENT_LIVE':
        return 'SPRINT TIME REMAINING';
      case 'EVENT_COMPLETED':
        return 'EVENT COMPLETED';
    }
  });

  readonly targetDateLabel = computed(() => {
    return this.eventState.lifecycleState() === 'REGISTRATION_COMING_SOON'
      ? '16 DECEMBER 2026'
      : '06 FEBRUARY 2027';
  });

  readonly segments = computed(() => {
    const c = this.eventState.countdown();
    return [
      { label: 'DAYS', value: String(c.days).padStart(2, '0') },
      { label: 'HOURS', value: String(c.hours).padStart(2, '0') },
      { label: 'MINUTES', value: String(c.minutes).padStart(2, '0') },
      { label: 'SECONDS', value: String(c.seconds).padStart(2, '0') },
    ];
  });
}
