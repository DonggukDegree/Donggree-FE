import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const render = async (stage: number | null) => {
  vi.resetModules();
  const { default: MemberAvatar } = await import('@/components/common/memberAvatar');
  return renderToStaticMarkup(<MemberAvatar stage={stage} className="h-8 w-8" />);
};

describe('MemberAvatar', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('새 디자인에서는 성장 단계 그림을 쓰고, 단계가 없으면 기본 아바타를 쓴다', async () => {
    vi.stubEnv('VITE_FEATURE_REDESIGN', 'true');
    vi.stubEnv('VITE_PAGE_ICON_URL', '/characters');
    expect(await render(3)).toContain('/characters/profile-3.webp');
    expect(await render(null)).not.toContain('<img');
  });

  it('새 디자인을 끄면 기본 아바타만 쓴다', async () => {
    vi.stubEnv('VITE_FEATURE_REDESIGN', 'false');
    vi.stubEnv('VITE_PAGE_ICON_URL', '/characters');
    expect(await render(3)).not.toContain('<img');
  });
});
