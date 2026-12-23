/**
 * [공용] 화면 제목 왼쪽에 놓는 작은 그림 (새 디자인)
 * 그림은 공개 저장소에 두지 않고 VITE_PAGE_ICON_URL 주소에서 받는다. 주소가 없으면 제목만 보인다.
 */
import { HAS_PAGE_ICON, PAGE_ICON_URL } from '@/constants/pageIcon';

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

export default function PageIcon({ name, className = 'page-icon' }: { name: TPageIcon; className?: string }) {
  if (!HAS_PAGE_ICON) return null;
  return <img src={`${PAGE_ICON_URL}/${name}.webp`} alt="" draggable={false} className={className} />;
}
