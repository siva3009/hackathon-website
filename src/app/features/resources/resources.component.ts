import { Component, computed, input } from '@angular/core';
import { LucideAngularModule, FileText, Download, ExternalLink } from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { ResourceDocument } from '../../core/models/event.model';

@Component({
  selector: 'app-resources',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './resources.component.html',
  styleUrl: './resources.component.scss',
})
export class ResourcesComponent {
  readonly config = EVENT_CONFIG;
  readonly overrideResources = input<readonly ResourceDocument[] | null>(null);

  readonly fileIcon = FileText;
  readonly downloadIcon = Download;
  readonly externalIcon = ExternalLink;

  readonly documents = computed<readonly ResourceDocument[]>(() => {
    if (this.overrideResources() !== null) {
      return this.overrideResources()!;
    }
    const items: ResourceDocument[] = [...this.config.assets.resources];
    if (this.config.assets.brochureUrl) {
      items.unshift({
        id: 'official-brochure',
        title: "Prince iSOLVE Hack'27 Official Brochure",
        category: 'EVENT BROCHURE',
        description: 'Official event summary, tracks, schedule, and institutional guidelines.',
        url: this.config.assets.brochureUrl,
        downloadable: true,
      });
    }
    return items.filter((doc) => Boolean(doc.url));
  });

  readonly isVisible = computed(
    () => this.config.sectionVisibility.resources && this.documents().length > 0
  );
}
