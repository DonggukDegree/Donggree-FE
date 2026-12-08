/**
 * [공용] 단계별 사용 설명 모달 (동아리 쇼핑·동글맵)
 * 위에 단계별 애니메이션 그림, 아래에 제목·한 줄 설명·이모지 목록과 진행 점, 맨 아래 양 끝에 이전·다음 버튼.
 * 그림은 단계마다 key로 새로 그려져 들어올 때 애니메이션이 재생된다(guideModal.css).
 * 첫 단계에는 이전 버튼이 없고, 마지막 단계의 다음은 doneLabel이 된다.
 * dismissible이면 ×·배경·Esc로 언제든 닫을 수 있고(onDismiss), 아니면 마지막 버튼(onDone)으로만 닫힌다.
 */
import '@/components/common/overlays/guideModal.css';

import { type ReactNode, useEffect, useState } from 'react';

import Button from '@/components/common/inputs/button';
import type { TGuideStep } from '@/types/guide';

interface IGuideModalProps<TStep extends TGuideStep> {
  steps: readonly TStep[];
  titleId: string;
  renderIllustration: (step: TStep) => ReactNode;
  dismissible: boolean;
  doneLabel: string;
  onDismiss: () => void;
  onDone: () => void;
}

export default function GuideModal<TStep extends TGuideStep>({
  steps,
  titleId,
  renderIllustration,
  dismissible,
  doneLabel,
  onDismiss,
  onDone,
}: IGuideModalProps<TStep>) {
  const [stepIndex, setStepIndex] = useState(0);
  const step = steps[stepIndex] ?? steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  useEffect(() => {
    if (!dismissible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dismissible, onDismiss]);

  const goNext = () => {
    if (isLast) onDone();
    else setStepIndex((index) => index + 1);
  };

  if (!step) return null;
  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-overlay p-4"
      onClick={(event) => {
        if (dismissible && event.target === event.currentTarget) onDismiss();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[90dvh] w-full max-w-100 flex-col overflow-y-auto rounded-2xl bg-white"
      >
        {dismissible && (
          <button
            type="button"
            aria-label="사용 설명 닫기"
            onClick={onDismiss}
            className="absolute top-3 right-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/80 text-heading-6 text-coolgray-60 hover:bg-white"
          >
            ×
          </button>
        )}
        {/* 장식용 그림이라 스크린 리더에는 숨기고, 내용은 아래 문구가 전한다. */}
        <div
          key={stepIndex}
          aria-hidden="true"
          className="relative flex h-44 w-full shrink-0 items-center justify-center overflow-hidden bg-primary-30/70 px-4"
        >
          {renderIllustration(step)}
        </div>

        <div className="flex flex-col items-center gap-5 px-6 pt-6 pb-6">
          {/* 단계마다 목록 길이가 달라도 점·버튼 위치가 덜 흔들리도록 최소 높이를 둔다. */}
          <div className="flex min-h-66 w-full flex-col gap-3">
            <div className="flex flex-col items-center gap-1 text-center">
              <h2 id={titleId} className="break-keep text-heading-5 text-coolgray-90">
                {step.title}
              </h2>
              {step.lead && <p className="break-keep text-body-s text-coolgray-60">{step.lead}</p>}
            </div>
            <ul className="flex flex-col gap-2">
              {step.items.map((item) => (
                <li
                  key={item.text}
                  className="flex items-start gap-2.5 rounded-xl bg-coolgray-10 px-3 py-2.5 text-body-s text-coolgray-90"
                >
                  <span aria-hidden="true" className="shrink-0">
                    {item.emoji}
                  </span>
                  <span className="break-keep">{item.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <ol aria-label={`${steps.length}단계 중 ${stepIndex + 1}단계`} className="flex gap-2">
            {steps.map((item, index) => (
              <li
                key={item.title}
                aria-current={index === stepIndex ? 'step' : undefined}
                className={`h-2 rounded-full transition-all ${
                  index === stepIndex ? 'w-5 bg-primary-60' : 'w-2 bg-coolgray-30'
                }`}
              />
            ))}
          </ol>

          {/* 첫 단계에도 자리는 남겨 다음 버튼이 항상 오른쪽 끝에 오게 하고, 이전 버튼(테두리) 높이로 줄 높이를 고정한다. */}
          <div className="flex min-h-11 w-full items-center justify-between gap-3">
            {isFirst ? (
              <span aria-hidden="true" />
            ) : (
              <Button variant="outlined" className="min-w-24" onClick={() => setStepIndex((index) => index - 1)}>
                이전
              </Button>
            )}
            <Button className="min-w-24" onClick={goNext}>
              {isLast ? doneLabel : '다음'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
