/**
 * [라우팅] 자동 이동
 * Navigate만 쓰면 옮겨 갈 화면의 코드를 받는 동안 본문이 비어, 푸터가 맨 위로 올라왔다가 밀려난다(화면 밀림).
 * 이동이 끝날 때까지 로딩을 함께 보여 화면을 채우고, 공통 레이아웃이 푸터를 숨기게 한다.
 */
import { Navigate } from 'react-router-dom';

import Loading from '@/components/common/feedback/loading';

export default function Redirect({ to }: { to: string }) {
  return (
    <>
      <Navigate to={to} replace />
      <Loading />
    </>
  );
}
