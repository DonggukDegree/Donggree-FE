/** [새 홈] 이 기기에서 본 캐릭터 장면 기억. 저장이 막힌 브라우저에서는 매번 처음 온 것으로 본다. */
const SLOT_KEY = 'donggree.home.characterSlot';
const MYSTERY_KEY = 'donggree.home.solvedMystery';

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 저장하지 못하면 인사와 순서만 처음부터 다시 한다.
  }
};

/** 이 시간대에 온 적이 있으면 다음에 보여줄 시간표 순번, 처음이면 null */
export const readNextScene = (slot: string) => {
  const [savedSlot, next] = read(SLOT_KEY)?.split('|') ?? [];
  return savedSlot === slot ? Number(next) || 0 : null;
};
export const saveNextScene = (slot: string, next: number) => write(SLOT_KEY, `${slot}|${next}`);

/** 추리를 맞힌 날의 축하 장면은 한 번 방문에만 보인다. */
export const hasSeenMystery = (gameDate: string) => read(MYSTERY_KEY) === gameDate;
export const saveSeenMystery = (gameDate: string) => write(MYSTERY_KEY, gameDate);
