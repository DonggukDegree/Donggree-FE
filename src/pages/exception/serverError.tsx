/** [오류 > 서버 연결] 실제 오류 UI 표시 시 응답 유무를 구분하여 기록 */
import { useEffect } from 'react';

import Warning from '@/assets/icons/warning.svg?react';
import StatusScreen from '@/components/common/feedback/statusScreen';
import Button from '@/components/common/inputs/button';
import PageIcon from '@/components/common/pageIcon';
import type { TErrorSource } from '@/constants/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';

interface IServerErrorProps {
  error?: unknown;
  source?: TErrorSource;
  // 다시 시도 동작 (보통 쿼리 refetch). 없으면 페이지를 새로고침한다.
  onRetry?: () => void;
}

// 서버 연결 실패(응답 없는 네트워크 오류)·서버 내부 오류(5xx) 시 보여주는 화면.
// NotFound와 동일한 레이아웃을 따른다.
export default function ServerError({ onRetry, error, source = 'server' }: IServerErrorProps) {
  useEffect(() => {
    trackErrorShown(source, error, true);
  }, [source, error]);
  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  return <WarningScreen title="500" message="서버에 연결할 수 없어요." action="다시 시도" onAction={handleRetry} />;
}

interface IWarningScreenProps {
  title: string;
  message: string;
  action: string;
  onAction: () => void;
}

// 오류의 원인과 복귀 동작은 각 화면이 정하고 아이콘, 글자 크기, 버튼 배치는 공유한다.
export function WarningScreen({ title, message, action, onAction }: IWarningScreenProps) {
  return (
    <StatusScreen
      icon={
        <PageIcon
          name="server-error"
          className="h-32 w-32"
          fallback={<Warning className="w-10 h-10 lg:w-20 lg:h-20 shrink-0" />}
        />
      }
      title={title}
      message={<p>{message}</p>}
    >
      <Button variant="outlined" className="w-40 max-w-full" onClick={onAction}>
        {action}
      </Button>
    </StatusScreen>
  );
}
