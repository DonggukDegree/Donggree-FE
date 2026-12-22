/** [온보딩·프로필] 담당 학과 입력칸의 글자 수 제한과 오류 문구 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import StaffDepartmentField from '@/components/onboarding/staffDepartmentField';

it('100자까지 자유롭게 입력하고 오류 문구를 보여줌', () => {
  const html = renderToStaticMarkup(
    <StaffDepartmentField value="법학과" error="*담당 학과를 입력해주세요." onChange={vi.fn()} onBlur={vi.fn()} />,
  );
  expect(html).toContain('>담당 학과<');
  expect(html).toMatch(/<input[^>]*maxLength="100"[^>]*value="법학과"/);
  expect(html).toContain('*담당 학과를 입력해주세요.');
});
