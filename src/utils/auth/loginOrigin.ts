/** [로그인 > 분석] 로그인 출처와 복귀할 내부 경로만 30분간 보관한다. */
export type TLoginOrigin = 'fence' | 'mystery' | 'map' | 'clubs' | 'mandalart';

const KEY = 'analytics.loginOrigin';
const MAX_AGE = 30 * 60 * 1000;
const ORIGINS: readonly TLoginOrigin[] = ['fence', 'mystery', 'map', 'clubs', 'mandalart'];
const RETURN_PATH_MAX_LENGTH = 200;

// 같은 사이트 안의 경로만 돌아갈 곳으로 인정한다. (//다른도메인·역슬래시·로그인 화면 재진입 차단)
export const isSafeReturnPath = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.length <= RETURN_PATH_MAX_LENGTH &&
  /^\/(?![/\\])[^\s\\]*$/.test(value) &&
  !/^\/login(?:[/?#]|$)/.test(value);

export const markLoginOrigin = (origin: TLoginOrigin, returnPath?: string) => {
  try {
    const saved = { origin, at: Date.now(), ...(isSafeReturnPath(returnPath) ? { returnPath } : {}) };
    sessionStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* 저장소 차단 시 출처 없이 이용 */
  }
};

const readSaved = (): { origin: TLoginOrigin; returnPath?: string } | undefined => {
  try {
    const saved = sessionStorage.getItem(KEY);
    if (!saved) return undefined;
    const value = JSON.parse(saved);
    const fresh = typeof value.at === 'number' && Date.now() - value.at >= 0 && Date.now() - value.at <= MAX_AGE;
    if (!fresh || !ORIGINS.includes(value.origin)) return undefined;
    return { origin: value.origin, returnPath: isSafeReturnPath(value.returnPath) ? value.returnPath : undefined };
  } catch {
    return undefined;
  }
};

export const readLoginOrigin = (): TLoginOrigin | undefined => readSaved()?.origin;

// 로그인 유도 시 보던 화면. 없거나 오래됐으면 undefined라 호출부의 기본 이동(홈)을 따른다.
export const readLoginReturnPath = (): string | undefined => readSaved()?.returnPath;

export const clearLoginOrigin = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* 무시 */
  }
};
