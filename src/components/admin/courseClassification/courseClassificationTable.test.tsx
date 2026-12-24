/** [관리자 > 과목 관리] 필터와 목록이 한 섹션에 놓이는지 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import CourseClassificationFilters from '@/components/admin/courseClassification/courseClassificationFilters';
import CourseClassificationTable from '@/components/admin/courseClassification/courseClassificationTable';

it.each([true, false])('필터는 별도 제목 없이 목록 제목과 표 사이에 있음 (조회 전용 %s)', (readOnly) => {
  const html = renderToStaticMarkup(
    <CourseClassificationTable
      courses={[]}
      selectedIds={new Set()}
      isLoading={false}
      isError={false}
      readOnly={readOnly}
      onToggleAll={vi.fn()}
      onToggleRow={vi.fn()}
      filterSlot={
        <CourseClassificationFilters
          areaTypes={[]}
          selectedAreaTypeIds={[]}
          selectedCourseTypes={[]}
          yearInput=""
          onAreaTypeToggle={vi.fn()}
          onCourseTypeToggle={vi.fn()}
          onYearInputChange={vi.fn()}
          onApply={vi.fn()}
          onReset={vi.fn()}
        />
      }
    />,
  );
  expect(html.match(/<section/g)).toHaveLength(1);
  expect(html).not.toContain('과목 분류 필터');
  expect(html.indexOf('과목 분류 목록')).toBeLessThan(html.indexOf('필터 적용'));
  expect(html.indexOf('필터 적용')).toBeLessThan(html.indexOf('<table'));
});
