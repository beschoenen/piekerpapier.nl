import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

/** Height of one ruled row, as in `.ruled` in styles.css. */
const ROW = 32;

/**
 * Ruled header that shows only whole rows. The ruling is anchored to the bottom
 * edge; this adds space at the top (`--fit`) so the height is a multiple of one row.
 */
@Directive({
  selector: '[ppRuledFit]',
  host: { class: 'ruled fit' },
})
export class RuledFit {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const ro = new ResizeObserver(() => {
        const cur = parseFloat(el.style.getPropertyValue('--fit')) || 0;
        const h = el.getBoundingClientRect().height - cur;
        const next = (ROW - (h % ROW)) % ROW;
        if (Math.abs(next - cur) > 0.5) el.style.setProperty('--fit', `${next}px`);
      });
      ro.observe(el);
      destroyRef.onDestroy(() => ro.disconnect());
    });
  }
}
