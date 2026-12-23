/**
 * [수강 로드맵, 학업 정보] 창 틀
 * PC는 가운데 모달, 모바일은 아래에서 올라오는 시트. 배경 누르기와 Esc로 닫고, 열려 있는 동안 초점이 밖으로 나가지 않게 한다.
 */
import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react';

interface IRoadmapSheetProps {
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled)';

export default function RoadmapSheet({ title, onClose, footer, children }: IRoadmapSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sheetRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
    }
    if (event.key !== 'Tab' || !sheetRef.current) return;
    const targets = [...sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = targets[0];
    const last = targets.at(-1);
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === sheetRef.current)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-end justify-center bg-overlay lg:items-center lg:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="flex max-h-[88dvh] w-full max-w-160 flex-col rounded-t-2xl bg-white text-coolgray-90 outline-none lg:w-110 lg:rounded-xl"
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-2">
          <h2 className="break-keep text-heading-5">{title}</h2>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="-mt-2 -mr-2.5 h-11 w-11 shrink-0 cursor-pointer text-2xl leading-none text-coolgray-60"
          >
            ×
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pt-2 pb-5">{children}</div>
        {footer && (
          <div className="flex gap-2 border-t border-coolgray-10 px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
