// [빌드] 첫 주소의 공개 화면만 공통 앱과 병렬로 받는다. 동적 import 실행은 기존 라우터와 게이트에 맡긴다.
import { normalizePath, type Plugin } from 'vite';

import { seasonalFeatures } from '../src/constants/seasonalFeatures.ts';
import { getPublicPages } from '../src/constants/seo.ts';

// 주소와 페이지 디렉터리가 다른 경우만 별도 지정한다.
const pageNames: Record<string, string> = { '/slitherlink': 'fence' };

export function routePreloads(): Plugin {
  let routes: string[];
  return {
    name: 'donggree-route-preloads',
    apply: 'build',
    configResolved({ env }) {
      const flags = seasonalFeatures(env.VITE_FEATURE_AWARDS, env.VITE_FEATURE_MANDALART);
      routes = Object.keys(getPublicPages(flags)).filter((path) => path !== '/');
    },
    transformIndexHtml(html, { bundle }) {
      if (!bundle) return html;
      const entries = Object.values(bundle);
      const files: Record<string, string[]> = {};
      for (const route of routes) {
        const page = '/src/pages/' + (pageNames[route] ?? route.slice(1));
        const chunk = entries.find((item) => {
          if (item.type !== 'chunk' || !item.facadeModuleId) return false;
          const id = normalizePath(item.facadeModuleId);
          return id.endsWith(page + '.tsx') || id.endsWith(page + '/index.tsx');
        });
        if (!chunk || chunk.type !== 'chunk' || chunk.isEntry) continue;
        const paths = new Set<string>();
        // 공통 진입점으로 돌아가는 순환 참조와 다음 화면의 동적 import는 제외한다.
        function collect(file: string) {
          const item = bundle?.[file];
          if (item?.type !== 'chunk' || item.isEntry || paths.has(file)) return;
          paths.add(file);
          item.viteMetadata?.importedCss.forEach((css) => paths.add(css));
          item.imports.forEach(collect);
        }
        collect(chunk.fileName);
        files[route] = [...paths];
      }
      const data = JSON.stringify(files).replaceAll('<', '\\u003c');
      return html.replace('{ /* route-preloads */ }', () => data);
    },
  };
}
