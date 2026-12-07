/**
 * [동아리] 쓰기 버튼(등록·수정·모집·다시 요청) 확인
 * 비회원은 로그인 유도를, 학생 인증이 없는 회원은 학생 인증 안내(외부인은 읽기 전용 안내)를 띄우고 화면을 옮기지 않는다.
 * 교직원에게는 쓰기 버튼 자체를 숨긴다(showsClubWriteActions). 서버도 쓰기 요청마다 다시 검증한다(CLUB403_1).
 * 비회원도 여는 공개 화면이라 내 정보는 비회원을 로그인 화면으로 보내지 않는 공개 조회(usePublicViewer)로 읽는다.
 */
import { useLocation } from 'react-router-dom';

import usePublicViewer from '@/hooks/auth/usePublicViewer';
import { useModalStore } from '@/stores/modalStore';
import { promptLogin } from '@/utils/auth/loginPrompt';
import { canWriteClub } from '@/utils/club/club';

export default function useClubWriteGuard() {
  const { user, isGuest } = usePublicViewer();
  const { pathname } = useLocation();
  const openStudentVerification = useModalStore((state) => state.openStudentVerification);
  return (next: () => void) => {
    if (isGuest) {
      promptLogin('write', pathname);
      return;
    }
    if (!canWriteClub(user)) {
      openStudentVerification('club');
      return;
    }
    next();
  };
}
