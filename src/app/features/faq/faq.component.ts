import { Component, signal } from '@angular/core';
import { LucideAngularModule, ChevronDown, HelpCircle } from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './faq.component.html',
  styleUrl: './faq.component.scss',
})
export class FaqComponent {
  readonly faqs = EVENT_CONFIG.faq;
  readonly chevronIcon = ChevronDown;
  readonly helpIcon = HelpCircle;

  readonly openId = signal<string | null>(this.faqs[0]?.id ?? null);

  isOpen(id: string): boolean {
    return this.openId() === id;
  }

  toggle(id: string): void {
    this.openId.update((current) => (current === id ? null : id));
  }
}
