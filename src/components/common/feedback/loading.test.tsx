import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import Loading from '@/components/common/feedback/loading';

// 공통 레이아웃이 이 표시로 로딩 중 푸터를 숨긴다. 사라지면 푸터가 밀리는 화면 밀림(CLS)이 다시 생긴다.
describe('Loading 화면 전체 로딩 표시', () => {
  it('화면 전체 로딩에만 data-page-loading을 단다', () => {
    expect(renderToStaticMarkup(<Loading />)).toContain('data-page-loading="true"');
    expect(renderToStaticMarkup(<Loading variant="inline" />)).not.toContain('data-page-loading');
  });
});
