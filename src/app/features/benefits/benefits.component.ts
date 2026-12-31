import { Component } from '@angular/core';
import {
  LucideAngularModule,
  Package,
  Utensils,
  BadgeCheck,
  Sparkles,
  Users,
  Trophy,
  LucideIconData,
} from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';

@Component({
  selector: 'app-benefits',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './benefits.component.html',
  styleUrl: './benefits.component.scss',
})
export class BenefitsComponent {
  readonly config = EVENT_CONFIG;

  private readonly inclusionIconMap: Record<string, LucideIconData> = {
    kit: Package,
    lunch: Utensils,
    certificate: BadgeCheck,
  };

  readonly highlightIcons: readonly LucideIconData[] = [Sparkles, Users, Trophy];

  getInclusionIcon(id: string): LucideIconData {
    return this.inclusionIconMap[id] ?? BadgeCheck;
  }
}
