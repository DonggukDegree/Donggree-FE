/** [올해의 어워즈] 원본은 재편집에만 쓰고 합성할 때는 잘라 둔 작은 화면만 사용 */
import type { Area } from 'react-easy-crop';

export type TAwardPhoto = { file: File; area: Area; image: HTMLCanvasElement };
export type TAwardSlot = { name: string; photo?: TAwardPhoto };
