/** [회원 유형] 온보딩·프로필·관리자 화면이 함께 쓰는 유형 라벨과 안내 문구 */
import type { TMemberType, TSelectableMemberType } from '@/types/user/TGetUserInfo';

// 온보딩·프로필 라디오 순서. 기본 선택 없이 회원이 직접 고른다.
export const MEMBER_TYPE_OPTIONS: { value: TSelectableMemberType; label: string }[] = [
  { value: 'STUDENT', label: '동국대 학생' },
  { value: 'STAFF', label: '교직원' },
  { value: 'EXTERNAL', label: '외부인' },
];

// 관리자 회원 관리 표시용. SUPER_ADMIN은 학생이면서 전체 권한을 가진 운영자다.
export const MEMBER_TYPE_LABELS: Record<TMemberType, string> = {
  STUDENT: '학생',
  STAFF: '교직원',
  EXTERNAL: '외부인',
  SUPER_ADMIN: '최고 관리자',
};

// 교직원 가입(온보딩 또는 외부인→교직원 변경) 성공 안내.
export const STAFF_SIGNUP_MESSAGE =
  '관리자 승인 후 교직원 자격으로 서비스를 이용하실 수 있습니다. 고객지원에 문의해주세요.';

// 승인 대기 교직원이 마이페이지의 관리자 화면 전환 버튼을 눌렀을 때 안내.
export const STAFF_PENDING_MESSAGE = '승인 대기중입니다. 관리자에게 문의하세요.';

// 과목 관리와 졸업 요건 관리 콜아웃 첫 줄. 전체 관리자에게도 교직원의 이용 범위를 알리려고 함께 보여준다.
export const STAFF_READ_ONLY_NOTICE =
  '* 교직원 계정은 목록 조회만 할 수 있습니다. 수정이 필요하다고 보이면 관리자에게 문의해주세요.';

// 학생 전용 기능(졸업 판정·성적표 업로드·학업정보관리·학교 이메일 인증) 차단 안내 화면 제목.
// BE 403(USER403_2) 메시지는 마침표가 붙어 오므로 오류 판정은 코드(또는 마침표를 뗀 문구)로 한다.
export const STUDENT_ONLY_MESSAGE = '동국대 학생만 이용할 수 있어요';
export const STUDENT_ONLY_ERROR_CODE = 'USER403_2';
