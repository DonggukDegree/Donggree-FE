/** [관리자] 과목·졸업 요건·FAQ 콜아웃의 교직원 안내와 졸업 세트 폼에서 뺀 항목 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import RequirementSetForm from '@/components/admin/requirementSet/requirementSetForm';
import { STAFF_READ_ONLY_NOTICE } from '@/constants/memberType';
import CourseClassifications from '@/pages/admin/courseClassifications';
import Faqs from '@/pages/admin/faqs';
import GraduationRequirements from '@/pages/admin/graduationRequirements';

const state = vi.hoisted(() => ({ access: 'full' as 'full' | 'staff' }));

// 콜아웃만 확인하므로 편집 훅은 빈 값, 폼·필터·목록은 빈 화면으로 둔다.
vi.mock('@/hooks/auth/useAdminAccess', () => ({ default: () => ({ access: state.access, isChecking: false }) }));
vi.mock('@/hooks/admin/editors/useCourseClassificationEditor', () => ({ default: () => ({}) }));
vi.mock('@/hooks/admin/editors/useGraduationRuleEditor', () => ({ default: () => ({}) }));
vi.mock('@/hooks/admin/editors/useRequirementSetEditor', () => ({ default: () => ({ ruleIds: new Set() }) }));
vi.mock('@/hooks/admin/editors/useFaqEditor', () => ({ default: () => ({}) }));
vi.mock('@/components/admin/courseClassification/courseClassificationForm', () => ({ default: () => null }));
vi.mock('@/components/admin/courseClassification/courseClassificationFilters', () => ({ default: () => null }));
vi.mock('@/components/admin/courseClassification/courseClassificationTable', () => ({ default: () => null }));
vi.mock('@/components/admin/graduationRule/graduationRuleForm', () => ({ default: () => null }));
vi.mock('@/components/admin/graduationRule/graduationRuleFilters', () => ({ default: () => null }));
vi.mock('@/components/admin/graduationRule/graduationRuleTable', () => ({ default: () => null }));
vi.mock('@/components/admin/faq/faqForm', () => ({ default: () => null }));
vi.mock('@/components/admin/faq/faqTable', () => ({ default: () => null }));

beforeEach(() => {
  state.access = 'full';
});

describe('관리자 콜아웃', () => {
  it('교직원 졸업 요건 관리는 규칙과 세트를 함께 설명하고 탭을 숨김', () => {
    state.access = 'staff';
    const html = renderToStaticMarkup(<GraduationRequirements />);
    expect(html).toContain(STAFF_READ_ONLY_NOTICE);
    for (const term of ['졸업 규칙', '졸업 세트', '졸업 규칙 필터'])
      expect(html).toMatch(new RegExp(`<u[^>]*>${term}</u>`));
    expect(html).not.toContain('* 수정 시 DB에 즉시 반영되므로');
  });

  it('전체 관리자 졸업 규칙 콜아웃은 교직원 안내가 설명보다 먼저 나옴', () => {
    const html = renderToStaticMarkup(<GraduationRequirements />);
    expect(html.indexOf(STAFF_READ_ONLY_NOTICE)).toBeGreaterThan(-1);
    expect(html.indexOf(STAFF_READ_ONLY_NOTICE)).toBeLessThan(html.indexOf('졸업 규칙은 졸업 판정에'));
  });

  it.each(['full', 'staff'] as const)('과목 관리(%s)는 교직원 안내를 첫 줄에 한 번만 보여줌', (access) => {
    state.access = access;
    const html = renderToStaticMarkup(<CourseClassifications />);
    expect(html.split(STAFF_READ_ONLY_NOTICE)).toHaveLength(2);
    expect(html.indexOf(STAFF_READ_ONLY_NOTICE)).toBeLessThan(html.indexOf('과목 관리는 매년'));
    expect(html.includes('* 수정 시 DB에 즉시 반영되므로')).toBe(access === 'full');
  });

  it('FAQ 관리는 교직원 작성 안내를 작성 가이드보다 먼저 보여줌', () => {
    const html = renderToStaticMarkup(<Faqs />);
    expect(html.indexOf('교직원 계정도 FAQ 작성이 가능합니다.')).toBeGreaterThan(-1);
    expect(html.indexOf('교직원 계정도 FAQ 작성이 가능합니다.')).toBeLessThan(html.indexOf('작성 가이드'));
  });
});

it('졸업 세트 폼에 버전·과정 구분 안내와 시트 이미지 URL 입력칸이 없음', () => {
  const html = renderToStaticMarkup(
    <RequirementSetForm
      colleges={[]}
      departments={[]}
      allDepartments={[]}
      sets={[]}
      selectedRuleCount={0}
      form={{
        id: null,
        departmentId: null,
        collegeName: '',
        departmentName: '',
        yearStart: '',
        yearEnd: '',
        track: 'ALL',
        version: '',
        description: '',
        studentNotice: '',
        sheetImageUrl: '',
        active: true,
      }}
      isSaving={false}
      isLoadingDetail={false}
      onChange={vi.fn()}
      onNew={vi.fn()}
      onLoadSet={vi.fn()}
      onSubmit={vi.fn()}
    />,
  );
  expect(html).toContain('학생 리포트 추가 확인사항');
  for (const removed of ['버전·활성 정책', '공학인증을 운영해', '시트 이미지']) expect(html).not.toContain(removed);
});
