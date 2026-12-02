import { Outlet } from 'react-router-dom';

import useUserInfo from '@/hooks/user/useUserInfo';
import StudentOnly from '@/pages/exception/studentOnly';
import { isStudentMember } from '@/utils/user/memberType';

// 동국대 학생 전용 게이트. ProtectedRoute(인증·온보딩) 통과 후, 회원 유형으로 한 번 더 분기한다.
// 학생(SUPER_ADMIN 포함)만 졸업 판정·성적표 업로드·학업정보관리·학교 이메일 인증에 들어간다.
// 교직원·외부인은 다른 화면(업로드 등)으로 보내지 않고 같은 주소에서 안내 화면을 보여준다.
// 회원 유형은 토큰이 아니라 내 정보(GET /api/users/me) 기준이라 외부인→학생 변경이 바로 반영된다.
export default function StudentRoute() {
  const { data } = useUserInfo();
  if (!isStudentMember(data)) return <StudentOnly />;
  return <Outlet />;
}
