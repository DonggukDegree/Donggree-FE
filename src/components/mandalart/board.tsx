/** [만다라트 > 작성과 달성] 보이는 좌표에 입력 또는 체크 버튼을 놓는다. */
import { useLayoutEffect, useRef } from 'react';
import { toast } from 'sonner';

import type { TCell, TPlan, TStep } from '@/types/mandalart/TMandalart';
import { draw, fitLine, goalSize, goalWidth } from '@/utils/mandalart/draw';
import { fonts } from '@/utils/mandalart/fonts';
import { geometry } from '@/utils/mandalart/geometry';
import { changeGoal } from '@/utils/mandalart/plan';
import { reportPlanError } from '@/utils/mandalart/tracking';

interface IProps {
  plan: TPlan;
  step: TStep;
  group: number;
  zoomed: boolean;
  busy: boolean;
  selected: number;
  select: (n: number) => void;
  change: (plan: TPlan) => void;
  activate: (cell: TCell) => void;
}
export default function Board({ plan, step, group, zoomed, busy, selected, select, change, activate }: IProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const view = step === 1 ? 'big' : step === 2 || zoomed ? 'detail' : 'full';
  useLayoutEffect(() => {
    let active = true;
    const paint = () => {
      if (!active) return;
      const canvas = ref.current!;
      draw(canvas, plan, view, group, step === 5);
      if (step === 5 || view === 'full') return;
      const ctx = canvas.getContext('2d')!;
      const { family, scale } = fonts[plan.f]!;
      // cqw는 카드 너비의 1%다. 글꼴을 바꾸거나 입력할 때만 측정하고 화면 회전은 CSS에 맡긴다.
      overlay.current!.querySelectorAll('input').forEach((input) => {
        const size = fitLine(ctx, input.value, family, goalSize[view] * scale, Number(input.dataset.width) * goalWidth);
        input.style.fontSize = size / 10 + 'cqw';
      });
    };
    paint();
    const font = '20px ' + fonts[plan.f]!.family;
    if (!document.fonts.check(font)) {
      void document.fonts.load(font).then(paint, () => {
        if (active) {
          reportPlanError('MANDALART_FONT');
          toast.error('글꼴을 불러오지 못했어요. 다시 선택해 주세요.');
        }
      });
    }
    return () => {
      active = false;
    };
  }, [plan, view, group, step]);
  const cells = geometry(view, group).hits.filter(
    (h) => !h.fixed && (step === 5 ? !zoomed || !h.middle : view !== 'full' && !h.middle),
  );
  return (
    <>
      <canvas id="art" ref={ref} width={1440} height={1800} aria-label="2027 만다라트" />
      <div id="cells" ref={overlay}>
        {cells.map((cell, j) => {
          const { x, y, u, g, idx } = cell;
          const value = plan.goals[g]![idx]!;
          const style = { left: x / 10 + '%', top: y / 12.5 + '%', width: u / 10 + '%', height: u / 12.5 + '%' };
          if (step === 5)
            return (
              <button
                key={x + '-' + y}
                style={style}
                className="cell"
                disabled={busy || (idx > 0 && !value)}
                aria-pressed={!idx ? undefined : plan.done[g * 8 + idx - 1]}
                aria-label={(idx ? '달성 ' : '확대 ') + (value || '빈칸')}
                onClick={() => activate(cell)}
              />
            );
          return (
            <div key={g + '-' + idx} style={style} className={selected === j ? 'cell chosen' : 'cell'}>
              <input
                disabled={busy}
                data-width={u}
                maxLength={idx ? 16 : 10}
                autoComplete="off"
                enterKeyHint="next"
                spellCheck={false}
                aria-label={(idx ? '세부 목표 ' : '큰 목표 ') + (j + 1)}
                value={value}
                style={{
                  fontFamily: fonts[plan.f]!.family,
                  WebkitTextStrokeWidth: (fonts[plan.f]!.stroke ?? 0) + 'em',
                }}
                onFocus={(event) => {
                  select(j);
                  event.target.select();
                }}
                onChange={(event) => change(changeGoal(plan, g, idx, event.target.value, true))}
                onBlur={(event) => change(changeGoal(plan, g, idx, event.target.value))}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing || event.key !== 'Enter') return;
                  event.preventDefault();
                  const next = event.currentTarget.parentElement?.nextElementSibling?.querySelector('input');
                  if (next) next.focus();
                  else event.currentTarget.blur();
                }}
              />
            </div>
          );
        })}
      </div>
    </>
  );
}
