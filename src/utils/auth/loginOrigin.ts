/**
 * [로그인 > 분석] 게임에서 시작한 로그인 표시
 * 게임의 로그인 유도 버튼에서 넘어온 경우 어느 게임인지 잠시 남겨, 로그인 성공·가입(온보딩) 완료 이벤트에 붙인다.
 * 회원 정보는 담지 않고 30분이 지나면 무시한다.
 */
export type TLoginOrigin = 'fence' | 'mystery';

const KEY = 'analytics.loginOrigin';
const MAX_AGE = 30 * 60 * 1000;

export const markLoginOrigin = (origin: TLoginOrigin) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ origin, at: Date.now() }));
  } catch {
    /* 저장소 차단 시 출처 없이 이용 */
  }
};

export const readLoginOrigin = (): TLoginOrigin | undefined => {
  try {
    const saved = sessionStorage.getItem(KEY);
    if (!saved) return undefined;
    const value = JSON.parse(saved);
    const fresh = typeof value.at === 'number' && Date.now() - value.at >= 0 && Date.now() - value.at <= MAX_AGE;
    return fresh && (value.origin === 'fence' || value.origin === 'mystery') ? value.origin : undefined;
  } catch {
    return undefined;
  }
};

export const clearLoginOrigin = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* 무시 */
  }
};
