/** [로그인] 카카오 우선 배치와 추가 수단이 꺼진 상태를 검증한다. */
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';

import Login from '@/pages/auth/login';

const flags = vi.hoisted(() => ({ SOCIAL_LOGIN: false, GOOGLE_LOGIN: true, NAVER_LOGIN: true, PWA: false }));
vi.mock('@/constants/features', () => ({ FEATURES: flags }));
vi.mock('@/utils/analytics/analytics', () => ({ trackEvent: vi.fn() }));

it('추가 수단이 없으면 카카오 버튼만 표시한다', () => {
  flags.SOCIAL_LOGIN = false;
  const html = renderToStaticMarkup(<Login />);
  expect(html).toContain('카카오톡으로 로그인');
  expect(html).not.toContain('또는');
  expect(html.match(/<button /g)).toHaveLength(1);
});

it('카카오 아래에는 구분선 하나와 Google, 네이버 순서로 표시한다', () => {
  flags.SOCIAL_LOGIN = true;
  const html = renderToStaticMarkup(<Login />);
  expect(html.match(/또는/g)).toHaveLength(1);
  expect(html).toMatch(/카카오톡으로 로그인.*또는.*Google로 로그인.*네이버 로그인/);
});

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['kakao', '카카오톡으로 로그인'],
  ['google', 'Google로 로그인'],
  ['naver', '네이버 로그인'],
])('마지막으로 성공한 %s 버튼 하나에만 최근 로그인을 표시한다', (method, label) => {
  flags.SOCIAL_LOGIN = true;
  vi.stubGlobal('localStorage', { getItem: (key: string) => (key === 'lastLoginMethod' ? method : null) });
  const html = renderToStaticMarkup(<Login />);
  const buttons = html.match(/<button\b.*?<\/button>/g) ?? [];
  const recent = buttons.filter((button) => button.includes('최근 로그인'));
  expect(recent).toHaveLength(1);
  expect(recent[0]).toContain(label);
  expect(recent[0]).toContain('-top-3 right-2 rounded-full bg-coolgray-90');
  expect(recent[0]).toContain('text-white');
  expect(buttons.find((button) => button.includes('네이버 로그인'))).toContain('bg-[#03A94D]');
});

it('저장된 수단이 없으면 최근 로그인 표시를 생략한다', () => {
  flags.SOCIAL_LOGIN = true;
  vi.stubGlobal('localStorage', { getItem: () => null });
  expect(renderToStaticMarkup(<Login />)).not.toContain('최근 로그인');
});
