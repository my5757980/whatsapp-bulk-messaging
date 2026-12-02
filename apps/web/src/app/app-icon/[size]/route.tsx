import { ImageResponse } from 'next/og';
import { PALETTE } from '@/lib/design/palette';

// Feature 011 (research R1): the app icon, drawn from code. Feature 012 (research R8) redraws it from the
// platform's own mark: the lagoon speech bubble with a rising wave, on the ink background. Full-bleed
// squares (iOS rounds the corners itself); the maskable one keeps the mark in the safe zone.
export const dynamic = 'force-static';

const SIZES: Record<string, { px: number; maskable: boolean }> = {
  '180': { px: 180, maskable: false },
  '192': { px: 192, maskable: false },
  '512': { px: 512, maskable: false },
  'maskable-512': { px: 512, maskable: true },
};

export function generateStaticParams() {
  return Object.keys(SIZES).map((size) => ({ size }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const spec = SIZES[(await params).size];
  if (!spec) return new Response('Not found', { status: 404 });
  const glyph = Math.round(spec.px * (spec.maskable ? 0.5 : 0.64));
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: PALETTE.ink }}>
        <svg width={glyph} height={glyph} viewBox="0 0 32 32">
          <path
            d="M16 3C8.8 3 3 8.3 3 14.9c0 3.3 1.4 6.2 3.7 8.4l-1.1 4.9a.9.9 0 0 0 1.2 1l5.2-2.3c1.3.4 2.6.6 4 .6 7.2 0 13-5.3 13-11.9S23.2 3 16 3Z"
            fill={PALETTE.primaryBright}
          />
          <path d="M8.6 18.2c2.3 0 3-4.6 5.5-4.6s2.6 3.1 5 3.1 2.7-3.4 4.3-3.4" fill="none" stroke={PALETTE.card} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    { width: spec.px, height: spec.px, headers: { 'Cache-Control': 'public, max-age=604800' } },
  );
}
