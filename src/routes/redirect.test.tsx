/** [라우팅] 자동 이동: 이동 중 본문이 비면 푸터가 맨 위로 올라왔다가 밀려나므로 로딩을 함께 그린다 */
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';

import Redirect from '@/routes/redirect';

it('이동하는 동안 화면 전체 로딩을 보여줌', () => {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <Redirect to="/upload" />
    </MemoryRouter>,
  );
  expect(html).toContain('data-page-loading="true"');
});
