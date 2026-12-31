// [만다라트] 실제로 적은 세부 목표만 집계한다. 각 행의 첫 칸은 큰 목표다.
import type { TPlan } from '@/types/mandalart/TMandalart';

export function progress({ goals, done }: Pick<TPlan, 'goals' | 'done'>, group?: number) {
  let total = 0;
  let completed = 0;
  goals.forEach((row, g) => {
    if (group !== undefined && group !== g) return;
    row.forEach((goal, idx) => {
      if (!idx || !goal.trim()) return;
      total++;
      if (done[g * 8 + idx - 1]) completed++;
    });
  });
  return { total, completed, percent: total ? Math.round((completed * 100) / total) : 0 };
}
