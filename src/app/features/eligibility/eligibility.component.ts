import { Component } from '@angular/core';
import { LucideAngularModule, CheckCircle2, ShieldCheck, ScrollText, Users, FileDown, Info } from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';

@Component({
  selector: 'app-eligibility',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './eligibility.component.html',
  styleUrl: './eligibility.component.scss',
})
export class EligibilityComponent {
  readonly config = EVENT_CONFIG;

  readonly checkIcon = CheckCircle2;
  readonly shieldIcon = ShieldCheck;
  readonly rulesIcon = ScrollText;
  readonly usersIcon = Users;
  readonly downloadIcon = FileDown;
  readonly infoIcon = Info;
}
