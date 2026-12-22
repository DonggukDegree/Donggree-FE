/**
 * [동글맵] 장소 정보 시트의 내용
 * 고른 장소를 조회해 본문을 보여준다. 손잡이·닫기 버튼·높이는 장소 목록과 같이 쓰는 mapSheet가 맡는다.
 */
import { useEffect } from 'react';

import Loading from '@/components/common/feedback/loading';
import PlaceDetailContent from '@/components/map/placeDetailContent';
import usePlaceDetail from '@/hooks/place/usePlaceDetail';
import type { TPlaceDetail } from '@/types/place/TPlace';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { getErrorStatus } from '@/utils/error';

interface IPlaceSheetProps {
  placeId: number;
  onEdit: (place: TPlaceDetail) => void;
  onReport: (place: TPlaceDetail) => void;
}

export default function PlaceSheet({ placeId, onEdit, onReport }: IPlaceSheetProps) {
  const { data: place, isPending, isError, error } = usePlaceDetail(placeId);

  useEffect(() => {
    if (isError) trackErrorShown('donggle_map', error, true);
  }, [isError, error]);

  if (isPending) return <Loading variant="inline" />;
  if (isError || !place)
    return (
      <p className="py-10 text-center text-body-s text-coolgray-60">
        {getErrorStatus(error) === 404 ? '장소를 찾을 수 없어요.' : '장소 정보를 불러오지 못했어요.'}
      </p>
    );
  return <PlaceDetailContent place={place} onEdit={() => onEdit(place)} onReport={() => onReport(place)} />;
}
