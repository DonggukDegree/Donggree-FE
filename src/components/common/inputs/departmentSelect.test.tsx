/** [공용 > 학과 선택] 지금 학과 표시와 목록에 없는 학과 유지 */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import DepartmentSelect from '@/components/common/inputs/departmentSelect';

const departments = [
  { id: 1, collegeName: 'AI융합대학', departmentName: '컴퓨터공학전공' },
  { id: 2, collegeName: '경영대학', departmentName: '경영학과' },
];
const render = (collegeName: string | null, departmentName: string | null) =>
  renderToStaticMarkup(
    <DepartmentSelect
      departments={departments}
      collegeName={collegeName}
      departmentName={departmentName}
      onSelect={() => {}}
    />,
  );

it('지금 학과를 고른 상태로 보여 주고 같은 단과대학의 학과만 고르게 한다', () => {
  const markup = render('AI융합대학', '컴퓨터공학전공');
  expect(markup).toContain('value="컴퓨터공학전공" selected=""');
  expect(markup).not.toContain('경영학과');
});

it('졸업 요건이 없어 목록에 없는 학과도 지금 학과로 보여 준다', () => {
  expect(render('공과대학', '건축공학부')).toContain('value="건축공학부" selected=""');
});

it('단과대학을 고르기 전에는 학과를 고를 수 없다', () => {
  expect(render(null, null)).toMatch(/aria-label="학과"[^>]*disabled/);
});
