import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUseCases } from '@/composition';
import { useErrorMessage } from '@/core/error';
import { unwrap } from '@/core/query';
import { toast } from '@/design-system';

import { withPref, type NotificationPrefKey, type NotificationPrefs } from '../../domain';
import { notificationKeys } from '../query-keys';

export const useNotificationPrefs = () => {
  const { prefs } = useUseCases().notifications;
  return useQuery({
    queryKey: notificationKeys.prefs(),
    queryFn: () => unwrap(prefs.getPrefs()),
  });
};

/** Optimistic toggle: the switch moves immediately, rolls back with a toast if saving fails. */
export const useSetNotificationPref = () => {
  const { prefs } = useUseCases().notifications;
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const key = notificationKeys.prefs();

  return useMutation({
    mutationFn: ({ pref, enabled }: { pref: NotificationPrefKey; enabled: boolean }) => {
      const current = queryClient.getQueryData<NotificationPrefs>(key);
      if (!current) throw new Error('Preferences are not loaded');
      return unwrap(prefs.setPref(current, pref, enabled));
    },
    onMutate: async ({ pref, enabled }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<NotificationPrefs>(key);
      if (previous) queryClient.setQueryData(key, withPref(previous, pref, enabled));
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.error(errorMessage(error));
    },
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
  });
};
