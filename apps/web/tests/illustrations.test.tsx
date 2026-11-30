import { render } from '@testing-library/react';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import * as Illustrations from '../src/components/illustrations';
import type { IllustrationProps } from '../src/components/illustrations';

// T072 (feature 012, US4, FR-022-FR-025): every illustration is an image with a title, hidden when it only
// decorates, and drawn with the design tokens only.

const pictures = Object.entries(Illustrations).filter(([name, value]) => name.endsWith('Illustration') && typeof value === 'function') as Array<
  [string, ComponentType<IllustrationProps>]
>;

describe('illustrations', () => {
  it('include every picture the spec lists', () => {
    for (const name of ['SignIn', 'Chats', 'Campaigns', 'Contacts', 'Templates', 'Flows', 'AiAgents', 'Payments', 'Ads', 'Reports', 'NumberConnected', 'CampaignSent']) {
      expect(Illustrations, name).toHaveProperty(`${name}Illustration`);
    }
    expect(pictures.length).toBeGreaterThanOrEqual(18);
  });

  it.each(pictures)('%s is an image with a title, and hidden when it decorates', (_name, Picture) => {
    const { container, unmount } = render(<Picture />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.querySelector('title')?.textContent?.trim().length).toBeGreaterThan(3);
    unmount();

    const decorative = render(<Picture decorative />).container.querySelector('svg')!;
    expect(decorative.getAttribute('aria-hidden')).toBe('true');
    expect(decorative.getAttribute('role')).toBeNull();
    expect(decorative.querySelector('title')).toBeNull();
  });

  it.each(pictures)('%s uses the design tokens, never raw colours', (name, Picture) => {
    const { container } = render(<Picture />);
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(|oklab\(/i);
    for (const element of container.querySelectorAll('*')) {
      for (const attribute of ['fill', 'stroke', 'stop-color', 'color']) {
        const value = element.getAttribute(attribute);
        if (value !== null) expect(['none', 'currentColor'], `${name} <${element.tagName}> ${attribute}`).toContain(value);
      }
      expect(element.getAttribute('style') ?? '', `${name} <${element.tagName}> style`).not.toMatch(/color|fill|stroke/i);
    }
  });

  it('give every screen picture name an illustration', () => {
    for (const [art, Picture] of Object.entries(Illustrations.SCREEN_ART)) {
      const svg = render(<Picture />).container.querySelector('svg');
      expect(svg?.getAttribute('role'), art).toBe('img');
    }
  });
});
