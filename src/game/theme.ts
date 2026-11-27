import { save } from './store';

export const COLORS = {
  background: 0x10131c,
  board: 0x202638,
  tile: 0x2c3450,
  tileEdge: 0x3a4466,
  success: 0x65d6a4,
  accent: 0xf4b860,
  text: 0xf5f6fa,
  muted: 0x8a93ad,
} as const;

export const CSS_COLORS = {
  background: '#10131C',
  board: '#202638',
  success: '#65D6A4',
  accent: '#F4B860',
  text: '#F5F6FA',
  muted: '#8A93AD',
} as const;

export const FONT = 'Inter, "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';

/** Space reserved for the HTML HUD above/below the board (CSS px). */
export const HUD_TOP = 76;
export const HUD_BOTTOM = 96;
export const BOARD_MARGIN = 20;

export function prefersReducedMotion(): boolean {
  if (save.data.settings.reducedMotion) return true;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
