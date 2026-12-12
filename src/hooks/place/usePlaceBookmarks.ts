/**
 * [동글맵] 장소 북마크
 * 서버에 저장한 내 북마크 장소 ID를 장소 상세 북마크 버튼과 지도 북마크 목록 팝업이 함께 쓴다. 본인 것만 받는다.
 * 버튼은 누르자마자 바뀌고(낙관적 갱신), 실패하면 되돌린 뒤 오류 토스트를 띄우고 GA 오류(donggle_map)로 남긴다.
 * 비회원은 북마크가 없으므로 조회하지 않는다.
 */
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { deletePlaceBookmark, getPlaceBookmarkIds, putPlaceBookmark } from '@/apis/place/place';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import usePublicViewer from '@/hooks/auth/usePublicViewer';
import { useCoreMutation, useCoreQuery } from '@/hooks/customQuery';
import { trackErrorShown } from '@/utils/analytics/analyticsError';

export function useBookmarkedPlaceIds() {
  const { isGuest } = usePublicViewer();
  const { data } = useCoreQuery(QUERY_KEYS.GET_PLACE_BOOKMARKS, getPlaceBookmarkIds, { enabled: !isGuest });
  return data ?? [];
}

export function useTogglePlaceBookmark() {
  const queryClient = useQueryClient();
  const key = QUERY_KEYS.GET_PLACE_BOOKMARKS;
  const mutation = useCoreMutation(
    ({ placeId, bookmarked }: { placeId: number; bookmarked: boolean }) =>
      bookmarked ? putPlaceBookmark(placeId) : deletePlaceBookmark(placeId),
    {
      onMutate: async ({ placeId, bookmarked }) => {
        await queryClient.cancelQueries({ queryKey: key });
        const previous = queryClient.getQueryData<number[]>(key);
        queryClient.setQueryData<number[]>(key, (ids = []) =>
          bookmarked ? [placeId, ...ids.filter((id) => id !== placeId)] : ids.filter((id) => id !== placeId),
        );
        return { previous };
      },
      onError: (error, _variables, context) => {
        const previous = (context as { previous?: number[] } | undefined)?.previous;
        if (previous) queryClient.setQueryData(key, previous);
        trackErrorShown('donggle_map', error);
        toast.error(error.response?.data?.message ?? '북마크를 저장하지 못했어요. 다시 시도해주세요.');
      },
      onSettled: () => {
        void queryClient.invalidateQueries({ queryKey: key });
      },
    },
  );
  return (placeId: number, bookmarked: boolean) => mutation.mutate({ placeId, bookmarked });
}
