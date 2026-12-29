/** [만다라트] 2027년 공개 작성 화면과 마이페이지 보관함 */
import './mandalart.css';

import type { CSSProperties } from 'react';
import { useLocation } from 'react-router-dom';

import Loading from '@/components/common/feedback/loading';
import Board from '@/components/mandalart/board';
import Icon from '@/components/mandalart/icon';
import Orbit from '@/components/mandalart/orbit';
import Progress from '@/components/mandalart/progress';
import Recommendations from '@/components/mandalart/recommendations';
import Share from '@/components/mandalart/share';
import StylePicker from '@/components/mandalart/stylePicker';
import useEditor from '@/hooks/mandalart/useEditor';
import useMandalart from '@/hooks/mandalart/useMandalart';
import ServerError from '@/pages/exception/serverError';
import { useAuthStore } from '@/stores/authStore';
import { getMemberIdFromAccessToken } from '@/utils/auth/authRole';
import { themes } from '@/utils/mandalart/draw';
import { exampleCards } from '@/utils/mandalart/examples';

const titles = [
  <>
    <em>2027</em> 나의 만다라트
  </>,
  '큰 목표를 적어봐요',
  '세부 목표를 적어봐요',
  '나만의 스타일을 골라요',
  '나의 만다라트',
  '나의 만다라트',
];
const captions = [
  '여덟 가지 목표로 그려보는 나의 새해',
  '칸을 눌러 내 목표로 바꿔 보세요.',
  '큰 목표를 고르고 실천할 일을 적어 보세요.',
  '테마와 글꼴을 자유롭게 조합해 보세요.',
  '한 장으로 저장하거나 친구에게 공유해 보세요.',
  '큰 목표를 눌러 확대하고, 이룬 일은 눌러서 지워요.',
];

function Editor(props: Parameters<typeof useEditor>[0]) {
  const { memberId, mine } = props;
  const editor = useEditor(props);
  const {
    plan,
    step,
    front,
    setFront,
    setCardsReady,
    preparing,
    waitingForFonts,
    paperError,
    change,
    selected,
    select,
    editing,
    startEditing,
    cancelEditing,
    saveEditing,
    group,
    zoomed,
    busy,
    expanded,
    activate,
    confirmClearChecks,
    next,
    previous,
    finish,
  } = editor;
  if (paperError) return <ServerError source="mandalart" error={paperError} />;
  if (preparing && step !== 0 && step !== 3) return <Loading />;
  const viewing = step === 5 && !editing;
  const boardStep = editing ? (zoomed ? 2 : 1) : step;
  const theme = themes[step === 0 ? front : plan.t]!;
  return (
    <div className="mandalart" data-step={step} style={{ '--a': theme.accent, '--tint': theme.tint } as CSSProperties}>
      <main>
        <div id="show">
          <div id="paper">
            {step === 0 ? (
              <Orbit onFront={setFront} onCardsReady={setCardsReady} />
            ) : preparing ? (
              <img data-example="" alt="만다라트 예시" src={exampleCards[plan.t]} />
            ) : (
              <Board
                step={boardStep}
                {...{ plan, change, group, zoomed, busy, activate, select }}
                selected={expanded ? selected : -1}
              />
            )}
          </div>
        </div>
        <section id="side">
          {!viewing && step !== 0 && step !== 3 && <StylePicker {...{ plan, change, busy }} compact />}
          <div id="intro">
            <h1>{editing ? (zoomed ? '세부 목표 수정' : '큰 목표 수정') : titles[step]}</h1>
            {viewing && (
              <Progress plan={plan} group={zoomed ? group : undefined}>
                <button
                  className="min-h-8 shrink-0 text-xs! text-[var(--a)]! underline underline-offset-4"
                  disabled={busy || !plan.done.some(Boolean)}
                  onClick={confirmClearChecks}
                >
                  체크 전체 해제
                </button>
              </Progress>
            )}
            <p>
              {editing
                ? '칸에 바로 입력하고 수정 완료를 눌러 저장하세요.'
                : zoomed
                  ? '이룬 일을 눌러 지우고, 다시 눌러 취소해요.'
                  : captions[step]}
            </p>
          </div>
          {step === 3 && <StylePicker {...{ plan, change, busy }} preparing={waitingForFonts} compact={false} />}
          {(step === 1 || step === 2 || step === 5) && <Recommendations editor={editor} />}
          {step === 4 && <Share plan={plan} />}
          <div id="nav" className={step === 4 ? 'end' : viewing ? 'saved' : ''}>
            {viewing && <Share plan={plan} saved busy={busy} />}
            {editing && (
              <button className="navbtn prev" onClick={cancelEditing} disabled={busy}>
                취소
              </button>
            )}
            {step !== 0 && step !== 5 && (
              <button className="navbtn prev" onClick={previous} disabled={busy}>
                <Icon name="back" />
                이전 단계
              </button>
            )}
            {step === 0 ? (
              <button className="navbtn primary" onClick={next}>
                시작하기
              </button>
            ) : step === 4 ? (
              <button className="navbtn primary" disabled={busy} onClick={finish}>
                {busy ? '저장 중…' : memberId ? '저장하고 1년 동안 체크하기' : '로그인하고 1년 동안 체크하기'}
                <Icon name="arrow" />
              </button>
            ) : step === 5 ? (
              <button className="navbtn primary" onClick={editing ? saveEditing : startEditing} disabled={busy}>
                <Icon name={editing ? 'tick' : 'edit'} />
                {editing ? (busy ? '저장 중…' : '수정 완료') : '수정하기'}
              </button>
            ) : (
              <button className="navbtn primary" onClick={next} disabled={busy || preparing}>
                {preparing ? '편집 준비 중…' : mine && step === 2 ? (busy ? '저장 중…' : '저장하기') : '다음 단계'}
                <Icon name="arrow" />
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
export default function Mandalart() {
  const { pathname, search } = useLocation();
  const mine = pathname.startsWith('/my-page/');
  const resume = !mine && new URLSearchParams(search).get('resume') === '1';
  const memberId = useAuthStore((s) => getMemberIdFromAccessToken(s.accessToken));
  const { query, save } = useMandalart(memberId);
  if (mine && !memberId) return <ServerError source="mandalart" />;
  if (memberId && query.isError)
    return <ServerError source="mandalart" error={query.error} onRetry={() => void query.refetch()} />;
  if (memberId && query.isPending) return <Loading />;
  return (
    <Editor
      key={String(memberId) + pathname + search}
      memberId={memberId}
      mine={mine}
      resume={resume}
      record={query.data ?? null}
      save={save}
    />
  );
}
