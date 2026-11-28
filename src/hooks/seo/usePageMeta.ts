/**
 * [공통 > SEO] 화면별 검색 정보
 * 화면에 있는 동안 head의 설명·키워드·대표 주소(canonical)·구조화 데이터(JSON-LD)를 넣고, 떠나면 원래대로 되돌린다.
 * CSR이라 자바스크립트를 실행하는 검색엔진(구글 등)이 읽는다. 브라우저 제목은 PAGE_NAMES가 정한다.
 */
import { useEffect } from 'react';

export type TPageMeta = {
  description: string;
  keywords: string[];
  path: string; // 대표 주소 경로(예: /slitherlink)
  jsonLd?: Record<string, unknown>;
};

const upsertMeta = (name: string, content: string) => {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  const previous = element?.content ?? null;
  if (!element) {
    element = document.createElement('meta');
    element.name = name;
    document.head.appendChild(element);
  }
  element.content = content;
  return () => {
    if (previous === null) element.remove();
    else element.content = previous;
  };
};

export default function usePageMeta({ description, keywords, path, jsonLd }: TPageMeta) {
  const keywordText = keywords.join(', ');
  const jsonText = jsonLd ? JSON.stringify(jsonLd) : null;
  useEffect(() => {
    const restores = [upsertMeta('description', description), upsertMeta('keywords', keywordText)];
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = new URL(path, window.location.origin).href;
    document.head.appendChild(canonical);
    let script: HTMLScriptElement | null = null;
    if (jsonText) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = jsonText;
      document.head.appendChild(script);
    }
    return () => {
      restores.forEach((restore) => restore());
      canonical.remove();
      script?.remove();
    };
  }, [description, keywordText, path, jsonText]);
}
