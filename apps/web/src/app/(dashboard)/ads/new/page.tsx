'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { AdBuilder } from '@/components/ads/ad-builder';
import { RequirePermission } from '@/components/require-permission';
import { adsKeys, type AdCampaign } from '@/lib/ads';
import { api } from '@/lib/api-client';
import { PageSkeleton, RowsSkeleton } from '@/components/ui/skeleton';

/** Ads > New ad, also used to edit drafts with ?id= (feature 007 US2, T031). */
export default function NewAdPage() {
  return (
    <RequirePermission permission="campaigns.manage">
      <Suspense fallback={<PageSkeleton />}>
        <NewAd />
      </Suspense>
    </RequirePermission>
  );
}

function NewAd() {
  const id = useSearchParams().get('id');
  const campaign = useQuery({ queryKey: adsKeys.campaign(id ?? ''), queryFn: () => api<AdCampaign>(`/ads/campaigns/${id}`), enabled: Boolean(id) });
  return (
    <div className="grid gap-4">
      <div>
        <Link href={id ? `/ads/${id}` : '/ads'} className="inline-flex text-sm text-muted-foreground hover:underline min-h-11 min-w-11 items-center lg:min-h-0 lg:min-w-0">
          ← {id ? 'Campaign' : 'Ads'}
        </Link>
        <h1 className="font-display text-h1 font-semibold tracking-tight">{id ? 'Edit draft' : 'New ad'}</h1>
      </div>
      {id && campaign.isLoading ? <RowsSkeleton rows={3} className="p-0" /> : null}
      {!id ? <AdBuilder /> : campaign.data ? <AdBuilder campaign={campaign.data} /> : null}
    </div>
  );
}
