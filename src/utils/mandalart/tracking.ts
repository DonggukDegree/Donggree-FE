// [만다라트 > 분석] 한 방문의 첫 출력 조합과 테마별 요청을 분리해 반복 공유로 인한 중복을 막는다.
import { themeKeys } from '@/constants/mandalart';
import type { TPlan } from '@/types/mandalart/TMandalart';
import { trackEvent, trackOncePerVisit } from '@/utils/analytics/analytics';

import { fonts } from './fonts';

export function styleParams({ t, f }: Pick<TPlan, 't' | 'f'>) {
  return { theme: themeKeys[t], font: fonts[f]?.key };
}
export function recordStyle(plan: TPlan, action: 'view' | 'download' | 'share' | 'save') {
  const style = styleParams(plan);
  if (action !== 'view') trackOncePerVisit('mandalart_style_used', style);
  if (action === 'save') return;
  trackOncePerVisit('mandalart_theme_view', style, style.theme);
  if (action === 'download') trackOncePerVisit('mandalart_theme_download', style, style.theme);
  if (action === 'share') trackOncePerVisit('mandalart_theme_share', style, style.theme);
}
export function reportPlanError(
  code: 'MANDALART_FONT' | 'MANDALART_PAPER' | 'MANDALART_EXPORT' | 'MANDALART_SHARE' | 'MANDALART_PREVIEW',
) {
  const params = { error_source: 'mandalart', code, status: 0 };
  if (code === 'MANDALART_FONT' || code === 'MANDALART_PAPER') trackOncePerVisit('error_shown', params, code);
  else trackEvent('error_shown', params);
}
