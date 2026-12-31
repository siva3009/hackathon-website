import { Component, computed } from '@angular/core';
import {
  LucideAngularModule,
  ExternalLink,
  MapPin,
  Calendar,
  Mail,
  Instagram,
  Globe,
} from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';

export interface FooterNavLink {
  readonly label: string;
  readonly href: string;
}

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
})
export class FooterComponent {
  readonly config = EVENT_CONFIG;
  readonly externalIcon = ExternalLink;
  readonly mapPinIcon = MapPin;
  readonly calendarIcon = Calendar;
  readonly mailIcon = Mail;
  readonly instagramIcon = Instagram;
  readonly globeIcon = Globe;

  readonly quickLinks = computed<readonly FooterNavLink[]>(() => [
    { label: 'Home', href: '#hero' },
    { label: 'About', href: '#about' },
    { label: 'Domains', href: '#domains' },
    { label: 'Prizes', href: '#prizes' },
    { label: 'Important Dates', href: '#timeline' },
    { label: 'Agenda', href: '#agenda' },
    { label: "What's Included", href: '#benefits' },
    { label: 'Eligibility & Rules', href: '#eligibility' },
    { label: 'Register', href: '#registration' },
    { label: 'Conveners', href: '#conveners' },
    { label: 'Coordinators', href: '#staff-coordinators' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Venue & Contact', href: '#contact' },
  ]);
}
