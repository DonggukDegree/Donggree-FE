/** [만다라트 > 스타일] 처음에는 전체 선택, 이후에는 작은 칩으로 바꾼다. */
import { useLayoutEffect, useRef } from 'react';

import type { TPlan } from '@/types/mandalart/TMandalart';
import { trackEvent } from '@/utils/analytics/analytics';
import { emblem, themes } from '@/utils/mandalart/draw';
import { swatches } from '@/utils/mandalart/examples';
import { fonts, fontSample, previewReady } from '@/utils/mandalart/fonts';
import { styleParams } from '@/utils/mandalart/tracking';

function Sticker({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.fillStyle = themes[index]!.tint;
    c.fillRect(0, 0, 150, 150);
    emblem(c, index, 75, 75, 104);
  }, [index]);
  return <canvas ref={ref} width={150} height={150} />;
}
export default function StylePicker({
  plan,
  compact,
  change,
  busy,
}: {
  plan: TPlan;
  compact: boolean;
  change: (p: TPlan) => void;
  busy: boolean;
}) {
  const colors = themes.map(({ name }, t) => (
    <button
      disabled={busy}
      key={name}
      className={compact ? undefined : 'theme'}
      aria-label={name}
      title={name}
      aria-pressed={plan.t === t}
      onClick={() => {
        const chosen = { ...plan, t };
        trackEvent('mandalart_theme_click', styleParams(chosen));
        change(chosen);
      }}
    >
      {compact ? (
        <span style={{ background: swatches[t] }} />
      ) : (
        <>
          <Sticker index={t} />
          {name}
        </>
      )}
    </button>
  ));
  const faces = fonts.map(({ key, family, preview, scale, stroke }, f) => (
    <button
      disabled={busy || !previewReady(f)}
      key={key}
      aria-pressed={plan.f === f}
      aria-label={`글꼴 ${f + 1}`}
      onClick={() => {
        const chosen = { ...plan, f };
        trackEvent('mandalart_font_click', styleParams(chosen));
        change(chosen);
      }}
      className={compact ? undefined : 'font'}
      style={{
        fontFamily: preview ?? family,
        WebkitTextStrokeWidth: stroke ? stroke + 'em' : undefined,
        fontSize: compact ? 14 * scale : `calc(min(17px, 4.4cqw) * ${scale})`,
      }}
    >
      {compact ? <span>{fontSample[0]}</span> : fontSample}
    </button>
  ));
  if (compact)
    return (
      <div id="rail" role="group" aria-label="테마와 글꼴">
        {colors}
        <i />
        {faces}
      </div>
    );
  return (
    <>
      <div id="options">
        <h2>테마</h2>
        <div id="themes">{colors}</div>
      </div>
      <div id="more">
        <h2>글꼴</h2>
        <div id="fonts">{faces}</div>
      </div>
    </>
  );
}
