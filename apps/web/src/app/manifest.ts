import type { MetadataRoute } from 'next';
import { APP_BACKGROUND_COLOR, APP_THEME_COLOR, DEFAULT_APP_NAME, shortName } from '@/lib/app/brand';

// Feature 011 (research R1): the web app manifest that makes the platform installable. The name comes
// from the existing APP_NAME setting at request time, so one build serves any company's name.
export const dynamic = 'force-dynamic';

export default function manifest(): MetadataRoute.Manifest {
  const name = process.env.APP_NAME?.trim() || DEFAULT_APP_NAME;
  return {
    id: '/m',
    name,
    short_name: shortName(name),
    description: 'Live chat, alerts and results for the team, on your phone.',
    start_url: '/m',
    scope: '/',
    display: 'standalone',
    theme_color: APP_THEME_COLOR,
    background_color: APP_BACKGROUND_COLOR,
    icons: [
      { src: '/app-icon/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icon/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/app-icon/maskable-512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
