/** [졸업 판정 > 리포트] 달성률을 화면에 적는 0~100 정수로 바꾼다. */
export const toPercent = (value: number) => Math.round(Math.min(100, Math.max(0, value)));
