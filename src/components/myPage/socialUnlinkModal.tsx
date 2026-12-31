/** [프로필 관리] 남겨 둘 로그인 수단의 인증을 시작하기 전에 해제 의사를 확인한다. */
import SocialDialog from '@/components/auth/socialDialog';
import Button from '@/components/common/inputs/button';
import useSocialAccounts from '@/hooks/auth/useSocialAccounts';
import { useModalStore } from '@/stores/modalStore';
import type { TProvider } from '@/types/auth/TSocialAccount';
import { providerLabels } from '@/utils/auth/social';

interface ISocialUnlinkModalProps {
  target: TProvider;
  hasUnsavedChanges: boolean;
}

export default function SocialUnlinkModal({ target, hasUnsavedChanges }: ISocialUnlinkModalProps) {
  const closeModal = useModalStore((state) => state.closeModal);
  const { connected, start, isError } = useSocialAccounts();
  const choices = !isError && connected.includes(target) ? connected.filter((p) => p !== target) : [];
  const busy = start.isPending;
  const name = providerLabels[target];
  const help = choices.length
    ? '다른 로그인 수단으로 본인 인증을 마치면 바로 연동이 해제돼요.'
    : '연동 상태를 다시 확인해 주세요. 로그인 수단은 하나 이상 남아 있어야 해요.';

  return (
    <SocialDialog title={name + ' 연동을 해제할까요?'} help={help} busy={busy}>
      {hasUnsavedChanges && (
        <p className="break-keep text-body-s text-alert" role="status">
          인증 화면으로 이동하면 수정 중인 내용이 사라져요. 프로필을 먼저 저장해 주세요.
        </p>
      )}
      {start.isError && (
        <p role="alert" className="break-keep text-body-s text-alert">
          인증을 시작하지 못했어요. 다시 시도해 주세요.
        </p>
      )}
      <div className="flex flex-col gap-3">
        {choices.map((verifyWith) => (
          <Button
            key={verifyWith}
            type="button"
            variant={busy ? 'disabled' : 'primary'}
            onClick={() => start.mutate({ target, verifyWith, removal: true })}
          >
            {providerLabels[verifyWith]}로 인증하기
          </Button>
        ))}
        <Button
          type="button"
          variant="outlined"
          className="disabled:cursor-not-allowed"
          disabled={busy}
          onClick={closeModal}
        >
          취소
        </Button>
      </div>
    </SocialDialog>
  );
}
