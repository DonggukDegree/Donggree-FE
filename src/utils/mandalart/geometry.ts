// [만다라트] 그리는 칸과 누르는 칸이 같은 순서와 좌표를 공유한다.
import type { TCell } from '@/types/mandalart/TMandalart';

const indexes = [0, 1, 2, 3, 5, 6, 7, 8];
export type TView = 'big' | 'detail' | 'full';
export function geometry(which: TView, group = 0) {
  const full = which === 'full',
    width = full ? 932 : 916,
    top = full ? 205 : 212,
    left = (1000 - width) / 2;
  const gap = full ? 15 : 13,
    block = (width - gap * 2) / 3,
    hits: (TCell & { middle: boolean; midGrid: boolean; fixed: boolean })[] = [];
  function grid(g: number, ox: number, oy: number, W: number, midGrid = false) {
    const pad = full ? 3 : gap,
      u = (W - pad * 2) / 3;
    for (let slot = 0; slot < 9; slot++) {
      const x = ox + (slot % 3) * (u + pad),
        y = oy + Math.floor(slot / 3) * (u + pad);
      const middle = slot === 4,
        j = indexes.indexOf(slot),
        gg = midGrid ? j : g,
        idx = midGrid ? 0 : j + 1;
      hits.push({ x, y, u, g: gg, idx, middle, midGrid, fixed: midGrid && middle });
    }
  }
  if (full) {
    for (let z = 0; z < 9; z++)
      grid(indexes.indexOf(z), left + (z % 3) * (block + gap), top + Math.floor(z / 3) * (block + gap), block, z === 4);
  } else grid(group, left, top, width, which === 'big');
  return { hits, top, width, left, full };
}
