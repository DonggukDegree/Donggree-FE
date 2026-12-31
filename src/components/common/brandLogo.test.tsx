/** [공용 > 브랜드] 바텀바나 새 디자인만 먼저 켰을 때도 기존 로고와 심볼을 유지한다. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import Icon from '@/assets/brand/icon.svg?react';
import NewIcon from '@/assets/brand/iconNew.svg?react';
import Logo from '@/assets/brand/logo.svg?react';
import NewLogo from '@/assets/brand/logoNew.svg?react';
import { BrandIcon, BrandLogo } from '@/components/common/brandLogo';
import { FEATURES } from '@/constants/features';

vi.mock('@/constants/features', () => ({ FEATURES: {} }));

it.each([
  { BOTTOM_BAR: false, REDESIGN: false, PWA: false },
  { BOTTOM_BAR: true, REDESIGN: false, PWA: false },
  { BOTTOM_BAR: true, REDESIGN: true, PWA: false },
  { BOTTOM_BAR: false, REDESIGN: false, PWA: true },
  { BOTTOM_BAR: true, REDESIGN: true, PWA: true },
])('바텀바 $BOTTOM_BAR, 리디자인 $REDESIGN, PWA $PWA에서 로고와 심볼 선택', (flags) => {
  Object.assign(FEATURES, flags);
  const logo = flags.PWA ? <NewLogo data-pwa-logo="" /> : <Logo />;
  const icon = flags.PWA ? <NewIcon /> : <Icon />;

  expect(renderToStaticMarkup(<BrandLogo />)).toBe(renderToStaticMarkup(logo));
  expect(renderToStaticMarkup(<BrandIcon />)).toBe(renderToStaticMarkup(icon));
});
