import { Component, computed, input } from '@angular/core';
import { LucideAngularModule, ExternalLink } from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { SponsorItem } from '../../core/models/event.model';

@Component({
  selector: 'app-sponsors',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './sponsors.component.html',
  styleUrl: './sponsors.component.scss',
})
export class SponsorsComponent {
  readonly config = EVENT_CONFIG;
  readonly overrideSponsors = input<readonly SponsorItem[] | null>(null);

  readonly externalIcon = ExternalLink;

  readonly items = computed<readonly SponsorItem[]>(
    () => this.overrideSponsors() ?? this.config.sponsors
  );

  readonly isVisible = computed(
    () => this.config.sectionVisibility.sponsors && this.items().length > 0
  );
}
