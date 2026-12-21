/** [분석 회귀] 웹 성능 지표를 화면 키·반올림 값으로 바꾸는 경계 검증 */
import { describe, expect, it } from 'vitest';
import type { MetricWithAttribution } from 'web-vitals/attribution';

import { describeShiftTarget, toVitalEvent } from '@/utils/analytics/webVitals';

const metric = (name: MetricWithAttribution['name'], value: number, extra: Record<string, unknown> = {}) =>
  ({ name, value, navigationType: 'navigate', attribution: {}, ...extra }) as unknown as MetricWithAttribution;

describe('웹 성능 이벤트 변환', () => {
  it('LCP는 100ms 단위 값과 처음 연 화면 키, 10ms 단위 구간 분해를 보낸다', () => {
    const lcp = metric('LCP', 2468.4, {
      attribution: {
        timeToFirstByte: 312.6,
        resourceLoadDelay: 101,
        resourceLoadDuration: 1504,
        elementRenderDelay: 550.4,
      },
    });
    expect(toVitalEvent(lcp, '/map/places/12', '/clubs')).toEqual({
      name: 'web_vital_lcp',
      params: {
        vital_page: '/map/places/:placeId',
        metric_value: 2500,
        lcp_ttfb: 310,
        lcp_load_delay: 100,
        lcp_load_time: 1500,
        lcp_render_delay: 550,
      },
    });
  });

  it('CLS는 1000배 정수(0.01 단위), INP는 10ms 단위로 보낸다', () => {
    expect(toVitalEvent(metric('CLS', 0.5874), '/clubs', '/clubs')?.params).toEqual({
      vital_page: '/clubs',
      metric_value: 590,
    });
    expect(toVitalEvent(metric('INP', 184), '/', '/')).toEqual({
      name: 'web_vital_inp',
      params: { vital_page: '/', metric_value: 180 },
    });
  });

  it('CLS는 가장 크게 밀린 순간의 화면·요소와 밀린 횟수를 함께 보낸다', () => {
    const cls = metric('CLS', 0.653, {
      attribution: { largestShiftTarget: '/graduation|div.mx-auto>footer.w-full' },
      entries: [{}, {}],
    });
    expect(toVitalEvent(cls, '/login/callback', '/my-page')?.params).toEqual({
      vital_page: '/login/callback',
      metric_value: 650,
      shift_page: '/graduation',
      shift_target: 'div.mx-auto>footer.w-full',
      shift_count: 2,
    });
  });

  it('밀린 요소는 id·문구·특수 스타일 없이 태그와 첫 스타일 이름 3단계로 나타낸다', () => {
    const element = (tagName: string, classList: string[], parentElement: unknown = null) => ({
      nodeType: 1,
      tagName,
      classList,
      parentElement,
      id: 'member-20201111',
    });
    const page = element('MAIN', ['home-page'], element('BODY', []));
    const target = element('P', ['[&>a]:x', 'text-body-s'], element('DIV', [], page));
    expect(describeShiftTarget(target as unknown as Node)).toBe('main.home-page>div>p.text-body-s');
    expect(describeShiftTarget({ nodeType: 3, parentElement: target } as unknown as Node)).toBe(
      'main.home-page>div>p.text-body-s',
    );
    expect(describeShiftTarget(null)).toBe('');
  });

  it('값은 0~60000으로 자른다', () => {
    expect(toVitalEvent(metric('LCP', 98_000), '/', '/')?.params.metric_value).toBe(60_000);
    expect(toVitalEvent(metric('TTFB', -3), '/', '/')?.params.metric_value).toBe(0);
  });

  it('뒤로가기 캐시 복원은 지금 화면 기준으로 센다', () => {
    const restored = metric('FCP', 420, { navigationType: 'back-forward-cache' });
    expect(toVitalEvent(restored, '/', '/clubs/3')?.params.vital_page).toBe('/clubs/:clubId');
  });

  it('등록되지 않은 화면·관리자 화면·숫자가 아닌 값은 보내지 않는다', () => {
    expect(toVitalEvent(metric('LCP', 1000), '/unknown', '/unknown')).toBeNull();
    expect(toVitalEvent(metric('LCP', 1000), '/admin/clubs', '/admin/clubs')).toBeNull();
    expect(toVitalEvent(metric('CLS', Number.NaN), '/', '/')).toBeNull();
  });
});
