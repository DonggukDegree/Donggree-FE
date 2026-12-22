/**
 * [앱 진입점]
 * 전역 Provider를 한자리에 모은다. 에러 경계 → React Query Provider → 앱 → 토스트 순.
 * 개발 환경에서만 React Query Devtools를 함께 렌더한다.
 */
import './index.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import AppToaster from '@/components/common/feedback/appToaster';
import ErrorBoundary from '@/components/common/feedback/errorBoundary';
import { QUERY_CLIENT_DEFAULT_OPTIONS } from '@/constants/queryOptions';
import { observeAnalyticsIdentity } from '@/hooks/useAnalyticsIdentity';
import { initInstall } from '@/stores/installStore';
import { initGA } from '@/utils/analytics/analytics';
import { initWebVitals } from '@/utils/analytics/webVitals';
import { applyTheme, readThemeMode, resolveTheme } from '@/utils/theme';

import App from './App.tsx';

const queryClient = new QueryClient({ defaultOptions: QUERY_CLIENT_DEFAULT_OPTIONS });

// 수집 차단과 방문 문맥을 렌더 전에 준비하고, 권한 확인 후 태그를 로드한다.
initGA();
observeAnalyticsIdentity(queryClient);
// 실사용자 웹 성능은 처음 연 화면 기준으로 잰다. 라우터가 주소를 바꾸기 전에 기록해 둔다.
void initWebVitals(window.location.pathname);

initInstall();

// 다크 모드에서 첫 화면이 하얗게 번쩍이지 않도록 렌더 전에 한 번 적용한다.
applyTheme(
  resolveTheme(readThemeMode(), window.matchMedia('(prefers-color-scheme: dark)').matches, window.location.pathname),
  window.location.pathname,
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <App />
        <AppToaster />
        {/* 개발 환경에서만 React Query Devtools를 렌더한다. (프로덕션 번들/노출 방지) */}
        {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />}
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
);
