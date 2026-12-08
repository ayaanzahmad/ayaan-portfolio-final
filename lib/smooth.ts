/** A tiny handle on the page's smooth scroller, shared between components. */
export type Scroller = {
  scrollTo: (target: number | HTMLElement, options?: { offset?: number; immediate?: boolean }) => void;
  stop: () => void;
  start: () => void;
};

let current: Scroller | null = null;

export function setScroller(s: Scroller | null) {
  current = s;
}
export function getScroller() {
  return current;
}
