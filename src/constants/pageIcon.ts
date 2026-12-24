/** [공용] 제목 그림은 바텀바 출시 때, 프로필과 로딩은 PWA 출시 때 공개한다. */
import { FEATURES } from '@/constants/features';

export const PAGE_ICON_URL = (import.meta.env.VITE_PAGE_ICON_URL ?? '').trim().replace(/\/+$/, '');
export const HAS_PWA_CHARACTER = FEATURES.PWA && PAGE_ICON_URL !== '';
