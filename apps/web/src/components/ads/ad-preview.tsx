'use client';

import type { AdGoal } from '@wbm/shared';
import { Globe, ImageIcon, MessageCircle } from 'lucide-react';
import type { MediaItem } from '@/components/inbox/media-picker';
import { CALL_TO_ACTION_LABEL, type AdVersionInput } from '@/lib/ads';
import { initials } from '@/lib/initials';

/**
 * How the ad reads in a feed (feature 012, T043): the page, the main text, the picture or video, the
 * headline and the button, updating as the form changes. A neutral card of our own design, not any
 * network's exact look; Meta shows the real placements after review.
 */
export function AdPreview({ version, media, pageName, goal }: { version: AdVersionInput | undefined; media: MediaItem | undefined; pageName: string | null; goal: AdGoal }) {
  const page = pageName ?? 'Your page';
  const where = goal === 'WEBSITE' ? 'Opens your website' : goal === 'LEADS' ? 'Opens a short form' : 'Opens a WhatsApp chat';
  return (
    <aside aria-label="Ad preview" className="grid gap-3 rounded-xl border bg-card p-4 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Preview</p>
      <div className="overflow-hidden rounded-xl border bg-background">
        <div className="flex items-center gap-2.5 p-3">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {initials(page)}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{page}</p>
            <p className="text-xs text-muted-foreground">Sponsored</p>
          </div>
        </div>
        <p className="line-clamp-4 whitespace-pre-line px-3 pb-3 text-sm">{version?.primaryText || 'Your main text shows here.'}</p>
        <div className="grid aspect-square place-items-center bg-muted">
          {media?.kind === 'image' ? (
            // A plain img: the file comes from the authenticated API, not a static asset.
            <img src={`/api/inbox/media/${media.id}`} alt="" className="h-full w-full object-cover" />
          ) : media?.kind === 'video' ? (
            <video src={`/api/inbox/media/${media.id}`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
          ) : (
            <span className="grid justify-items-center gap-2 text-xs text-muted-foreground">
              <ImageIcon className="h-8 w-8" aria-hidden />
              Choose a picture or video
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 border-t bg-muted/40 p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{version?.headline || 'Your headline'}</p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              {goal === 'WEBSITE' ? <Globe className="h-3 w-3" aria-hidden /> : <MessageCircle className="h-3 w-3" aria-hidden />}
              {where}
            </p>
          </div>
          <span className="shrink-0 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
            {version ? CALL_TO_ACTION_LABEL[version.callToAction] : 'Send message'}
          </span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">The first version is shown. Meta places and sizes the ad for each spot after its review.</p>
    </aside>
  );
}
