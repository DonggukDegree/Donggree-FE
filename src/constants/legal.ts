// 자체 HTML을 발행하는 공개 문서. 검색 Worker의 SPA 화면 목록과 별개로 관리한다.
// 소셜 로그인 배포 전에 두 문서에 동일한 실제 시행일을 지정한다.
export const LEGAL_REVISION = {
  version: '1.0.2',
  effectiveDate: null,
  effectiveLabel: 'Google과 네이버 로그인 제공 시작일',
} as const;

export const LEGAL_PAGES = {
  privacy: {
    title: '개인정보처리방침',
    description: '동그리가 처리하는 개인정보의 항목과 보유 기간, 파기 절차 및 이용자 권리 행사 방법을 안내합니다.',
    history: 'https://mybluespring.notion.site/38ea6ce30c6e80aeadeadbb076d7ac96?v=38ea6ce30c6e80af8232000c1f96b20f',
    update:
      '기존 문서를 동그리 홈페이지로 옮기고 어워즈 사진 처리와 만다라트 저장 및 삭제 방법을 보충했습니다. 2026년 12월 28일 공개본은 카카오 회원번호만 탈퇴 후 1년간 보관한다고 안내했습니다. 이번에는 Google과 네이버 로그인을 추가하면서 탈퇴 당시 연결된 모든 로그인 수단의 식별자로 보관 범위를 넓히고, 연동 해제 시 삭제 항목을 명시했습니다.',
  },
  terms: {
    title: '서비스 이용약관',
    description: '동그리의 가입 조건, 서비스 이용 방법, 게시물 관리 및 회원 탈퇴에 관한 약관입니다.',
    history: 'https://mybluespring.notion.site/38ea6ce30c6e807a9732e9dd88ec09c9?v=38ea6ce30c6e801796d4000c49b520f1',
    update:
      '기존 문서를 동그리 홈페이지로 옮겼습니다. 서비스 예시에 올해의 어워즈와 만다라트를 추가하고 문장을 다듬었습니다. 2026년 12월 28일 공개본에서 부칙의 시행일만 변경했습니다.',
  },
} as const;

export type TLegalPage = keyof typeof LEGAL_PAGES;

export function legalPageFor(path: string): TLegalPage | undefined {
  if (path === '/privacy.html' || path === '/privacy') return 'privacy';
  if (path === '/terms.html' || path === '/terms') return 'terms';
  return undefined;
}
