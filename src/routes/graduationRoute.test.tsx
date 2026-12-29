/** [졸업 판정] 화면 모듈이 준비되기 전에 요약 조회를 등록하고 결과를 화면으로 넘긴다. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import GraduationRoute from '@/routes/graduationRoute';

const { summary, view } = vi.hoisted(() => ({
  summary: vi.fn(() => ({ isPending: true })),
  view: vi.fn((_props: { summary: unknown }) => {
    throw new Promise(() => {});
  }),
}));
vi.mock('@/hooks/report/useReportSummary', () => ({ default: summary }));
vi.mock('@/routes/trackedPage', () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/routes/lazyPages', () => ({ Graduation: view }));

it('화면 코드 대기 전에 요약을 조회하고 로딩을 유지한다', () => {
  expect(renderToStaticMarkup(<GraduationRoute />)).toContain('data-page-loading');
  expect(summary).toHaveBeenCalledBefore(view);
  expect(view.mock.calls[0]?.[0].summary).toBe(summary.mock.results[0]?.value);
});
