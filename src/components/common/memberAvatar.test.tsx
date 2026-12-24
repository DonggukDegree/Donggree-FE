import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { TAvatarCharacter } from '@/utils/user/profileCharacter';

const render = async (character: TAvatarCharacter | null) => {
  vi.resetModules();
  const { default: MemberAvatar } = await import('@/components/common/memberAvatar');
  return renderToStaticMarkup(<MemberAvatar character={character} className="h-8 w-8" />);
};

describe('MemberAvatar', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('새 디자인에서는 캐릭터 그림을 쓰고, 캐릭터가 없으면 기본 아바타를 쓴다', async () => {
    vi.stubEnv('VITE_FEATURE_REDESIGN', 'true');
    vi.stubEnv('VITE_PAGE_ICON_URL', '/characters');
    expect(await render('COFFEE')).toContain('/characters/profile-coffee.webp');
    expect(await render(null)).not.toContain('<img');
  });

  it('새 디자인을 끄면 기본 아바타만 쓴다', async () => {
    vi.stubEnv('VITE_FEATURE_REDESIGN', 'false');
    vi.stubEnv('VITE_PAGE_ICON_URL', '/characters');
    expect(await render('COFFEE')).not.toContain('<img');
  });
});
