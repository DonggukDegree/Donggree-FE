// [CI] 실제 빌드에서 첫 진입과 첫 동작을 확인한다. 외부 서비스와 로그인 상태는 측정에서 제외한다.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

// 5 Mbps, 왕복 지연 80ms, CPU 4배 감속. 시간은 러너 편차를 고려해 3회 중앙값으로 판정한다.
// 첫 화면과 조작 후의 전송량을 분리한다. 외부 글꼴이 차단된 만다라트는 대체 글꼴 원본까지 내려받는다.
const pages = {
  '/': { ms: 2500, initial: 400, total: 450 },
  '/games': { ms: 2300, initial: 350, total: 400 },
  '/awards': { ms: 3000, initial: 650, total: 650 },
  '/mandalart': { ms: 3200, initial: 700, total: 2400 },
};
const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);

// API 응답과 실제 게임 준비는 출시 QA에서 별도 측정한다. 새 공개 주소를 조용히 건너뛰지 않는다.
const manual = ['/map', '/clubs', '/faq', '/mystery', '/slitherlink'];
if (!routes.includes('/')) throw new Error('사이트맵에 홈 주소가 없습니다.');
for (const path of routes) {
  if (!pages[path] && !manual.includes(path)) throw new Error(path + ' 모바일 검사 항목을 등록하세요.');
}

// 앱 코드를 차단하고 첫 HTML만 실행한다. 로그인, 쓰기 화면, 꺼진 기능에 공개 페이지 코드가 섞이면 안 된다.
async function checkHints(browser, origin) {
  const page = await browser.newPage();
  const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
  const html = readFileSync('dist/index.html', 'utf8');
  await page.route('**/*', (route) =>
    route.request().isNavigationRequest() ? route.fulfill({ contentType: 'text/html', body: html }) : route.abort(),
  );
  const hints = async (path) => {
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    return page
      .locator('link[data-page-code]')
      .evaluateAll((links) => links.map((link) => new URL(link.href).pathname.slice(1)));
  };
  for (const path of routes.filter((path) => path !== '/')) {
    const list = await hints(path + '?utm_source=test');
    const name = path === '/slitherlink' ? 'fence' : path.slice(1);
    const entry = manifest['src/pages/' + name + '.tsx'] ?? manifest['src/pages/' + name + '/index.tsx'];
    const expected = new Set();
    function visit(chunk) {
      if (!chunk || chunk.isEntry || expected.has(chunk.file)) return;
      expected.add(chunk.file);
      chunk.css?.forEach((file) => expected.add(file));
      chunk.imports?.forEach((key) => visit(manifest[key]));
    }
    visit(entry);
    if (!list.length || list.length !== expected.size || !list.every((file) => expected.delete(file)))
      throw new Error(path + ' 선로딩 파일이 빌드와 다릅니다.');
    const detail = path === '/map' ? '/map/places/1' : path === '/clubs' ? '/clubs/1' : null;
    if (detail && (await hints(detail)).join() !== list.join()) throw new Error(detail + ' 상세 화면 선로딩 누락');
    const size = list.reduce((sum, file) => sum + gzipSync(readFileSync('dist/' + file)).length, 0);
    if (size > 70 * 1024) throw new Error(path + ' 선로딩 코드 gzip 70 KiB 초과');
  }
  for (const path of ['/', '/login', '/admin', '/my-page/mandalart', '/clubs/register', '/awards', '/mandalart']) {
    if ((path === '/' || !routes.includes(path)) && (await hints(path)).length)
      throw new Error(path + ' 불필요한 선로딩');
  }
  await page.close();
}

// 카드를 고정하고 첫 배경 요청만 실패시킨다. 소개 화면이 유지되고 시작할 때 실패한 파일만 다시 받아야 한다.
async function checkMandalartPrefetch(browser, origin) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    page.setDefaultTimeout(8000);
    const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
    const asset = (name) => origin + '/' + manifest['src/assets/mandalart/' + name].file;
    const paper = asset('paper2.webp');
    const pair = asset('pair2.webp');
    const font = asset('PlanSansPreview.woff2');
    const requests = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.route('https://**', (route) => route.abort());
    await page.route(paper, (route) => route.abort(), { times: 1 });
    await page.goto(origin + '/mandalart', { waitUntil: 'networkidle' });
    if (![paper, pair, font].every((url) => requests.includes(url)))
      throw new Error('만다라트 시작 전 편집 배경 또는 글꼴 요청 누락');
    await page.getByRole('button', { name: '시작하기' }).click();
    await page.locator('#art').waitFor();
    const count = (url) => requests.filter((request) => request === url).length;
    if (count(paper) !== 2 || count(pair) !== 1 || count(font) !== 1)
      throw new Error('만다라트 배경 재시도 누락 또는 프리페칭 파일 중복 요청');
  } finally {
    await page.close();
  }
}

function transferred() {
  const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
  return Math.ceil(
    entries
      .filter((entry) => new URL(entry.name).origin === location.origin)
      .reduce((sum, entry) => sum + entry.transferSize, 0) / 1024,
  );
}

async function measure(browser, origin, path) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    serviceWorkers: 'block',
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.name));
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setBlockedURLs', { urls: ['https://*'] });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 80,
      downloadThroughput: 625000,
      uploadThroughput: 125000,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    await page.goto(origin + path, { waitUntil: 'commit' });
    // 첫 HTML의 설명이나 홈 복사본만 표시된 시점은 실제 조작 가능 시점으로 세지 않는다.
    if (path === '/') {
      await page.waitForFunction(() => !window.__homeShell && document.querySelector('.home-start-button'));
    } else if (path === '/games') {
      await page.locator('.game-list a[href="/mystery"]').waitFor();
      await page.locator('.game-list a[href="/slitherlink"]').waitFor();
    } else if (path === '/awards') {
      await page.waitForFunction(() => {
        const canvas = document.querySelector('#awards-poster canvas');
        return (
          canvas?.getContext('2d').getImageData(170, 1833, 1, 1).data[3] > 0 &&
          document.querySelectorAll('.award-photo:enabled').length === 6
        );
      });
    } else if (path === '/mandalart') {
      await page.waitForFunction(() => {
        const cards = [...document.querySelectorAll('#deck img')];
        return cards.length === 6 && cards.every((image) => image.complete && image.naturalWidth > 0);
      });
    } else throw new Error(path + '에서 확인할 첫 동작을 지정하세요.');
    const initial = await page.evaluate(transferred);
    if (path === '/') {
      await page
        .getByRole('dialog', { name: '✨ 동그리 공식 인스타그램 개설! ✨' })
        .getByRole('button', { name: '닫기', exact: true })
        .click();
      await page.getByRole('button', { name: '메뉴 열기' }).click();
      await page.locator('header nav:visible a[href="/games"]').first().waitFor();
    } else if (path === '/mandalart') {
      await page.getByRole('button', { name: '시작하기' }).click();
      await page.locator('.mandalart[data-step="3"]').waitFor();
    }
    const ms = Math.round(await page.evaluate(() => performance.now()));
    if (path === '/mandalart') await page.locator('#art').waitFor();
    await page.waitForLoadState('networkidle');
    const total = await page.evaluate(transferred);
    if (errors.length) throw new Error(path + ' 실행 오류 ' + errors.join(', '));
    return { ms, initial, total };
  } finally {
    await context.close();
  }
}

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0, open: false } });
try {
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await checkHints(browser, origin);
    if (routes.includes('/mandalart')) await checkMandalartPrefetch(browser, origin);
    for (const [path, budget] of Object.entries(pages)) {
      if (!routes.includes(path)) continue;
      const samples = [];
      for (let i = 0; i < 3; i++) samples.push(await measure(browser, origin, path));
      const ms = samples.map((sample) => sample.ms).sort((a, b) => a - b)[1];
      const initial = Math.max(...samples.map((sample) => sample.initial));
      const total = Math.max(...samples.map((sample) => sample.total));
      console.log(path, { ms, initial, total }, '기준', budget, '측정값', samples);
      if (ms > budget.ms || initial > budget.initial || total > budget.total)
        throw new Error(path + ' 모바일 성능 기준 초과');
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
