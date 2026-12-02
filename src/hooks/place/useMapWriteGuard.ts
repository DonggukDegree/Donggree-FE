/**
 * [동글맵] 쓰기(장소 등록·정보 수정·신고·리뷰) 전 확인
 * 비회원은 로그인 유도를, 쓰기 권한이 없는 회원은 학생 인증 안내를 띄우고 false를 돌려준다.
 * 학생 인증 안내 모달은 외부인·승인 대기 교직원에게 인증 경로 대신 읽기 전용·승인 대기 안내를 보여준다.
 * 서버도 쓰기 요청마다 다시 검증한다.
 */
import { useLocation } from 'react-router-dom';

import useMapViewer from '@/hooks/place/useMapViewer';
import { useModalStore } from '@/stores/modalStore';
import { guardGuestAction, promptMapLogin } from '@/utils/place/mapLoginPrompt';
import { canWritePlace } from '@/utils/place/placeForm';

export default function useMapWriteGuard() {
  const { user, isGuest } = useMapViewer();
  const { pathname } = useLocation();
  const openStudentVerification = useModalStore((state) => state.openStudentVerification);

  return () => {
    if (!guardGuestAction(isGuest, 'write', (trigger) => promptMapLogin(trigger, pathname))) return false;
    if (!canWritePlace(user)) {
      openStudentVerification();
      return false;
    }
    return true;
  };
}
