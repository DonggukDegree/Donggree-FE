import type { ReactNode } from 'react';

import type { TReportBlockReason } from '@/constants/analytics';

/**
 * [학업 리포트] alert 모달 문구 모음
 *
 * 성적표 업로드·졸업 판정 화면에서 띄우는 안내 모달의 텍스트를 한곳에 모은다.
 * icon/buttonText/onConfirm 등 동작은 호출부가 정하고, 여기서는 문구만 관리한다.
 *
 * 상황은 크게 둘로 나뉜다.
 *  - 리포트를 못 만든 경우: 업로드가 실패해 되돌아가야 한다. (파일 오류·미지원·본인 불일치)
 *  - 리포트는 만들었지만 부정확할 수 있는 경우: 화면은 보여 주되 신뢰도를 알린다. (학점 불일치·학적 유의사항)
 *
 * 서버 에러 코드로 찾아야 하는 문구는 아래 TRANSCRIPT_ERROR_MODAL 맵이 이름 상수를 가리킨다.
 * 화면에서 직접 쓸 때는 맵이 아니라 이름 상수를 참조할 것. (코드만 보고 무슨 문구인지 알 수 있도록)
 */
export type TReportModalContent = {
  title: string;
  subtitle: ReactNode;
  description: string;
};

// ── 리포트를 만들지 못한 경우 ────────────────────────────────

/** PDF 텍스트 추출 실패 (TRANSCRIPT400_2 / INVALID_PDF_FILE) */
export const PDF_READ_FAILED_MODAL: TReportModalContent = {
  title: '파일 읽기에 실패했어요',
  subtitle: '파일이 손상되었거나 형식이 올바르지 않아요',
  description: `안내된 다운로드 방법에 따라 정확한 파일을 업로드해주세요.\n다른 문제가 있다면 고객지원에 문의해주세요.`,
};

/** 필수 메타 필드(학번·성명 등) 누락 (TRANSCRIPT400_1 / PDF_PARSING_FAILED) */
export const PDF_FORMAT_INVALID_MODAL: TReportModalContent = {
  title: 'PDF 형식이 올바르지 않아요',
  subtitle: '업로드한 파일이 취득교과목 영역별 분류표가 맞나요?',
  description: `안내된 다운로드 방법에 따라 정확한 파일을 업로드해주세요.\n다른 문제가 있다면 고객지원에 문의해주세요.`,
};

/**
 * 아직 졸업 요건이 준비되지 않은 학과·학번.
 *  - TRANSCRIPT400_3: 학과가 department 테이블에 없음 (현재 관리자 미리보기에서만 발생)
 *  - GRADUATION404_2: 세부 사유가 없는 이전 서버 응답의 기본 안내
 * 세부 사유가 있는 GRADUATION404_2는 아래 REPORT_UNAVAILABLE_MODAL을 쓴다.
 */
export const UNSUPPORTED_CURRICULUM_MODAL: TReportModalContent = {
  title: '동그리가 아직 지원하지 않는 학과·학번이에요',
  subtitle: '해당 학과 또는 학번의 졸업 요건이 등록되어 있지 않아요',
  description: `지원 대상을 확대하고 있으니 조금만 기다려주세요.\n빠른 지원을 원한다면 고객지원에 문의해주세요.`,
};

/** 서버 오류(5xx)·응답 없음. 파일이나 사용자 정보 문제가 아니므로 같은 파일로 다시 시도하도록 안내한다. */
export const TRANSCRIPT_SERVER_ERROR_MODAL: TReportModalContent = {
  title: '일시적인 오류로 성적표를 처리하지 못했어요',
  subtitle: '파일이나 입력한 정보의 문제가 아니에요',
  description: `잠시 후 같은 파일로 다시 시도해주세요.\n계속 실패한다면 고객지원에 문의해주세요.`,
};

/** 본인 인증 정보와 PDF 학번/이름 불일치 (USER403_1 / PDF_OWNER_MISMATCH). 로그인 만료가 아니다. */
export const OWNER_MISMATCH_MODAL: TReportModalContent = {
  title: '사용자 정보와 PDF 정보가 일치하지 않아요',
  subtitle: '동그리는 타인의 PDF 업로드를 허용하지 않아요.',
  description: `사용자 정보를 잘못 입력했다면 마이페이지에서 수정해주세요.\n다른 문제가 있다면 고객지원에 문의해주세요.`,
};

/** 다른 계정에서 이미 본인 인증한 학번 (USER409_2) */
export const STUDENT_ID_VERIFIED_ELSEWHERE_MODAL: TReportModalContent = {
  title: '이미 다른 계정에서 인증한 학번이에요',
  subtitle: '한 학번은 한 계정에서만 본인 인증할 수 있어요.',
  description: `전에 가입한 계정이 있다면 그 계정으로 로그인해주세요.\n본인이 인증한 적이 없다면 고객지원에 문의해주세요.`,
};

/**
 * 성적표는 저장됐지만 졸업 리포트를 판정할 수 없는 경우(GRADUATION404_2의 세부 사유).
 * 업로드 실패와 혼동하지 않도록 저장 사실을 먼저 알린다.
 */
export const REPORT_UNAVAILABLE_MODAL: Record<TReportBlockReason, TReportModalContent> = {
  // 학과명 표기가 달라 연결하지 못한 경우가 많아 학과명 확인을 위한 문의를 안내한다.
  // 이미 저장된 성적표는 학과 별칭 추가만으로 자동 연결되지 않으므로 재업로드 불필요를 약속하지 않는다.
  department_unresolved: {
    title: '성적표의 학과를 확인하지 못했어요',
    subtitle: '성적표는 저장됐지만 PDF의 학과를 동그리 학과 목록과 연결하지 못했어요',
    description: `최신 PDF로 다시 올려도 같다면 고객지원에 소속 학과명을 알려주세요.\n학과가 연결되면 리포트를 볼 수 있어요.`,
  },
  // 판정은 조회 시점에 이뤄지므로 요건이 등록되면 다시 올리지 않아도 된다.
  requirement_missing: {
    title: '졸업 요건을 준비하고 있는 학과·학번이에요',
    subtitle: '성적표는 저장됐지만 해당 학과·학번의 졸업 요건이 아직 등록되지 않았어요',
    description: `요건이 등록되면 다시 업로드하지 않아도 리포트를 볼 수 있어요.\n빠른 지원을 원한다면 고객지원에 문의해주세요.`,
  },
};

/**
 * 성적표 업로드(PUT /api/users/me/reports) 실패 시 서버 에러 코드로 찾는 문구.
 * 모달을 띄우는 에러만 싣는다. (404는 NotFound로 이동, 5xx·응답 없음은 TRANSCRIPT_SERVER_ERROR_MODAL, 그 밖은 토스트)
 */
export const TRANSCRIPT_ERROR_MODAL: Record<string, TReportModalContent> = {
  TRANSCRIPT400_1: PDF_FORMAT_INVALID_MODAL,
  TRANSCRIPT400_2: PDF_READ_FAILED_MODAL,
  TRANSCRIPT400_3: UNSUPPORTED_CURRICULUM_MODAL,
  USER403_1: OWNER_MISMATCH_MODAL,
  USER409_2: STUDENT_ID_VERIFIED_ELSEWHERE_MODAL,
};

// ── 리포트는 만들었지만 부정확할 수 있는 경우 ──────────────────

// 학점 수치만 primary-60 색으로 강조한다.
const highlightCredit = (value: number) => <span className="text-primary-60">{value}학점</span>;

/**
 * 업로드는 성공했지만 학점 정합성(creditGap)이 맞지 않는 경우.
 * 수치를 문구에 넣어야 해서 함수로 둔다. 업로드 직후 1회만 띄운다.
 */
export const CREDIT_GAP_MODAL = {
  // 양수: PDF 총취득학점 > 인식된 취득학점 합 → 누락된 수강 이력을 추가해야 함
  positive: (creditGap: number): TReportModalContent => ({
    title: '동그리가 정확한 분석에 실패했어요',
    subtitle: <>동그리가 찾은 학점이 실제 취득한 학점보다 {highlightCredit(creditGap)} 모자라요.</>,
    description: `지금 제공하는 리포트는 정확하지 않을 수 있어요.\n학업정보 수정에서 누락된 과목을 추가해주세요.`,
  }),
  // 음수: 인식된 취득학점 합 > PDF 총취득학점 → 과목이 더 많이 인식됨(중복 등)
  negative: (creditGap: number): TReportModalContent => ({
    title: '동그리가 정확한 분석에 실패했어요',
    subtitle: <>동그리가 찾은 학점이 실제 취득한 학점보다 {highlightCredit(Math.abs(creditGap))} 많아요.</>,
    description: `지금 제공하는 리포트는 정확하지 않을 수 있어요.\n학업정보 수정에서 중복되거나 잘못 입력된 과목을 확인해주세요.`,
  }),
};

/** 판정 범위 밖의 복수전공·부전공·편입 정보가 있는 경우. 리포트는 보여 주되 정확도를 안내한다. */
export const UNSUPPORTED_MAJOR_MODAL: TReportModalContent = {
  title: '동그리가 정확한 분석에 실패했어요',
  subtitle: (
    <>
      <span className="text-primary-60">일부 복수전공·부전공·편입</span> 정보는 아직 완전히 판정하지 못해요.
    </>
  ),
  description: `지금 제공하는 리포트는 주전공 기준이며, 정확하지 않을 수 있어요.\n빠른 지원을 원한다면 고객지원에 문의해주세요.`,
};

/** F 평가방식 추론이 모호하거나 원문 요약과 맞지 않는 경우의 확인 안내. */
export const GRADE_REVIEW_MODAL = {
  forCount: (count: number): TReportModalContent => ({
    title: '일부 F 과목의 평가방식을 확인해주세요',
    subtitle: 'F 과목의 평가방식에 따라 평점 계산이 달라져요.',
    description: `확인하지 못한 ${count}개 과목은 우선 F(등급)으로 저장했어요.\n학업정보 수정에서 F(등급)·F(NP)를 확인해주세요.`,
  }),
  withCreditGap: (creditGap: number): TReportModalContent => ({
    title: '동그리가 정확한 분석에 실패했어요',
    subtitle: '취득학점과 일부 F 과목의 확인이 필요해요',
    description: `인식한 취득학점이 원문보다 ${Math.abs(creditGap)}학점 ${creditGap > 0 ? '모자라고' : '많고'}, 일부 F의 평가방식을 구분하지 못했어요.\n학업정보 수정에서 과목 내역과 F(등급)·F(NP)를 확인해주세요.`,
  }),
};
