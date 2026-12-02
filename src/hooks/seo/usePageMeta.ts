/**
 * [공통 > SEO] 화면별 검색 정보
 * TrackedPage에서 화면 조회 기록 다음에 실행해, 공개 화면은 제목·설명·대표 주소·구조화 데이터를 넣고
 * 그 밖의 화면은 검색 제외로 둔다. CSR이라 자바스크립트를 실행하는 검색엔진(구글 등)이 읽는다.
 */
import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { applyPageMeta } from '@/utils/seo/pageMeta';

export default function usePageMeta() {
  const { pathname, key } = useLocation();
  // 화면 조회 기록이 같은 이동(뒤로가기 포함)마다 제목을 다시 쓰므로 key에도 맞춰 다시 적용한다.
  useLayoutEffect(() => applyPageMeta(pathname), [pathname, key]);
}
