import {
  Component,
  OnDestroy,
  OnInit,
  inject,
  output,
  signal,
} from '@angular/core';
import { EVENT_CONFIG } from '../../../core/config/event.config';
import { ReducedMotionService } from '../../../core/services/reduced-motion.service';

@Component({
  selector: 'app-preloader',
  standalone: true,
  templateUrl: './preloader.component.html',
  styleUrl: './preloader.component.scss',
})
export class PreloaderComponent implements OnInit, OnDestroy {
  private readonly reducedMotion = inject(ReducedMotionService);
  readonly config = EVENT_CONFIG;

  readonly completed = output<void>();
  readonly isExiting = signal(false);
  readonly isDismissed = signal(false);

  private exitTimer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private failsafeTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    if (this.reducedMotion.prefersReducedMotion()) {
      this.dismissImmediately();
      return;
    }

    // Lightweight, non-blocking reveal synchronized with first paint (~700ms)
    this.exitTimer = setTimeout(() => {
      this.isExiting.set(true);
    }, 680);

    this.hideTimer = setTimeout(() => {
      this.finishDismiss();
    }, 1050);

    // Failsafe guarantees main content is never trapped
    this.failsafeTimer = setTimeout(() => {
      this.finishDismiss();
    }, 1800);
  }

  dismissImmediately(): void {
    this.clearTimers();
    this.finishDismiss();
  }

  private finishDismiss(): void {
    if (this.isDismissed()) return;
    this.isDismissed.set(true);
    this.completed.emit();
  }

  private clearTimers(): void {
    if (this.exitTimer) clearTimeout(this.exitTimer);
    if (this.hideTimer) clearTimeout(this.hideTimer);
    if (this.failsafeTimer) clearTimeout(this.failsafeTimer);
    this.exitTimer = null;
    this.hideTimer = null;
    this.failsafeTimer = null;
  }

  ngOnDestroy(): void {
    this.clearTimers();
  }
}
