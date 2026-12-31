import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Loading from '@/components/common/feedback/loading';

// 공통 레이아웃이 이 표시로 로딩 중 푸터를 숨긴다. 사라지면 푸터가 밀리는 화면 밀림(CLS)이 다시 생긴다.
describe('Loading 화면 전체 로딩 표시', () => {
  it('전체 화면은 부모 높이와 글자에 영향받지 않고 인라인은 본문에 남는다', () => {
    const page = renderToStaticMarkup(<Loading />);
    expect(page).toContain('fixed inset-0');
    if (page.includes('<svg')) expect(page).toContain('absolute top-1/2');
    expect(renderToStaticMarkup(<Loading variant="inline" />)).not.toContain('fixed inset-0');
  });

  it('화면 전체 로딩에만 data-page-loading을 단다', () => {
    expect(renderToStaticMarkup(<Loading />)).toContain('data-page-loading="true"');
    expect(renderToStaticMarkup(<Loading variant="inline" />)).not.toContain('data-page-loading');
  });
});

describe('Loading 새 디자인', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('그림 주소가 있으면 글자와 원 없이 캐릭터만 보이고, 읽어 주는 이름은 남긴다', async () => {
    vi.stubEnv('VITE_FEATURE_PWA', 'true');
    vi.stubEnv('VITE_PAGE_ICON_URL', '/characters');
    vi.resetModules();
    const { default: NewLoading } = await import('@/components/common/feedback/loading');
    const html = renderToStaticMarkup(<NewLoading />);
    expect(html).toContain('/characters/loading-walk.webp');
    expect(html).toContain('aria-label="불러오는 중"');
    expect(html).not.toMatch(/<svg|Loading\.\.\./);
  });
});
