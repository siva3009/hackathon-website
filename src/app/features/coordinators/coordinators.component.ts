import { Component, computed, input } from '@angular/core';
import { LucideAngularModule, Award, UserCheck, Users, Phone } from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { ConvenerContact, CoordinatorContact } from '../../core/models/event.model';

@Component({
  selector: 'app-coordinators',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './coordinators.component.html',
  styleUrl: './coordinators.component.scss',
})
export class CoordinatorsComponent {
  readonly config = EVENT_CONFIG;
  readonly overrideConveners = input<readonly ConvenerContact[] | null>(null);
  readonly overrideFaculty = input<readonly CoordinatorContact[] | null>(null);
  readonly overrideStudent = input<readonly CoordinatorContact[] | null>(null);

  readonly convenerIcon = Award;
  readonly facultyIcon = UserCheck;
  readonly studentIcon = Users;
  readonly phoneIcon = Phone;

  readonly conveners = computed<readonly ConvenerContact[]>(
    () => this.overrideConveners() ?? this.config.contacts.conveners
  );

  readonly faculty = computed<readonly CoordinatorContact[]>(
    () => this.overrideFaculty() ?? this.config.contacts.staffCoordinators
  );

  readonly students = computed<readonly CoordinatorContact[]>(
    () => this.overrideStudent() ?? this.config.contacts.studentCoordinators
  );

  readonly showConveners = computed(
    () => this.config.sectionVisibility.conveners && this.conveners().length > 0
  );

  readonly showFaculty = computed(
    () => this.config.sectionVisibility.staffCoordinators && this.faculty().length > 0
  );

  readonly showStudents = computed(
    () => this.config.sectionVisibility.studentCoordinators && this.students().length > 0
  );

  readonly showSection = computed(
    () => this.showConveners() || this.showFaculty() || this.showStudents()
  );

  formatTelHref(phone: string): string {
    return `tel:${phone.replace(/[^\d+]/g, '')}`;
  }
}
