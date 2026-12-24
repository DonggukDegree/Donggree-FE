/** [내 학업 정보 관리] 졸업 요건 기준 학과 변경은 수강 로드맵 플래그를 켠 곳에서만 보이는지 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';

import AcademicRecords from '@/pages/myPage/academicRecords';

const features = vi.hoisted(() => ({ ROADMAP: false }));

vi.mock('@/constants/features', () => ({ FEATURES: features }));
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@/hooks/useInView', () => ({ default: () => [null, true] }));
vi.mock('@/hooks/report/useUserReports', () => ({ default: () => ({ data: { meta: {} } }) }));
vi.mock('@/hooks/report/useAcademicRecordsEditor', () => ({ default: () => ({ editMode: false, semesters: [] }) }));
vi.mock('@/components/academicRecords/basicInfoSection', () => ({ default: () => '기본 정보' }));
vi.mock('@/components/academicRecords/departmentSection', () => ({ default: () => '졸업 요건 기준 학과' }));

beforeEach(() => {
  features.ROADMAP = false;
});

it('수강 로드맵 공개 전에는 학과 변경을 숨김', () => {
  const html = renderToStaticMarkup(<AcademicRecords />);
  expect(html).toContain('기본 정보');
  expect(html).not.toContain('졸업 요건 기준 학과');
});

it('수강 로드맵을 공개하면 학과 변경도 함께 보임', () => {
  features.ROADMAP = true;
  expect(renderToStaticMarkup(<AcademicRecords />)).toContain('졸업 요건 기준 학과');
});
