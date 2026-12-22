/**
 * [공용] ? 설명 말풍선
 * 커서를 올리거나(데스크톱) 누르면(모바일) ? 위치를 왼쪽 위 모서리로 삼아 오른쪽 아래로 펼쳐진다.
 * 가로로 스크롤되는 목록 안에서도 잘리지 않도록 body에 그리고, 화면 오른쪽을 넘으면 넘는 만큼만 왼쪽으로 옮긴다.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import HelpIcon from '@/assets/icons/help.svg?react';

interface IHintTooltipProps {
  label: string; // ? 버튼의 이름
  text: string;
  className?: string;
}

const SCREEN_MARGIN = 12;

export default function HintTooltip({ label, text, className = '' }: IHintTooltipProps) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);

  useLayoutEffect(() => {
    const button = buttonRef.current;
    const tooltip = tooltipRef.current;
    if (!isOpen || !button || !tooltip) return;
    const { left, width, bottom } = button.getBoundingClientRect();
    const maxLeft = document.documentElement.clientWidth - tooltip.offsetWidth - SCREEN_MARGIN;
    tooltip.style.left = `${Math.max(SCREEN_MARGIN, Math.min(left + width / 2, maxLeft))}px`;
    tooltip.style.top = `${bottom}px`;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const opened = buttonRef.current?.getBoundingClientRect();
    // 스크롤 직후에 누르면 열린 뒤에 늦은 스크롤 이벤트가 온다. 버튼이 실제로 움직였을 때만 닫는다.
    const closeWhenMoved = () => {
      const current = buttonRef.current?.getBoundingClientRect();
      if (!opened || !current) return;
      if (Math.abs(current.top - opened.top) > 4 || Math.abs(current.left - opened.left) > 4) close();
    };
    const closeOutside = (event: PointerEvent) => {
      if (!buttonRef.current?.contains(event.target as Node)) close();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('scroll', closeWhenMoved, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('scroll', closeWhenMoved, true);
      window.removeEventListener('resize', close);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-describedby={isOpen ? id : undefined}
        onClick={open}
        onFocus={open}
        onBlur={close}
        onPointerEnter={(event) => event.pointerType === 'mouse' && open()}
        onPointerLeave={(event) => event.pointerType === 'mouse' && close()}
        className={`flex cursor-pointer items-center justify-center ${className}`}
      >
        <HelpIcon aria-hidden className="h-5 w-5" />
      </button>
      {isOpen &&
        createPortal(
          <span
            ref={tooltipRef}
            id={id}
            role="tooltip"
            className="pointer-events-none fixed top-0 left-0 z-50 w-max max-w-64 rounded-md bg-coolgray-90 px-2.5 py-2 text-xs leading-4.5 break-keep text-white shadow-md"
          >
            {text}
          </span>,
          document.body,
        )}
    </>
  );
}
