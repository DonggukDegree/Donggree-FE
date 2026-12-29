/**
 * [동아리] 찜
 * 서버에 저장한 찜한 동아리 ID를 카드·상세 하트와 찜 모아보기가 함께 쓴다.
 * 하트는 누르자마자 바뀌고(낙관적 갱신), 실패하면 되돌린 뒤 오류 토스트를 띄우고 GA 오류(club)로 남긴다.
 * 비회원(목록 공개)은 찜이 없으므로 조회하지 않는다.
 */
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { deleteClubFavorite, getFavoriteClubIds, putClubFavorite } from '@/apis/club/club';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import usePublicViewer from '@/hooks/auth/usePublicViewer';
import { useCoreMutation, useCoreQuery } from '@/hooks/customQuery';
import { trackErrorShown } from '@/utils/analytics/analyticsError';

export function useFavoriteClubIds() {
  const { isGuest } = usePublicViewer();
  const { data } = useCoreQuery(QUERY_KEYS.GET_CLUB_FAVORITES, getFavoriteClubIds, { enabled: !isGuest });
  return data ?? [];
}

export function useToggleClubFavorite() {
  const queryClient = useQueryClient();
  const key = QUERY_KEYS.GET_CLUB_FAVORITES;
  const mutation = useCoreMutation(
    ({ clubId, favorite }: { clubId: number; favorite: boolean }) =>
      favorite ? putClubFavorite(clubId) : deleteClubFavorite(clubId),
    {
      onMutate: async ({ clubId, favorite }) => {
        await queryClient.cancelQueries({ queryKey: key });
        const previous = queryClient.getQueryData<number[]>(key);
        queryClient.setQueryData<number[]>(key, (ids = []) =>
          favorite ? [clubId, ...ids.filter((id) => id !== clubId)] : ids.filter((id) => id !== clubId),
        );
        return { previous };
      },
      onError: (error, _variables, context) => {
        const previous = (context as { previous?: number[] } | undefined)?.previous;
        if (previous) queryClient.setQueryData(key, previous);
        trackErrorShown('club', error);
        toast.error(error.response?.data?.message ?? '찜을 저장하지 못했어요. 다시 시도해주세요.');
      },
      onSettled: (_data, _error, { clubId }) => {
        void queryClient.invalidateQueries({ queryKey: key });
        // 찜 수로 정렬한 목록은 페이지 경계도 바뀔 수 있어 처음부터 다시 조회한다.
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLUBS_BY_FAVORITES });
        // 상세의 찜 수 안내도 서버 값으로 다시 맞춘다.
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.GET_CLUB_DETAIL(clubId) });
      },
    },
  );
  return (clubId: number, favorite: boolean) => mutation.mutate({ clubId, favorite });
}
