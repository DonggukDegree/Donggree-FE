/** [올해의 어워즈] 사진 위치는 고정하고 비어 있는 첫 칸부터 부문을 채운다. */
import type { TAwardSlot } from '@/types/awards/TAwards';

export function toggleAward(slots: TAwardSlot[], name: string) {
  const selected = slots.findIndex((slot) => slot.name === name);
  const index = selected >= 0 ? selected : slots.findIndex((slot) => !slot.name);
  if (index < 0 || !name) return slots;
  return slots.map((slot, i) => (i === index ? { ...slot, name: selected >= 0 ? '' : name } : slot));
}

export const clearAwards = (slots: TAwardSlot[]) => slots.map((slot) => ({ ...slot, name: '' }));
