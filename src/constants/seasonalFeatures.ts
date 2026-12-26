// [공통 > 공개 설정] FE와 사이트맵, 별도로 빌드하는 검색 Worker가 같은 출시 기본값을 쓴다.
/** 'true'·'false'만 인정하고, 비었거나 다른 값이면 기본값을 쓴다 */
export const readFlag = (value: string | undefined, defaultValue: boolean): boolean => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return defaultValue;
};

export const seasonalFeatures = (awards?: string, mandalart?: string) => ({
  AWARDS: readFlag(awards, false),
  MANDALART: readFlag(mandalart, false),
});
