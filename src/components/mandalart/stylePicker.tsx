/** [만다라트 > 스타일] 처음에는 전체 선택, 이후에는 작은 칩으로 바꾼다. */
import { akoTheme } from '@/constants/mandalart';
import type { TPlan } from '@/types/mandalart/TMandalart';
import { trackEvent } from '@/utils/analytics/analytics';
import { themes } from '@/utils/mandalart/draw';
import { swatches } from '@/utils/mandalart/examples';
import { fonts, fontSample, previewReady } from '@/utils/mandalart/fonts';
import { styleParams } from '@/utils/mandalart/tracking';

const icons = themes.map((_, i) => new URL(`../../assets/mandalart/theme${i}.webp`, import.meta.url).href);

export default function StylePicker({
  plan,
  compact,
  preparing = false,
  change,
  busy,
}: {
  plan: TPlan;
  compact: boolean;
  preparing?: boolean;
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
        <span style={{ background: swatches[t] }}>
          {t === akoTheme && <img alt="" src={icons[t]} className="size-full rounded-full" />}
        </span>
      ) : (
        <>
          <img alt="" width="150" height="150" src={icons[t]} />
          {name}
        </>
      )}
    </button>
  ));
  const faces = fonts.map(({ key, family, preview, scale, stroke }, f) => (
    <button
      disabled={busy || preparing || !previewReady(f)}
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
        <div id="fonts" aria-busy={preparing}>
          {faces}
        </div>
      </div>
    </>
  );
}
