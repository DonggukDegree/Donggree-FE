/** [라우팅 > 분석·SEO] 실제 화면이 마운트된 뒤에만 조회를 기록하고 검색 정보를 맞추는 경계 */
import type { ReactNode } from 'react';

import usePageMeta from '@/hooks/seo/usePageMeta';
import usePageTracking from '@/hooks/usePageTracking';

export default function TrackedPage({ children }: { children: ReactNode }) {
  usePageTracking();
  // 조회 기록이 정한 기본 제목을 검색용 제목이 덮도록 반드시 뒤에 둔다.
  usePageMeta();
  return children;
}
