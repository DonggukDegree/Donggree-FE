/** [온보딩] 동일한 학번과 이름이 있을 때 기존 계정 연결 또는 별도 가입을 선택한다. */
import SocialDialog from '@/components/auth/socialDialog';
import Button from '@/components/common/inputs/button';
import { useModalStore } from '@/stores/modalStore';

export default function SignupMatchModal({ onCreate }: { onCreate: () => void }) {
  const openSocialLink = useModalStore((state) => state.openSocialLink);
  return (
    <SocialDialog
      title="이미 가입하신 적이 있나요?"
      help={
        <>
          <span className="block">동일한 정보로 이미 가입한 계정이 있어요.</span>
          <span className="mt-1 block">기존 계정을 연결하면 이전 학업 기록을 그대로 이용할 수 있어요.</span>
        </>
      }
      busy={false}
    >
      <div className="flex flex-col gap-3">
        <Button type="button" aria-haspopup="dialog" onClick={openSocialLink}>
          기존 계정 연결하기
        </Button>
        <button
          type="button"
          className="self-center cursor-pointer px-4 py-2 text-body-s text-coolgray-60 underline underline-offset-4 lg:text-body-m"
          onClick={onCreate}
        >
          새 계정으로 가입하기
        </button>
      </div>
    </SocialDialog>
  );
}
