/** [간편 로그인] 연결과 해제 모달의 포커스, 취소, 배경 입력 제어 */
import { type ReactNode, useLayoutEffect, useRef } from 'react';

import { useModalStore } from '@/stores/modalStore';

interface ISocialDialogProps {
  title: string;
  help: ReactNode;
  busy: boolean;
  children: ReactNode;
}

export default function SocialDialog({ title, help, busy, children }: ISocialDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeModal = useModalStore((state) => state.closeModal);
  // 브라우저가 배경 입력을 차단하고 닫을 때 이전 버튼으로 포커스를 돌려준다.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    // 모달을 연 Enter 키가 첫 인증 버튼까지 누르지 않도록 한다.
    dialog?.focus();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="social-dialog-title"
      aria-describedby="social-dialog-help"
      className="m-auto w-[calc(100%-2rem)] max-w-110 rounded-2xl bg-white text-coolgray-90 shadow-lg backdrop:bg-black/40"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) closeModal();
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) closeModal();
      }}
    >
      <div className="flex flex-col gap-6 px-6 py-7 text-center lg:p-10">
        <div className="flex flex-col gap-2">
          <h2 id="social-dialog-title" className="text-heading-5 lg:text-heading-4 break-keep">
            {title}
          </h2>
          <p id="social-dialog-help" className="break-keep text-balance text-body-s text-coolgray-60 lg:text-body-m">
            {help}
          </p>
        </div>
        {children}
      </div>
    </dialog>
  );
}
