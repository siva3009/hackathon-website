import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { LucideAngularModule, CalendarPlus, CalendarClock, Flag, Clock } from 'lucide-angular';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { ReducedMotionService } from '../../core/services/reduced-motion.service';
import {
  bindLightSectionReveal,
  bindSectionScrollScrub,
} from '../../shared/animations/gsap-utils';

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './timeline.component.html',
  styleUrl: './timeline.component.scss',
})
export class TimelineComponent implements AfterViewInit, OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly reducedMotion = inject(ReducedMotionService);
  readonly config = EVENT_CONFIG;

  readonly openIcon = CalendarPlus;
  readonly closeIcon = CalendarClock;
  readonly flagIcon = Flag;
  readonly clockIcon = Clock;

  readonly lineProgress = signal(1);

  readonly milestones = [
    {
      index: '01',
      label: 'Registration Opens',
      date: this.config.registrationOpeningDateDisplay,
      detail: 'Direct team registration via official Google Forms & organizer-approved UPI QR portal.',
      icon: 'open',
      active: true,
    },
    {
      index: '02',
      label: 'Registration Closes',
      date: this.config.registration.closingTimestampIst
        ? this.config.registration.closingTimestampIst
        : 'To Be Announced',
      detail: 'Closing date configurable by the organizing committee once confirmed.',
      icon: 'close',
      active: false,
    },
    {
      index: '03',
      label: 'Check-In & Kickoff',
      date: `${this.config.eventDateDisplay} · Check-In ${this.config.reportingTimeDisplay}`,
      detail: 'Reporting & check-in from 7:30 AM – 8:30 AM IST, followed by Opening Ceremony at 8:30 AM IST.',
      icon: 'flag',
      active: true,
    },
    {
      index: '04',
      label: 'Judging & Results',
      date: `${this.config.eventDateDisplay} · 8:00 PM IST`,
      detail: 'Project submissions & presentations (6:30 PM – 7:30 PM) and final judging until 8:00 PM IST.',
      icon: 'clock',
      active: true,
    },
  ] as const;

  @ViewChild('timelineSection', { static: true })
  private timelineSectionRef!: ElementRef<HTMLElement>;

  private revealTween: gsap.core.Tween | null = null;
  private scrubTrigger: ScrollTrigger | null = null;

  ngAfterViewInit(): void {
    const reduced = this.reducedMotion.prefersReducedMotion();
    if (!reduced) {
      this.lineProgress.set(0.25);
    }

    this.ngZone.runOutsideAngular(() => {
      const nodes = Array.from(
        this.timelineSectionRef.nativeElement.querySelectorAll<HTMLElement>('[data-date-node]')
      );
      this.revealTween = bindLightSectionReveal(
        this.timelineSectionRef.nativeElement,
        nodes,
        reduced
      );

      this.scrubTrigger = bindSectionScrollScrub(
        this.timelineSectionRef.nativeElement,
        reduced,
        (progress) => {
          this.ngZone.run(() => this.lineProgress.set(0.2 + progress * 0.8));
        },
        'top 80%',
        'bottom 55%'
      );
    });
  }

  ngOnDestroy(): void {
    this.scrubTrigger?.kill();
    this.revealTween?.scrollTrigger?.kill();
    this.revealTween?.kill();
  }
}
