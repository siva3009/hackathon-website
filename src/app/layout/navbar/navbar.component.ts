import {
  AfterViewInit,
  Component,
  HostListener,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  LucideAngularModule,
  Menu,
  X,
  ArrowUpRight,
  Sun,
  Moon,
} from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { EventStateService } from '../../core/services/event-state.service';
import { ThemeService } from '../../core/services/theme.service';

export interface NavItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly enabled: boolean;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent implements AfterViewInit, OnDestroy {
  readonly eventState = inject(EventStateService);
  readonly themeService = inject(ThemeService);
  readonly config = EVENT_CONFIG;

  readonly menuIcon = Menu;
  readonly closeIcon = X;
  readonly arrowIcon = ArrowUpRight;
  readonly sunIcon = Sun;
  readonly moonIcon = Moon;

  readonly mobileMenuOpen = signal(false);
  readonly isScrolled = signal(false);
  readonly activeSectionId = signal<string>('hero');

  private sectionObserver: IntersectionObserver | null = null;
  private mutationObserver: MutationObserver | null = null;
  private readonly observedIds = new Set<string>();

  /**
   * Navigation links appear strictly for completed and populated sections.
   */
  readonly navItems = computed<readonly NavItem[]>(() => {
    const items: NavItem[] = [
      { id: 'hero', label: 'Home', href: '#hero', enabled: true },
      { id: 'about', label: 'About', href: '#about', enabled: this.config.sectionVisibility.about },
      { id: 'domains', label: 'Domains', href: '#domains', enabled: this.config.sectionVisibility.domains },
      { id: 'prizes', label: 'Prizes', href: '#prizes', enabled: this.config.sectionVisibility.prizes },
      { id: 'timeline', label: 'Dates', href: '#timeline', enabled: this.config.sectionVisibility.timeline },
      { id: 'agenda', label: 'Agenda', href: '#agenda', enabled: this.config.sectionVisibility.agenda },
      { id: 'eligibility', label: 'Eligibility', href: '#eligibility', enabled: this.config.sectionVisibility.eligibility },
      { id: 'registration', label: 'Register', href: '#registration', enabled: this.config.sectionVisibility.registration },
      {
        id: 'gallery',
        label: 'Gallery',
        href: '#gallery',
        enabled: this.config.sectionVisibility.gallery && this.config.assets.galleryImages.length > 0,
      },
      {
        id: 'resources',
        label: 'Resources',
        href: '#resources',
        enabled:
          this.config.sectionVisibility.resources &&
          (Boolean(this.config.assets.brochureUrl) || this.config.assets.resources.length > 0),
      },
      { id: 'faq', label: 'FAQ', href: '#faq', enabled: this.config.sectionVisibility.faq },
      { id: 'contact', label: 'Contact', href: '#contact', enabled: this.config.sectionVisibility.contact },
    ];
    return items.filter((item) => item.enabled);
  });

  readonly ctaLabel = computed(() => {
    const state = this.eventState.lifecycleState();
    if (state === 'REGISTRATION_COMING_SOON') {
      return 'OPENS 16 DEC 2026';
    }
    return this.eventState.presentation().primaryCtaLabel;
  });

  readonly ctaHref = computed(() => {
    const state = this.eventState.lifecycleState();
    if (state === 'REGISTRATION_COMING_SOON') {
      return '#registration';
    }
    return this.eventState.presentation().primaryCtaHref;
  });

  ngAfterViewInit(): void {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }

    this.sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            this.activeSectionId.set(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );

    const observeAvailable = () => {
      const items = this.navItems();
      for (const item of items) {
        if (this.observedIds.has(item.id)) continue;
        const target = document.getElementById(item.id);
        if (target) {
          this.observedIds.add(item.id);
          this.sectionObserver?.observe(target);
        }
      }
      if (this.observedIds.size >= items.length) {
        this.mutationObserver?.disconnect();
        this.mutationObserver = null;
      }
    };

    observeAvailable();
    if (this.observedIds.size < this.navItems().length && typeof MutationObserver !== 'undefined') {
      this.mutationObserver = new MutationObserver(() => observeAvailable());
      this.mutationObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.isScrolled.set(window.scrollY > 24);
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.mobileMenuOpen()) {
      this.mobileMenuOpen.set(false);
    }
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  ngOnDestroy(): void {
    this.sectionObserver?.disconnect();
    this.mutationObserver?.disconnect();
  }
}
