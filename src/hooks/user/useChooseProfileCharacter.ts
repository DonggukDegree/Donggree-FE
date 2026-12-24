/** [마이페이지 > 프로필 관리] 프로필 캐릭터 저장. 리뷰 작성자 그림도 바뀌므로 리뷰 목록을 함께 새로 받는다. */
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { putProfileCharacter } from '@/apis/user/user';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation } from '@/hooks/customQuery';
import { trackEvent } from '@/utils/analytics/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { getErrorMessage } from '@/utils/error';

export default function useChooseProfileCharacter(onSaved: () => void) {
  const queryClient = useQueryClient();
  return useCoreMutation(putProfileCharacter, {
    onSuccess: async () => {
      trackEvent('profile_character_change');
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PLACE_REVIEWS_ROOT });
      // 새 그림이 보인 뒤에 창을 닫는다.
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.GET_USER_INFO, exact: true });
      onSaved();
    },
    onError: (error) => {
      trackErrorShown('profile', error);
      toast.error(getErrorMessage(error) ?? '프로필을 바꾸지 못했어요. 다시 시도해주세요.');
    },
  });
}
