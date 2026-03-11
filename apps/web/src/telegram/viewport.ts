// Viewport — expand, track dimensions, stable height.
// initViewport returns [Promise<Viewport>, CleanupFn].

import { initViewport as sdkInitViewport, type Viewport } from '@tma.js/sdk';

let _viewport: Viewport | null = null;

export async function initViewportModule(isMock: boolean): Promise<void> {
  if (isMock) return;
  const [viewportPromise] = sdkInitViewport();
  _viewport = await viewportPromise;
  _viewport.listen();
}

/** Expand Mini App to maximum available height. No-op in dev mode. */
export function expandViewport(): void {
  _viewport?.expand();
}

/** Current viewport dimensions. Returns safe defaults in dev mode. */
export function getViewportSize(): { width: number; height: number; stableHeight: number; isExpanded: boolean } {
  if (_viewport === null) {
    return { width: 390, height: 844, stableHeight: 844, isExpanded: true };
  }
  return {
    width: _viewport.width,
    height: _viewport.height,
    stableHeight: _viewport.stableHeight,
    isExpanded: _viewport.isExpanded,
  };
}
