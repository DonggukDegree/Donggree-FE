/** [홈] 동그리 공식 인스타그램 개설 안내. */
import { useEffect, useRef } from 'react';

import YeonmongHello from '@/assets/home-yeonmong-hello.webp';
import { INSTAGRAM_URL } from '@/constants/links';
import { useModalStore } from '@/stores/modalStore';
import { dismissInstagramAnnouncement } from '@/utils/home/instagramAnnouncement';

export default function InstagramAnnouncementModal() {
  const panelRef = useRef<HTMLDialogElement>(null);
  const close = useModalStore((state) => state.closeModal);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    panel.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      panel.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  return (
    <dialog
      ref={panelRef}
      aria-labelledby="instagram-announcement-title"
      aria-describedby="instagram-announcement-message"
      onCancel={close}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-3xl border border-[#FFE6D5] bg-white px-4 pt-6 pb-3 text-center text-coolgray-90 shadow-xl backdrop:bg-black/45 sm:px-6"
    >
      <h2 id="instagram-announcement-title" className="text-xl leading-tight font-bold text-[#57392E] sm:text-2xl">
        ✨ 동그리 공식 인스타그램 개설! ✨
      </h2>
      <p
        id="instagram-announcement-message"
        className="relative z-10 mx-auto mt-4 w-fit rounded-2xl border border-[#FFDCC3] bg-[#FFF7F0] px-3 py-2.5 text-[13px] leading-relaxed font-semibold break-keep text-[#57392E] sm:px-5 sm:text-sm"
      >
        1월중 동그리 대규모 업데이트 예정!
        <br />
        연몽이의 활약을 기대해줘 {'><'}
        <span
          aria-hidden="true"
          className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 border-r border-b border-[#FFDCC3] bg-[#FFF7F0]"
        />
      </p>
      <img
        src={YeonmongHello}
        alt="손을 흔들며 인사하는 연몽"
        width={520}
        height={520}
        className="mx-auto -mt-1 size-37 object-contain sm:size-44"
      />
      <div className="flex items-stretch gap-2 sm:gap-3">
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noreferrer"
          onClick={close}
          className="flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-primary-60 px-2 py-2.5 text-xs font-semibold break-keep text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-60 sm:px-3 sm:text-sm"
        >
          팔로우하고 다양한 소식 받아보기
        </a>
        <button
          type="button"
          onClick={close}
          autoFocus
          className="shrink-0 cursor-pointer rounded-xl border border-coolgray-20 bg-white px-4 text-sm font-semibold hover:bg-coolgray-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-60"
        >
          닫기
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          dismissInstagramAnnouncement();
          close();
        }}
        className="mt-1 min-h-10 cursor-pointer px-2 text-xs text-coolgray-60 underline underline-offset-4 hover:text-coolgray-90 focus-visible:outline-2 focus-visible:outline-primary-60"
      >
        다시 보지 않음
      </button>
    </dialog>
  );
}
