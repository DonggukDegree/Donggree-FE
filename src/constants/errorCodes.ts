// 서버 응답 봉투의 에러 코드 중, 프론트에서 분기에 사용하는 것만 의미 있는 이름으로 모은다.
export const ERROR_CODE = {
  SIGNUP_MATCH: 'AUTH409_3', // 학번과 이름이 모두 일치해 가입 방법을 선택해야 함
  ALREADY_ONBOARDED: 'USER409_1', // 이미 온보딩이 완료된 회원
  IDENTITY_LOCKED: 'USER409_3', // 본인 인증 후 학번/이름 변경 불가
  SCHOOL_EMAIL_CODE_MISMATCH: 'EMAIL400_4', // 학교 이메일 인증 코드 불일치
  SCHOOL_EMAIL_CODE_EXPIRED: 'EMAIL400_3', // 학교 이메일 인증 코드 만료
  SCHOOL_EMAIL_ATTEMPT_LIMIT: 'EMAIL429_2', // 학교 이메일 인증 시도 횟수 초과
  INVALID_GRADE: 'TRANSCRIPT400_4', // 허용되지 않은 이수구분/성적 값
  NO_GRADUATION_REPORT: 'GRADUATION404_1', // 학업 리포트 없음
  NO_REQUIREMENT: 'GRADUATION404_2', // 적용 가능한 졸업 요건 없음
  ROADMAP_DEPARTMENT_REQUIRED: 'ROADMAP404_1', // 신입생이 로드맵 학과를 아직 고르지 않음
  PLACE_VERIFICATION_REQUIRED: 'PLACE403_1', // 동글맵 쓰기에 학생 인증 필요
  PLACE_OUT_OF_SERVICE_AREA: 'PLACE400_1', // 캠퍼스 반경 밖 장소 등록
  PLACE_DUPLICATE: 'PLACE409_1', // 반경 50m 안 같은 이름 장소
  PLACE_EDIT_CONFLICT: 'PLACE409_2', // 장소 정보를 다른 회원이 먼저 수정
  PLACE_REPORT_INVALID: 'PLACE400_4', // 기타 사유 신고에 설명 누락 등 신고 내용 오류
  PLACE_REPORT_DUPLICATE: 'PLACE409_3', // 같은 장소에 처리 대기 신고가 이미 있음
  PLACE_REVIEW_DUPLICATE: 'PLACE409_4', // 이미 리뷰를 쓴 장소
  PLACE_REVIEW_REPORT_DUPLICATE: 'PLACE409_5', // 같은 리뷰에 처리 대기 신고가 이미 있음
  PLACE_REVIEW_HIDDEN: 'PLACE409_6', // 숨겨진 리뷰는 수정 불가
  CLUB_VERIFICATION_REQUIRED: 'CLUB403_1', // 동아리 등록·수정·모집·사진 올리기에 학생 인증 필요
} as const;
