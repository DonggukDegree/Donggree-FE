/** [공용] 출시 때 포함한 페이지 그림을 기본으로 쓰고, 별도 주소가 있으면 그쪽에서 받는다. */
import { type ReactNode, useState } from 'react';

import { FEATURES } from '@/constants/features';
import { PAGE_ICON_URL } from '@/constants/pageIcon';

const icons = import.meta.glob<string>('/src/assets/page-icons/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

export type TPageIcon =
  | 'academic-records'
  | 'clubs'
  | 'dongglemap-directions'
  | 'dongglemap-place'
  | 'faq'
  | 'graduation'
  | 'master'
  | 'mini-games'
  | 'my-page'
  | 'not-found'
  | 'notifications'
  | 'pdf-upload'
  | 'points'
  | 'profile'
  | 'report-reading'
  | 'roadmap'
  | 'school-email'
  | 'school-email-verified'
  | 'server-error'
  | 'student-only';

interface IPageIconProps {
  name: TPageIcon;
  className?: string;
  fallback?: ReactNode;
}

export default function PageIcon({ name, className = 'page-icon', fallback = null }: IPageIconProps) {
  const [failed, setFailed] = useState<string>();
  const src = PAGE_ICON_URL ? `${PAGE_ICON_URL}/${name}.webp` : icons[`/src/assets/page-icons/${name}.webp`];
  if (!FEATURES.BOTTOM_BAR || !src || failed === src) return fallback;
  return <img src={src} alt="" draggable={false} className={className} onError={() => setFailed(src)} />;
}
