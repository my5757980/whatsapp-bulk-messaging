'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { mediaLibraryKey, uploadToLibrary, type MediaItem } from '@/components/inbox/media-picker';
import { RequirePermission } from '@/components/require-permission';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/toaster';
import { RowsSkeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { api, ApiError } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { Can } from '@/lib/permissions';

const ICON = { image: '🖼️', video: '🎥', audio: '🎵', document: '📄' } as const;

/** Settings > Media library (T066, FR-032): files reused in chats and saved replies. */
export default function MediaLibraryPage() {
  return (
    <RequirePermission permission="inbox.view">
      <Library />
    </RequirePermission>
  );
}

function Library() {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState('');
  const items = useQuery({ queryKey: mediaLibraryKey, queryFn: () => api<{ items: MediaItem[] }>('/media-library?pageSize=60') });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: mediaLibraryKey });

  const upload = useMutation({
    mutationFn: (file: File) => uploadToLibrary(file, displayName.trim() || undefined),
    onSuccess: () => {
      toast.success('File added to the library');
      setDisplayName('');
      refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Upload failed'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/media-library/${id}`, { method: 'DELETE' }),
    onSuccess: refresh,
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Could not remove'),
  });

  return (
    <Card data-pattern="L">
      <CardHeader>
        <CardTitle>Media library</CardTitle>
        <CardDescription>Images up to 5 MB (JPEG, PNG), video and audio up to 16 MB, documents up to 100 MB.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Can permission="inbox.reply">
          <div className="flex flex-wrap items-end gap-2">
            <div className="grid gap-1">
              <Label htmlFor="library-name">Name (optional)</Label>
              <Input id="library-name" value={displayName} maxLength={240} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="library-file">File</Label>
              <Input
                id="library-file"
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) upload.mutate(file);
                  e.target.value = '';
                }}
              />
            </div>
            {upload.isPending && <span className="text-sm text-muted-foreground">Uploading…</span>}
          </div>
        </Can>
        {items.isLoading ? <RowsSkeleton rows={3} label="Loading the library" className="p-0" /> : null}
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="media-library">
          {items.data?.items.length === 0 && (
            <li className="sm:col-span-2 xl:col-span-3">
              <EmptyState art="chats" title="The library is empty" description="Pictures, videos and files you upload here can be sent in chats and campaigns." className="py-6" />
            </li>
          )}
          {items.data?.items.map((item) => (
            <li key={item.id} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border bg-card p-3 text-sm shadow-soft">
              <span className="grid min-w-0 gap-0.5">
                <span className="truncate font-medium">
                  {ICON[item.kind]} {item.displayName ?? 'File'}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {Math.ceil(item.sizeBytes / 1024)} KB · {formatDateTime(item.createdAt)}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <a className="inline-flex min-h-11 items-center px-1 text-xs underline lg:min-h-0" href={`/api/inbox/media/${item.id}`} target="_blank" rel="noreferrer">
                  Open
                </a>
                <Can permission="media.manage">
                  <ConfirmDialog
                    trigger={
                      <Button variant="ghost" size="sm" className="text-destructive">
                        Remove
                      </Button>
                    }
                    title={`Remove "${item.displayName ?? 'this file'}"?`}
                    description="It disappears from the library. Chats that already sent it keep their copy."
                    confirmLabel="Remove"
                    confirmVariant="destructive"
                    onConfirm={() => remove.mutateAsync(item.id)}
                  />
                </Can>
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
