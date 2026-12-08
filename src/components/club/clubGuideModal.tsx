/**
 * [동아리] 동아리 쇼핑 사용 설명 모달
 * 목록의 ? 버튼으로 연다. 동글맵 튜토리얼처럼 위에 그림, 아래에 제목·이모지 목록과 진행 점, 맨 아래 이전·다음 버튼.
 * 그림은 단계마다 새로 그려져 들어올 때 애니메이션이 재생된다. 언제든 ×·배경·Esc로 닫을 수 있고, 마지막 단계는 "확인"으로 닫는다.
 */
import { useEffect, useState } from 'react';

import ClubGuideIllustration from '@/components/club/clubGuideIllustration';
import Button from '@/components/common/inputs/button';
import { CLUB_GUIDE_STEPS } from '@/constants/club';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';

export default function ClubGuideModal() {
  const closeModal = useModalStore((state) => state.closeModal);
  const [stepIndex, setStepIndex] = useState(0);
  const step = CLUB_GUIDE_STEPS[stepIndex] ?? CLUB_GUIDE_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === CLUB_GUIDE_STEPS.length - 1;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeModal]);

  const goNext = () => {
    if (!isLast) {
      setStepIndex((index) => index + 1);
      return;
    }
    trackEvent('club_guide_complete');
    closeModal();
  };

  if (!step) return null;
  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-overlay p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="club-guide-title"
        className="relative flex max-h-[90dvh] w-full max-w-100 flex-col overflow-y-auto rounded-2xl bg-white"
      >
        <button
          type="button"
          aria-label="사용 설명 닫기"
          onClick={closeModal}
          className="absolute top-3 right-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/80 text-heading-6 text-coolgray-60 hover:bg-white"
        >
          ×
        </button>
        <ClubGuideIllustration key={stepIndex} kind={step.illustration} />

        <div className="flex flex-col items-center gap-5 px-6 pt-6 pb-6">
          {/* 단계마다 목록 길이가 달라도 점·버튼 위치가 덜 흔들리도록 최소 높이를 둔다. */}
          <div className="flex min-h-64 w-full flex-col gap-3">
            <div className="flex flex-col items-center gap-1 text-center">
              <h2 id="club-guide-title" className="break-keep text-heading-5 text-coolgray-90">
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

          <ol aria-label={`${CLUB_GUIDE_STEPS.length}단계 중 ${stepIndex + 1}단계`} className="flex gap-2">
            {CLUB_GUIDE_STEPS.map((item, index) => (
              <li
                key={item.title}
                aria-current={index === stepIndex ? 'step' : undefined}
                className={`h-2 rounded-full transition-all ${
                  index === stepIndex ? 'w-5 bg-primary-60' : 'w-2 bg-coolgray-30'
                }`}
              />
            ))}
          </ol>

          <div className="flex w-full items-center justify-between gap-3">
            {isFirst ? (
              <span aria-hidden="true" />
            ) : (
              <Button variant="outlined" className="min-w-24" onClick={() => setStepIndex((index) => index - 1)}>
                이전
              </Button>
            )}
            <Button className="min-w-24" onClick={goNext}>
              {isLast ? '확인' : '다음'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
