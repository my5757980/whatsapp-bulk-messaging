'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ALERT_KIND_FIELD, ALERT_KIND_LABELS, ALERT_KINDS, DEFAULT_ALERT_PREFERENCES } from '@wbm/shared';
import { toast } from '@/components/ui/toaster';
import { appApi, type NotificationPreferences } from '@/lib/app/api';
import { queryKeys } from '@/lib/query';

/** The member's preferences, with every save shown at once and undone if the server refuses it. */
export function usePreferences() {
  const queryClient = useQueryClient();
  const prefs = useQuery({ queryKey: queryKeys.notificationPrefs, queryFn: appApi.preferences });
  const save = useMutation({
    mutationFn: (patch: Partial<NotificationPreferences>) => appApi.savePreferences(patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notificationPrefs });
      const previous = queryClient.getQueryData<NotificationPreferences>(queryKeys.notificationPrefs);
      queryClient.setQueryData<NotificationPreferences>(queryKeys.notificationPrefs, (old) => (old ? { ...old, ...patch } : old));
      return { previous };
    },
    onError: (_error, _patch, context) => {
      queryClient.setQueryData(queryKeys.notificationPrefs, context?.previous);
      toast.error('The setting could not be saved');
    },
    onSuccess: (saved) => queryClient.setQueryData(queryKeys.notificationPrefs, saved),
  });
  return { prefs, save };
}

/** FR-012: which alert kinds the member gets, and whether alerts show the message text (feature 011). */
export function AlertPreferences() {
  const { prefs, save } = usePreferences();
  const data = prefs.data;
  return (
    <fieldset className="grid gap-1" data-testid="alert-preferences">
      <legend className="mb-1 text-sm font-medium">Alert me about</legend>
      {ALERT_KINDS.map((kind) => {
        const field = ALERT_KIND_FIELD[kind];
        const { label, hint } = ALERT_KIND_LABELS[kind];
        return (
          <label key={kind} className="flex min-h-11 items-start gap-3 py-1 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0"
              aria-label={label}
              checked={data?.[field] ?? DEFAULT_ALERT_PREFERENCES[field]}
              disabled={!data}
              onChange={(event) => save.mutate({ [field]: event.target.checked })}
            />
            <span>
              <span className="block">{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
          </label>
        );
      })}
      <label className="mt-2 flex min-h-11 items-start gap-3 border-t pt-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0"
          aria-label="Hide message text"
          checked={data?.hideMessageText ?? false}
          disabled={!data}
          onChange={(event) => save.mutate({ hideMessageText: event.target.checked })}
        />
        <span>
          <span className="block">Hide message text</span>
          <span className="block text-xs text-muted-foreground">Alerts show who wrote and what happened, never the message.</span>
        </span>
      </label>
    </fieldset>
  );
}
