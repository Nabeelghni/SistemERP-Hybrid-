import { createElement, useEffect, useRef, type RefObject } from 'react';
import { animate, createScope, spring, stagger, utils, type JSAnimation } from 'animejs';

const REDUCE = '(prefers-reduced-motion: reduce)';
const LIFT = '.glass-apple-card, .glass-hover-lift';

// Inline transforms left behind would make fixed-position modals inside a card
// position against the card instead of the viewport, so every motion cleans up.
const clean = (anim: JSAnimation) => utils.cleanInlineStyles(anim);

/** Page entrance choreography: the view's top-level blocks rise in, then its table rows. */
export function usePageEntrance(root: RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const scope = createScope({ root: el, mediaQueries: { reduceMotion: REDUCE } }).add((self) => {
      const blocks = Array.from(el.querySelectorAll<HTMLElement>(':scope > * > *')).slice(0, 24);
      // ListView animates its own rows; two animations on one row make cleanInlineStyles restore the other's start (opacity 0).
      const rows = Array.from(el.querySelectorAll<HTMLElement>('tbody tr'))
        .filter((row) => !row.closest('[data-erp-list]'))
        .slice(0, 30);
      if (self?.matches.reduceMotion) {
        animate([...blocks, ...rows], { opacity: [0, 1], duration: 200, onComplete: clean });
        return;
      }
      animate(blocks, {
        opacity: [0, 1],
        y: [18, 0],
        scale: [0.985, 1],
        duration: 900,
        delay: stagger(55),
        ease: 'out(4)',
        onComplete: clean,
      });
      animate(rows, {
        opacity: [0, 1],
        x: [-10, 0],
        duration: 650,
        delay: stagger(28, { start: 220 }),
        ease: 'outExpo',
        onComplete: clean,
      });
    });
    return () => scope.revert();
  }, [root, key]);
}

/** Micro-interactions: cards lift on a soft spring, buttons give under the finger. */
export function useMicroInteractions(root: RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia(REDUCE).matches) return;
    const soft = spring({ bounce: 0.25, duration: 500 });

    const over = (event: PointerEvent) => {
      const card = (event.target as Element).closest<HTMLElement>(LIFT);
      if (!card || card.contains(event.relatedTarget as Node)) return;
      animate(card, { y: -4, ease: soft, composition: 'blend' });
    };
    const out = (event: PointerEvent) => {
      const card = (event.target as Element).closest<HTMLElement>(LIFT);
      if (!card || card.contains(event.relatedTarget as Node)) return;
      animate(card, { y: 0, ease: soft, composition: 'blend', onComplete: clean });
    };
    const down = (event: PointerEvent) => {
      const button = (event.target as Element).closest<HTMLElement>('button:not(:disabled)');
      if (!button) return;
      animate(button, {
        scale: [{ to: 0.95, duration: 90, ease: 'out(2)' }, { to: 1, ease: spring({ bounce: 0.45, duration: 450 }) }],
        onComplete: clean,
      });
    };

    el.addEventListener('pointerover', over);
    el.addEventListener('pointerout', out);
    el.addEventListener('pointerdown', down);
    return () => {
      el.removeEventListener('pointerover', over);
      el.removeEventListener('pointerout', out);
      el.removeEventListener('pointerdown', down);
    };
  }, [root, key]);
}

/** The one signature moment: the login card tilts up out of depth, then its contents settle in order. */
export function useHeroReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const scope = createScope({ root: el, mediaQueries: { reduceMotion: REDUCE } }).add((self) => {
      if (self?.matches.reduceMotion) return;
      animate(el, {
        opacity: [0, 1],
        y: [40, 0],
        rotateX: [14, 0],
        scale: [0.96, 1],
        duration: 1200,
        ease: 'out(4)',
        onComplete: clean,
      });
      animate(Array.from(el.children), {
        opacity: [0, 1],
        y: [14, 0],
        duration: 800,
        delay: stagger(70, { start: 250 }),
        ease: 'outExpo',
        onComplete: clean,
      });
    });
    return () => scope.revert();
  }, [root]);
}

/**
 * A number that counts up to its value on first show and glides to each new value.
 * React renders the final text, so the DOM is correct even if the animation never runs.
 */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia(REDUCE).matches) return;
    const state = { n: shown.current };
    const anim = animate(state, {
      n: value,
      duration: 1100,
      ease: 'out(4)',
      onUpdate: () => { el.textContent = format(Math.round(state.n)); },
      onComplete: () => { shown.current = value; el.textContent = format(value); },
    });
    return () => { anim.pause(); shown.current = value; el.textContent = format(value); };
  }, [value, format]);
  return createElement('span', { ref, className: 'tabular-nums' }, format(value));
}
