/** [로그인 복귀] 온보딩 입력을 유지한 채 기존 로그인 수단을 확인한다. */
import SocialDialog from '@/components/auth/socialDialog';
import SocialLoginButton from '@/components/auth/socialLoginButton';
import { useModalStore } from '@/stores/modalStore';
import type { TProvider } from '@/types/auth/TSocialAccount';
import { activeProviders } from '@/utils/auth/social';

interface ISocialLinkModalProps {
  target: TProvider;
  busy: boolean;
  onVerify: (provider: TProvider) => void;
}

export default function SocialLinkModal({ target, busy, onVerify }: ISocialLinkModalProps) {
  const closeModal = useModalStore((state) => state.closeModal);
  const choices = activeProviders().filter((provider) => provider !== target);
  return (
    <SocialDialog
      title="기존 계정 연결하기"
      busy={busy}
      help={
        choices.length
          ? '동그리에 가입할 때 사용한 방법으로 로그인해 주세요.'
          : '현재 연결할 수 있는 다른 로그인 수단이 없어요.'
      }
    >
      {choices.length > 0 && (
        <div className="flex flex-col gap-3">
          {choices.map((provider) => (
            <SocialLoginButton key={provider} provider={provider} disabled={busy} onClick={() => onVerify(provider)} />
          ))}
        </div>
      )}
      <button
        type="button"
        className="self-center px-4 py-2 text-body-m text-coolgray-60 enabled:cursor-pointer disabled:cursor-not-allowed"
        disabled={busy}
        onClick={closeModal}
      >
        닫기
      </button>
    </SocialDialog>
  );
}
