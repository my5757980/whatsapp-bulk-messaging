'use client';

import { ScreenHeader } from './screen-header';

/** A screen that is not built for phones yet: the full page opens on the web. */
export function PlaceholderScreen({ title, webPath, text }: { title: string; webPath: string; text: string }) {
  return (
    <div className="flex h-full flex-col">
      <ScreenHeader title={title} />
      <div className="grid gap-3 p-4 text-sm text-muted-foreground">
        <p>{text}</p>
        <a href={webPath} className="flex min-h-11 items-center justify-center rounded-md border px-4 font-medium text-foreground">
          Open the full page
        </a>
      </div>
    </div>
  );
}
