/**
 * [알림] 알림 한 줄
 * 터치 화면은 왼쪽으로 밀어 지운다(조금 밀면 삭제 버튼, 절반 넘게 밀면 바로 삭제). 마우스를 쓰는 화면은 줄에 올렸을 때 오른쪽 위에 나타나는 × 버튼을 쓴다.
 */
import { type PointerEvent, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import PageIcon from '@/components/common/pageIcon';
import { NOTIFICATION_ICONS, type TNotificationTopic } from '@/constants/notification';
import { resolveSwipe, SWIPE_OPEN_WIDTH, SWIPE_START } from '@/utils/notification/swipe';

interface INotificationRowProps {
  topic: TNotificationTopic;
  title: string;
  timeLabel: string;
  link: string;
  onOpen: () => void;
  onDelete: () => void;
}

export default function NotificationRow({ topic, title, timeLabel, link, onOpen, onDelete }: INotificationRowProps) {
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const deleteLabel = `${title} 알림 삭제`;

  const start = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') return;
    drag.current = { x: event.clientX, from: offset, moved: false };
  };
  const move = (event: PointerEvent) => {
    const current = drag.current;
    if (!current) return;
    const distance = event.clientX - current.x;
    if (!current.moved) {
      if (Math.abs(distance) < SWIPE_START) return;
      current.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsDragging(true);
    }
    setOffset(Math.min(0, current.from + distance));
  };
  const end = (event: PointerEvent) => {
    const current = drag.current;
    if (!current?.moved) {
      drag.current = null;
      return;
    }
    setIsDragging(false);
    const width = event.currentTarget.clientWidth;
    const result = resolveSwipe(Math.min(0, current.from + event.clientX - current.x), width);
    setOffset(result === 'delete' ? -width : result === 'open' ? -SWIPE_OPEN_WIDTH : 0);
    if (result === 'delete') onDelete();
  };
  // 세로 스크롤로 바뀌면 브라우저가 밀기를 취소한다.
  const cancel = () => {
    if (drag.current?.moved) setOffset(drag.current.from);
    drag.current = null;
    setIsDragging(false);
  };

  return (
    <li className="group relative hover:z-10">
      <div className="relative overflow-hidden group-first:rounded-t-[23px] group-last:rounded-b-[23px]">
        <button
          type="button"
          aria-label={deleteLabel}
          onFocus={() => setOffset(-SWIPE_OPEN_WIDTH)}
          onBlur={() => setOffset(0)}
          onClick={onDelete}
          style={{ width: Math.max(SWIPE_OPEN_WIDTH, -offset) }}
          className="absolute inset-y-0 right-0 cursor-pointer bg-[#e5484d] text-[15px] font-medium text-white pointer-fine:hidden"
        >
          삭제
        </button>
        <div
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={cancel}
          onClickCapture={(event) => {
            // 밀고 손을 뗀 것, 열린 줄을 눌러 닫는 것은 알림을 여는 동작이 아니다.
            const moved = drag.current?.moved ?? false;
            drag.current = null;
            if (!moved && offset === 0) return;
            event.preventDefault();
            event.stopPropagation();
            if (!moved) setOffset(0);
          }}
          style={{ transform: offset ? `translateX(${offset}px)` : undefined }}
          className={`relative flex touch-pan-y items-center bg-white px-4 ${isDragging ? '' : 'transition-transform duration-200 motion-reduce:transition-none'}`}
        >
          <Link to={link} onClick={onOpen} draggable={false} className="flex min-w-0 flex-1 items-center gap-3 py-3.5">
            <PageIcon name={NOTIFICATION_ICONS[topic]} className="h-11 w-11 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-5.5 break-keep text-coolgray-90">{title}</span>
              <span className="text-[13px] leading-5 text-coolgray-60">{timeLabel}</span>
            </span>
          </Link>
        </div>
      </div>
      <button
        type="button"
        aria-label={deleteLabel}
        onClick={onDelete}
        className="absolute -top-2.5 -right-2.5 hidden h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-coolgray-20 bg-white text-coolgray-60 opacity-0 shadow-md transition-opacity group-hover:opacity-100 hover:text-coolgray-90 focus-visible:opacity-100 pointer-fine:flex"
      >
        <svg viewBox="0 0 12 12" aria-hidden="true" className="h-2.5 w-2.5 fill-none stroke-current stroke-[1.8]">
          <path d="M1.5 1.5l9 9m0-9l-9 9" strokeLinecap="round" />
        </svg>
      </button>
    </li>
  );
}
