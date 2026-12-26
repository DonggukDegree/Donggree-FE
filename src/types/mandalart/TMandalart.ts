/** [만다라트] 중앙 연도는 카드에 고정하고 목표와 실천만 보관한다. */
export type TPlan = { t: number; f: number; goals: string[][]; done: boolean[] };
export type TSavedPlan = Omit<TPlan, 't' | 'f'> & { theme: string; font: string; version: number };
export type TSaveRequest = Omit<TSavedPlan, 'version'> & { version: number | null };
export type TCell = { g: number; idx: number; x: number; y: number; u: number };
export type TStep = 0 | 1 | 2 | 3 | 4 | 5;
