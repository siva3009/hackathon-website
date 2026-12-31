import {
  Component,
  HostListener,
  computed,
  input,
  signal,
} from '@angular/core';
import {
  LucideAngularModule,
  ChevronLeft,
  ChevronRight,
  X,
  Expand,
} from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { GalleryPhoto } from '../../core/models/event.model';

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './gallery.component.html',
  styleUrl: './gallery.component.scss',
})
export class GalleryComponent {
  readonly config = EVENT_CONFIG;
  readonly overridePhotos = input<readonly GalleryPhoto[] | null>(null);

  readonly prevIcon = ChevronLeft;
  readonly nextIcon = ChevronRight;
  readonly closeIcon = X;
  readonly expandIcon = Expand;

  readonly photos = computed<readonly GalleryPhoto[]>(
    () => this.overridePhotos() ?? this.config.assets.galleryImages
  );

  readonly isVisible = computed(
    () => this.config.sectionVisibility.gallery && this.photos().length > 0
  );

  readonly activeIndex = signal<number | null>(null);

  readonly activePhoto = computed<GalleryPhoto | null>(() => {
    const idx = this.activeIndex();
    const list = this.photos();
    if (idx === null || idx < 0 || idx >= list.length) {
      return null;
    }
    return list[idx];
  });

  openLightbox(index: number): void {
    this.activeIndex.set(index);
  }

  closeLightbox(): void {
    this.activeIndex.set(null);
  }

  prevPhoto(): void {
    const idx = this.activeIndex();
    const len = this.photos().length;
    if (idx === null || len === 0) return;
    this.activeIndex.set((idx - 1 + len) % len);
  }

  nextPhoto(): void {
    const idx = this.activeIndex();
    const len = this.photos().length;
    if (idx === null || len === 0) return;
    this.activeIndex.set((idx + 1) % len);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (this.activeIndex() === null) return;
    if (event.key === 'Escape') {
      this.closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      this.prevPhoto();
    } else if (event.key === 'ArrowRight') {
      this.nextPhoto();
    }
  }
}
