/**
 * [로그인 > 분석] 게임·동글맵·동아리 쇼핑에서 시작한 로그인 표시
 * 게임의 로그인 유도 버튼이나 동글맵·동아리 쇼핑 로그인 유도에서 넘어온 경우 어디서 왔는지 잠시 남겨,
 * 로그인 성공·가입(온보딩) 완료 이벤트에 붙인다. 동글맵·동아리는 보던 주소도 함께 남겨 로그인 후 그 화면으로 돌려보낸다.
 * 회원 정보는 담지 않고 30분이 지나면 무시한다.
 */
export type TLoginOrigin = 'fence' | 'mystery' | 'map' | 'clubs';

const KEY = 'analytics.loginOrigin';
const MAX_AGE = 30 * 60 * 1000;
const ORIGINS: readonly TLoginOrigin[] = ['fence', 'mystery', 'map', 'clubs'];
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
