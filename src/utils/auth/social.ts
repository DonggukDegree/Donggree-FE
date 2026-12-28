/** [로그인] 활성 제공자와 마지막 성공 수단. 계정 식별 정보는 저장하지 않는다. */
import { FEATURES } from '@/constants/features';
import type { TProvider } from '@/types/auth/TSocialAccount';

export const providerLabels = { KAKAO: '카카오', GOOGLE: 'Google', NAVER: '네이버' } as const;
export const activeProviders = (): TProvider[] => {
  const providers: TProvider[] = ['KAKAO'];
  if (FEATURES.SOCIAL_LOGIN && FEATURES.GOOGLE_LOGIN) providers.push('GOOGLE');
  if (FEATURES.SOCIAL_LOGIN && FEATURES.NAVER_LOGIN) providers.push('NAVER');
  return providers;
};
export const methodFor = (value: string | null) => (value === 'google' || value === 'naver' ? value : 'kakao');
export const authUrl = (provider: TProvider, social = false) =>
  `${import.meta.env.VITE_API_URL}/oauth2/authorization/${provider.toLowerCase()}${social ? '?social=1' : ''}`;
const key = 'lastLoginMethod';
export function lastLogin() {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function rememberLogin(method: string) {
  try {
    localStorage.setItem(key, method);
  } catch {
    /* 저장소 차단 시 표시만 생략한다. */
  }
}
export function forgetLogin(provider: TProvider) {
  try {
    if (lastLogin() === provider.toLowerCase()) localStorage.removeItem(key);
  } catch {
    /* 저장소 차단 */
  }
}
