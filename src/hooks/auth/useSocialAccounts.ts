/** [프로필 관리] 연동 목록과 소셜 재인증 시작 */
import { fetchSocialAccounts, startSocialChange } from '@/apis/auth/social';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation, useCoreQuery } from '@/hooks/customQuery';
import { trackEvent } from '@/utils/analytics/analytics';
import { activeProviders, authUrl } from '@/utils/auth/social';

export default function useSocialAccounts() {
  const { data, isError, refetch } = useCoreQuery(QUERY_KEYS.SOCIAL_ACCOUNTS, fetchSocialAccounts);
  const start = useCoreMutation(startSocialChange, {
    onSuccess: (_, body) => {
      trackEvent(body.removal ? 'social_unlink_start' : 'social_link_start', { method: body.target.toLowerCase() });
      window.location.assign(authUrl(body.verifyWith, true));
    },
  });
  const providers = activeProviders();
  const connected = providers.filter((p) => data?.includes(p));
  return { data, isError, refetch, start, providers, connected };
}
