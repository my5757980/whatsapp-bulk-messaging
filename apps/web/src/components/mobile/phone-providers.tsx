'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { makeQueryClient } from '@/lib/query';

/**
 * The phone app's own query client (feature 011, research R4), so what it keeps for offline reading is
 * only what its screens loaded. Offline persistence is added on top of this client.
 */
export function PhoneProviders({ children }: { children: ReactNode }) {
  const [client] = useState(makeQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
