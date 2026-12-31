import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
} from '@angular/core';
import {
  LucideAngularModule,
  UserCheck,
  Mic,
  Wrench,
  Code2,
  Utensils,
  Coffee,
  Rocket,
  Presentation,
  Award,
  LucideIconData,
} from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { ReducedMotionService } from '../../core/services/reduced-motion.service';
import { bindLightSectionReveal } from '../../shared/animations/gsap-utils';

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './agenda.component.html',
  styleUrl: './agenda.component.scss',
})
export class AgendaComponent implements AfterViewInit, OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly reducedMotion = inject(ReducedMotionService);
  readonly config = EVENT_CONFIG;
  readonly agenda = EVENT_CONFIG.agenda;

  private readonly iconById: Record<string, LucideIconData> = {
    checkin: UserCheck,
    opening: Mic,
    setup: Wrench,
    'hack-1': Code2,
    lunch: Utensils,
    'hack-2': Code2,
    tea: Coffee,
    sprint: Rocket,
    submissions: Presentation,
    judging: Award,
  };

  @ViewChild('agendaSection', { static: true })
  private agendaSectionRef!: ElementRef<HTMLElement>;

  private revealTween: gsap.core.Tween | null = null;

  getIcon(id: string): LucideIconData {
    return this.iconById[id] ?? Code2;
  }

  ngAfterViewInit(): void {
    const reduced = this.reducedMotion.prefersReducedMotion();
    this.ngZone.runOutsideAngular(() => {
      const items = Array.from(
        this.agendaSectionRef.nativeElement.querySelectorAll<HTMLElement>('[data-agenda-row]')
      );
      this.revealTween = bindLightSectionReveal(
        this.agendaSectionRef.nativeElement,
        items,
        reduced
      );
    });
  }

  ngOnDestroy(): void {
    this.revealTween?.scrollTrigger?.kill();
    this.revealTween?.kill();
  }
}
