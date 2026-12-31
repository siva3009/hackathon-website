import { Component, OnInit, inject, isDevMode } from '@angular/core';
import { EventStateService } from './core/services/event-state.service';
import { AboutComponent } from './features/about/about.component';
import { AgendaComponent } from './features/agenda/agenda.component';
import { BenefitsComponent } from './features/benefits/benefits.component';
import { ContactComponent } from './features/contact/contact.component';
import { CoordinatorsComponent } from './features/coordinators/coordinators.component';
import { DomainsComponent } from './features/domains/domains.component';
import { EligibilityComponent } from './features/eligibility/eligibility.component';
import { FaqComponent } from './features/faq/faq.component';
import { GalleryComponent } from './features/gallery/gallery.component';
import { HeroComponent } from './features/hero/hero.component';
import { LogoJourneyComponent } from './features/logo-journey/logo-journey.component';
import { PrizesComponent } from './features/prizes/prizes.component';
import { RegistrationComponent } from './features/registration/registration.component';
import { ResourcesComponent } from './features/resources/resources.component';
import { SponsorsComponent } from './features/sponsors/sponsors.component';
import { TimelineComponent } from './features/timeline/timeline.component';
import { FooterComponent } from './layout/footer/footer.component';
import { NavbarComponent } from './layout/navbar/navbar.component';
import { PreloaderComponent } from './shared/components/preloader/preloader.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    PreloaderComponent,
    NavbarComponent,
    LogoJourneyComponent,
    HeroComponent,
    AboutComponent,
    DomainsComponent,
    PrizesComponent,
    TimelineComponent,
    AgendaComponent,
    EligibilityComponent,
    BenefitsComponent,
    RegistrationComponent,
    GalleryComponent,
    ResourcesComponent,
    CoordinatorsComponent,
    SponsorsComponent,
    FaqComponent,
    ContactComponent,
    FooterComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly eventState = inject(EventStateService);

  ngOnInit(): void {
    // Test-only clock & preview overrides are strictly disabled in production builds
    if (isDevMode() && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const previewIso = params.get('previewIso');
      if (previewIso) {
        this.eventState.setClockOverride(previewIso);
      }

      const previewAvail = params.get('previewAvail');
      if (previewAvail === 'ready') {
        this.eventState.setDevPreviewOverrides({
          googleFormUrl: '#official-form-preview',
          paymentQrImageUrl:
            'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22160%22 viewBox=%220 0 160 160%22%3E%3Crect width=%22160%22 height=%22160%22 fill=%22%23ffffff%22/%3E%3Crect x=%2216%22 y=%2216%22 width=%2244%22 height=%2244%22 fill=%22%230B1326%22/%3E%3Crect x=%22100%22 y=%2216%22 width=%2244%22 height=%2244%22 fill=%22%230B1326%22/%3E%3Crect x=%2216%22 y=%22100%22 width=%2244%22 height=%2244%22 fill=%22%230B1326%22/%3E%3Crect x=%2274%22 y=%2274%22 width=%2240%22 height=%2240%22 fill=%22%23152A49%22/%3E%3C/svg%3E',
          upiRecipientName: 'PSVPEC Hackathon Preview',
          upiId: null,
          availability: {
            registrationEnabled: true,
            earlyBirdAvailable: true,
            regularAvailable: true,
            registrationClosed: false,
            paymentAssetsReady: true,
          },
        });
      } else if (previewAvail === 'early_closed') {
        this.eventState.setDevPreviewOverrides({
          googleFormUrl: '#official-form-preview',
          paymentQrImageUrl:
            'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22160%22 viewBox=%220 0 160 160%22%3E%3Crect width=%22160%22 height=%22160%22 fill=%22%23ffffff%22/%3E%3Crect x=%2216%22 y=%2216%22 width=%2244%22 height=%2244%22 fill=%22%230B1326%22/%3E%3C/svg%3E',
          upiRecipientName: 'PSVPEC Hackathon Preview',
          availability: {
            registrationEnabled: true,
            earlyBirdAvailable: false,
            regularAvailable: true,
            registrationClosed: false,
            paymentAssetsReady: true,
          },
        });
      } else if (previewAvail === 'closed') {
        this.eventState.setDevPreviewOverrides({
          availability: {
            registrationClosed: true,
          },
        });
      }
    }
  }
}
