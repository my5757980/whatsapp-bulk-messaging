// Feature 011 (research R1, R5): where the page runs. The installed app runs in display mode
// "standalone" (iOS also sets navigator.standalone); alert devices are told apart by it.

export type PhonePlatform = 'android' | 'ios' | 'desktop' | 'other';
export type DeviceKind = 'APP' | 'BROWSER';

/** Phone-sized screens (FR-004): narrower than 768 CSS pixels. */
export const PHONE_MAX_WIDTH = 768;

export function isStandalone(win: Window = window): boolean {
  try {
    if (win.matchMedia?.('(display-mode: standalone)').matches) return true;
  } catch {
    // Old browsers without media queries for display modes.
  }
  return (win.navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function phonePlatform(nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> = navigator): PhonePlatform {
  const agent = nav.userAgent;
  if (/android/i.test(agent)) return 'android';
  if (/iphone|ipad|ipod/i.test(agent)) return 'ios';
  // iPads report a desktop Safari agent; their touch screen gives them away.
  if (/macintosh/i.test(agent) && (nav.maxTouchPoints ?? 0) > 1) return 'ios';
  if (/windows|macintosh|linux|cros/i.test(agent)) return 'desktop';
  return 'other';
}

export function deviceKind(win: Window = window): DeviceKind {
  return isStandalone(win) ? 'APP' : 'BROWSER';
}

export function isPhoneWidth(win: Window = window): boolean {
  return win.innerWidth < PHONE_MAX_WIDTH;
}
