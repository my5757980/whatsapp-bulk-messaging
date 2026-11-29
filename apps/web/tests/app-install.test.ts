import { describe, expect, it } from 'vitest';
import manifest from '../src/app/manifest';
import { shortName } from '../src/lib/app/brand';
import { firstScreen, installState, landingPath } from '../src/lib/app/install';

// T017 (feature 011, US1): the install offer, where members land, and the manifest.
describe('installState', () => {
  it('offers nothing in the installed app', () => {
    expect(installState({ standalone: true, promptAvailable: true, platform: 'android' })).toBe('installed');
  });

  it('offers the button when the browser allows installing, and the steps on iPhone', () => {
    expect(installState({ standalone: false, promptAvailable: true, platform: 'android' })).toBe('prompt');
    expect(installState({ standalone: false, promptAvailable: false, platform: 'ios' })).toBe('ios-steps');
    expect(installState({ standalone: false, promptAvailable: false, platform: 'android' })).toBe('unavailable');
    expect(installState({ standalone: false, promptAvailable: false, platform: 'desktop' })).toBe('unavailable');
  });
});

describe('landing', () => {
  it('opens the phone app for the installed app and phone-sized screens', () => {
    expect(landingPath({ standalone: true, width: 1280 })).toBe('/m');
    expect(landingPath({ standalone: false, width: 412 })).toBe('/m');
    expect(landingPath({ standalone: false, width: 1280 })).toBe('/campaigns');
  });

  it('starts on live chat, else the first screen the role allows', () => {
    expect(firstScreen(['inbox.view', 'campaigns.view'])).toBe('chats');
    expect(firstScreen(['campaigns.view', 'contacts.view'])).toBe('results');
    expect(firstScreen(['contacts.view'])).toBe('contacts');
    expect(firstScreen([])).toBe('more');
  });
});

describe('manifest', () => {
  it('names the app from APP_NAME and starts on the phone app', () => {
    const previous = process.env.APP_NAME;
    process.env.APP_NAME = 'Sara Furniture Team';
    try {
      const m = manifest();
      expect(m.name).toBe('Sara Furniture Team');
      expect(m.short_name).toBe('Sara');
      expect(m).toMatchObject({ id: '/m', start_url: '/m', scope: '/', display: 'standalone' });
      expect(m.icons?.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(['192x192 any', '512x512 any', '512x512 maskable']);
      delete process.env.APP_NAME;
      expect(manifest().name).toBe('WhatsApp Platform');
    } finally {
      if (previous === undefined) delete process.env.APP_NAME;
      else process.env.APP_NAME = previous;
    }
  });

  it('shortens long names to whole words', () => {
    expect(shortName('WhatsApp Platform')).toBe('WhatsApp');
    expect(shortName('Acme')).toBe('Acme');
    expect(shortName('Supercalifragilistic')).toBe('Supercalifra');
  });
});
