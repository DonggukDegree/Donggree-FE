// [만다라트] 기존 네 선택값의 순서는 로그인 초안과 저장 기록에 쓰인다.
export const fontSample = '동그리';
export const fonts = [
  { key: 'hand', family: 'PlanHand', scale: 1.15 },
  { key: 'sans', family: 'PlanSans', preview: 'PlanSansPreview', scale: 0.95 },
  { key: 'serif', family: 'PlanSerif', preview: 'PlanSerifPreview', scale: 1 },
  { key: 'round', family: 'PlanRound', preview: 'PlanRoundPreview', scale: 1.36, stroke: 0.022 },
  { key: 'pen', family: 'PlanPen', preview: 'PlanPenPreview', scale: 1.34, stroke: 0.026 },
];

// 원본은 공개 저장소에서 제외하고 파일이 없는 환경에서는 동일한 교보문고 공식 OTF를 쓴다.
const local = import.meta.glob<string>('../../assets/mandalart/KyoboHandwriting2025lyb.otf', {
  eager: true,
  query: '?url',
  import: 'default',
});
const handUrl =
  Object.values(local)[0] ??
  'https://contents.kyobobook.co.kr/display/next/ui-store/build-1798008580/_next/static/media/KyoboHandwriting2025lyb-s.p.2jqb7s_v3rg0o.otf';

export function previewReady(index: number) {
  const { preview, family } = fonts[index]!;
  return document.fonts.check('20px ' + (preview ?? family), fontSample);
}

export async function loadPreviews(onReady: (index: number) => void) {
  if (!Array.from(document.fonts).some((face) => face.family === 'PlanHand')) {
    document.fonts.add(new FontFace('PlanHand', 'url("' + handUrl + '")'));
  }
  // 공통 제목과 각 글꼴을 병렬로 받는다. 외부 손글씨가 늦어도 먼저 도착한 글꼴로 작성할 수 있다.
  const titles = Promise.all([
    document.fonts.load('20px MandalartTitle', 'Mandalart'),
    document.fonts.load('20px MandalartItalic', 'My 2027'),
  ]);
  const choices = fonts.map(async ({ preview, family }, index) => {
    await Promise.all([titles, document.fonts.load('20px ' + (preview ?? family), fontSample)]);
    if (!previewReady(index)) throw new Error('글꼴을 불러오지 못했어요.');
    onReady(index);
  });
  const [, results] = await Promise.all([titles, Promise.allSettled(choices)]);
  if (results.every((result) => result.status === 'rejected')) throw new Error('글꼴을 불러오지 못했어요.');
  return results.some((result) => result.status === 'rejected');
}
