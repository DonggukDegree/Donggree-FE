import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { LEGAL_PAGES } from '../src/constants/legal.ts';
import { SITE_URL } from '../src/constants/seo.ts';
import LegalDocument from '../src/pages/legal/legalDocument.tsx';

// 운영 정적 서버가 별도 라우팅 설정 없이 HTML로 제공할 수 있는 두 파일을 만든다.
// 최종 index.html에서 앱 진입점, 스타일, 빌드 버전은 유지하고 홈 전용 콘텐츠만 교체한다.
export function writeLegalHtml(directory: string) {
  const index = readFileSync(join(directory, 'index.html'), 'utf8');
  for (const kind of ['privacy', 'terms'] as const) {
    const { title, description } = LEGAL_PAGES[kind];
    const source = readFileSync(new URL('../src/pages/legal/' + kind + '.md', import.meta.url), 'utf8');
    const body = renderToStaticMarkup(createElement(LegalDocument, { kind, source }));
    const canonical = SITE_URL + '/' + kind + '.html';
    const html = index
      .replace(/<title>.*?<\/title>/, '<title>' + title + ' | 동그리</title>')
      .replace(
        /<meta property="og:title" content="[^"]*"\s*\/>/,
        '<meta property="og:title" content="' + title + ' | 동그리" />',
      )
      .replace(/((?:name="description"|property="og:description")\s+content=")[^"]*"/g, '$1' + description + '"')
      .replace(
        '</head>',
        '<link rel="canonical" data-seo-managed href="' +
          canonical +
          '" /><meta property="og:url" content="' +
          canonical +
          '" /></head>',
      )
      .replace(/<template id="home-shell">[\s\S]*?<\/template>/, '')
      .replace(/<div id="root">[\s\S]*?<\/div>/, () => '<div id="root">' + body + '</div>');
    if (!html.includes(body) || !html.includes(description) || !html.includes(canonical)) {
      throw new Error('약관 초기 HTML 생성 실패: ' + kind);
    }
    writeFileSync(join(directory, kind + '.html'), html);
  }
}
