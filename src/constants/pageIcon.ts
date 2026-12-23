/** [공용] 화면 제목 그림이 있는 주소. 새 디자인이고 주소가 있을 때만 그림을 보인다. */
import { FEATURES } from '@/constants/features';

export const PAGE_ICON_URL = import.meta.env.VITE_PAGE_ICON_URL ?? '';
export const HAS_PAGE_ICON = FEATURES.REDESIGN && PAGE_ICON_URL !== '';
