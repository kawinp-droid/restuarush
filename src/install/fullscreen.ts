/**
 * Hide the phone's status and navigation bars. Browsers only allow this from a tap, so it is asked
 * for on taps until it sticks (the player can swipe out of it; the next tap goes back in).
 * Touch screens only, and nothing on iPhone, which has no fullscreen for pages.
 */
export function goFullscreen(): void {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  if (!matchMedia('(pointer: coarse)').matches) return;
  if (!document.fullscreenEnabled || document.fullscreenElement || doc.webkitFullscreenElement) return;
  try {
    document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      .then(() => {
        const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
        return o.lock?.('landscape');
      })
      .catch(() => { /* refused or unsupported: the game works the same without it */ });
  } catch {
    // older browsers throw instead of rejecting
  }
}
