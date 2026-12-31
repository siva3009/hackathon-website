import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
} from '@angular/core';
import { LucideAngularModule, Cpu, Layers, Users, Building2 } from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { LogoJourneyService } from '../../core/services/logo-journey.service';
import { ReducedMotionService } from '../../core/services/reduced-motion.service';
import { bindLightSectionReveal } from '../../shared/animations/gsap-utils';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
})
export class AboutComponent implements AfterViewInit, OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly reducedMotion = inject(ReducedMotionService);
  readonly journeyService = inject(LogoJourneyService);
  readonly config = EVENT_CONFIG;

  readonly cpuIcon = Cpu;
  readonly layersIcon = Layers;
  readonly usersIcon = Users;
  readonly buildingIcon = Building2;

  readonly formattedDomainCount = String(this.config.domains.length).padStart(2, '0');

  @ViewChild('aboutSection', { static: true })
  private aboutSectionRef!: ElementRef<HTMLElement>;

  private revealTween: gsap.core.Tween | null = null;

  ngAfterViewInit(): void {
    const reduced = this.reducedMotion.prefersReducedMotion();
    this.ngZone.runOutsideAngular(() => {
      const els = Array.from(
        this.aboutSectionRef.nativeElement.querySelectorAll<HTMLElement>('[data-reveal]')
      );
      this.revealTween = bindLightSectionReveal(
        this.aboutSectionRef.nativeElement,
        els,
        reduced
      );
    });
  }

  ngOnDestroy(): void {
    this.revealTween?.scrollTrigger?.kill();
    this.revealTween?.kill();
  }
}
