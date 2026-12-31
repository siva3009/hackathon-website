import { Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  LucideAngularModule,
  MapPin,
  Clock,
  Calendar,
  Globe,
  Mail,
  ExternalLink,
  Navigation,
  Map,
  Instagram,
  Phone,
  Users,
} from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { PlatformListing } from '../../core/models/event.model';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
})
export class ContactComponent {
  private readonly sanitizer = inject(DomSanitizer);
  readonly config = EVENT_CONFIG;
  readonly overridePlatforms = input<readonly PlatformListing[] | null>(null);

  readonly mapPinIcon = MapPin;
  readonly clockIcon = Clock;
  readonly calendarIcon = Calendar;
  readonly globeIcon = Globe;
  readonly mailIcon = Mail;
  readonly externalIcon = ExternalLink;
  readonly navIcon = Navigation;
  readonly mapIcon = Map;
  readonly instagramIcon = Instagram;
  readonly phoneIcon = Phone;
  readonly usersIcon = Users;

  readonly mapLoaded = signal(false);
  readonly safeMapUrl: SafeResourceUrl =
    this.sanitizer.bypassSecurityTrustResourceUrl(this.config.venue.mapsEmbedUrl);

  readonly configuredPlatforms = computed<readonly PlatformListing[]>(() => {
    const list = this.overridePlatforms() ?? this.config.contacts.platformListings;
    return list.filter((p): p is PlatformListing & { url: string } => Boolean(p.url));
  });

  loadInteractiveMap(): void {
    this.mapLoaded.set(true);
  }
}
