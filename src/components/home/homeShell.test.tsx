/**
 * [홈 > 첫 HTML] 자바스크립트를 받기 전에 보여줄 홈 첫 화면(homeShell.html)이 실제 화면과 같은지 확인
 * 헤더·홈 첫 화면을 고쳐 실패하면 `pnpm vitest run src/components/home/homeShell.test.tsx -u`로 다시 만든다.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { expect, it } from 'vitest';

import Layout from '@/layouts';
import Home from '@/pages/home';

const HERO_END = '</section>';

it('첫 HTML의 홈 화면이 실제 헤더·첫 화면과 같음', async () => {
  const router = createMemoryRouter([
    { path: '/', element: <Layout />, children: [{ index: true, element: <Home /> }] },
  ]);
  const page = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  // 첫 section(소개)까지만 쓰고, 열려 있는 main·셸·레이아웃을 닫는다.
  const shell = `${page.slice(0, page.indexOf(HERO_END) + HERO_END.length)}</main></div></div>`;
  expect(shell).toContain('id="home-title"');
  await expect(`${shell}\n`).toMatchFileSnapshot('./homeShell.html');
});
