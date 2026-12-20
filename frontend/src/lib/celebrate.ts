import confetti from 'canvas-confetti'

/** Fires a subtle winter-warmth celebration burst when reduced motion is not enabled. */
export function celebrateDelivery(): void {
  if (typeof window === 'undefined') {
    return
  }

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return
  }

  try {
    void confetti({
      particleCount: 55,
      spread: 64,
      origin: { y: 0.72 },
      colors: ['#f59e0b', '#22c55e', '#3b82f6', '#ffffff'],
      disableForReducedMotion: true,
    })
  } catch {
    // Canvas rendering can be unavailable in headless or test environments.
  }
}
