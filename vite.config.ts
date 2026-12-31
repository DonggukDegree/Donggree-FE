import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import svgr from 'vite-plugin-svgr';

import { routePreloads } from './scripts/routePreloads.ts';
import { seasonalFeatures } from './src/constants/seasonalFeatures.ts';
import { buildSitemap } from './src/constants/seo.ts';
import { writeLegalHtml } from './vite/legalHtml.ts';

// 공개 라우트와 같은 플래그로 개발 서버와 배포물의 사이트맵을 만든다.
const sitemap = (): Plugin => {
  let xml: string;
  return {
    name: 'donggree-sitemap',
    configResolved({ env }) {
      xml = buildSitemap(seasonalFeatures(env.VITE_FEATURE_AWARDS, env.VITE_FEATURE_MANDALART));
    },
    configureServer(server) {
      server.middlewares.use('/sitemap.xml', (_req, res) => {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.end(xml);
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: xml });
    },
  };
};

// 실제로 빌드한 작업 트리의 커밋. 배포 서버는 컨테이너 안에 git이 없으므로 워크플로가 VITE_BUILD_SHA로 넘긴다.
// 로컬 빌드는 git에서 직접 읽고, 둘 다 없으면 unknown으로 남긴다. 커밋 형식이 아닌 값은 쓰지 않는다.
const COMMIT_SHA = /^[0-9a-f]{40}$/;
const resolveBuildSha = () => {
  const fromEnv = process.env.VITE_BUILD_SHA?.trim();
  if (fromEnv && COMMIT_SHA.test(fromEnv)) return fromEnv;
  try {
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    return COMMIT_SHA.test(head) ? head : 'unknown';
  } catch {
    return 'unknown';
  }
};

// 배포물에서 빌드 커밋을 확인하는 공개 메타데이터. 커밋·빌드 시각만 담고 환경변수·서버 정보는 넣지 않는다.
// - /build-info.json: 배포 확인 스크립트·사람이 직접 조회
// - <meta name="donggree-build">: 실행 중인 화면에서 document로 조회
const buildInfo = (): Plugin => {
  const info = { sha: resolveBuildSha(), builtAt: new Date().toISOString() };
  return {
    name: 'donggree-build-info',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'donggree-build', content: info.sha }, injectTo: 'head' }],
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'build-info.json', source: `${JSON.stringify(info, null, 2)}\n` });
    },
  };
};

// 홈 첫 화면 조각을 첫 HTML에 넣는다. 실제 화면과 같은지는 homeShell.test.tsx가 확인한다.
const homeShell = (): Plugin => ({
  name: 'donggree-home-shell',
  writeBundle({ dir }) {
    if (dir) writeLegalHtml(dir);
  },
  transformIndexHtml: {
    // 헤더의 페이지 아이콘도 Vite가 실제 배포 파일 경로로 바꾸도록 먼저 삽입한다.
    order: 'pre',
    handler(html) {
      const shell = readFileSync(new URL('./src/components/home/homeShell.html', import.meta.url), 'utf8').trim();
      return html.replace('<!--home-shell-->', () => shell);
    },
  },
});

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    svgr({ include: '**/*.svg?react' }),
    buildInfo(),
    homeShell(),
    sitemap(),
    routePreloads(),
  ],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
