/** [관리자 > PDF 리포트 테스트] 안내 콜아웃, 업로드 전 상태, 오류, 결과 화면 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminReportPreview from '@/pages/admin/reportPreview';

const state = vi.hoisted(() => ({
  data: undefined as unknown,
  error: null as unknown,
  isPending: false,
}));

vi.mock('@/hooks/admin/mutations/useReportPreview', () => ({
  default: () => ({ ...state, preview: vi.fn(), reset: vi.fn() }),
}));
vi.mock('@/components/report/graduationReport', () => ({ default: () => <p>졸업 리포트 본문</p> }));

const render = () => renderToStaticMarkup(<AdminReportPreview />);

describe('PDF 리포트 테스트', () => {
  beforeEach(() => {
    state.data = undefined;
    state.error = null;
    state.isPending = false;
  });

  it('업로드 전에는 용도, 사용 방법, 개인정보, 유의사항 안내를 보여줌', () => {
    const html = render();
    ['어떤 화면인가요?', '사용 방법', '개인정보는 어떻게 처리되나요?', '확인해주세요'].forEach((title) =>
      expect(html).toContain(`${title}</h2>`),
    );
    expect(html).toContain('* 교직원 계정도 PDF 리포트 테스트를 이용할 수 있습니다.');
    expect(html).toContain('복수전공은 1개까지 판정되며');
    expect(html).toContain('최종 졸업 여부를 책임지지 않으므로 참고 부탁드립니다.');
  });

  it('PDF를 고르기 전에는 리포트 보기가 비활성', () => {
    const html = render();
    expect(html).toContain('취득교과목 영역별 분류표 PDF 업로드</h2>');
    expect(html).toContain('눌러서 PDF를 선택해주세요.');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>리포트 보기<\/button>/);
  });

  it('오류가 나면 업로드 카드 안에 안내를 보여줌', () => {
    state.error = new Error('실패');
    expect(render()).toMatch(/<form[\s\S]*role="alert"[\s\S]*<\/form>/);
  });

  it('결과가 나오면 안내와 업로드 대신 다시 하기와 리포트를 보여줌', () => {
    state.data = { report: {}, details: {} };
    const html = render();
    expect(html).toContain('졸업 리포트 본문');
    expect(html).toMatch(/<button[^>]*>다시 하기<\/button>/);
    expect(html).not.toContain('어떤 화면인가요?');
    expect(html).not.toContain('<form');
  });
});
