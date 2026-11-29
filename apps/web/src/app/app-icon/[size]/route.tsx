import { ImageResponse } from 'next/og';

// Feature 011 (research R1): the app icon, drawn from code: our own speech bubble on the brand green.
// Full-bleed squares (iOS rounds the corners itself); the maskable one keeps the glyph in the safe zone.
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
  const glyph = Math.round(spec.px * (spec.maskable ? 0.46 : 0.6));
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#008b52' }}>
        <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
          <path d="M8 9h8M8 13h5" />
        </svg>
      </div>
    ),
    { width: spec.px, height: spec.px, headers: { 'Cache-Control': 'public, max-age=604800' } },
  );
}
