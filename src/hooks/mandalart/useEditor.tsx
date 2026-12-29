/** [만다라트] 로그인 전 초안, 서버 저장본, 작성 단계 전환을 관리한다. */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { useModalStore } from '@/stores/modalStore';
import type { TCell, TPlan, TSavedPlan, TStep } from '@/types/mandalart/TMandalart';
import { trackEvent, trackOncePerVisit } from '@/utils/analytics/analytics';
import { markLoginOrigin, readLoginReturnPath } from '@/utils/auth/loginOrigin';
import { loadPaper } from '@/utils/mandalart/draw';
import { fonts, previewReady } from '@/utils/mandalart/fonts';
import {
  applyEdits,
  clearChecks,
  createExample,
  forgetDraft,
  fromResponse,
  keepDraft,
  readDraft,
  toggleGoal,
  toRequest,
} from '@/utils/mandalart/plan';
import { recordStyle, reportPlanError, styleParams } from '@/utils/mandalart/tracking';

import type useMandalart from './useMandalart';

const order: TStep[] = [0, 3, 1, 2, 4];
interface IEditor {
  memberId: number | null;
  mine: boolean;
  resume: boolean;
  record: TSavedPlan | null;
  save: ReturnType<typeof useMandalart>['save'];
}
export default function useEditor({ memberId, mine, resume, record, save }: IEditor) {
  const navigate = useNavigate();
  const openConfirm = useModalStore((state) => state.openConfirm);
  const [draft] = useState(() => (resume && memberId ? readDraft() : null));
  const [plan, setPlan] = useState(() => draft ?? (record ? fromResponse(record) : createExample()));
  const [version, setVersion] = useState(record?.version ?? null);
  const [step, setStep] = useState<TStep>(() => (mine && record ? 5 : draft ? 4 : 0));
  const [front, setFront] = useState(2);
  const [group, setGroup] = useState(0);
  const [zoomed, zoom] = useState(false);
  const [selected, select] = useState(0);
  const [expanded, expand] = useState(false);
  const [editDraft, setEditDraft] = useState<TPlan | null>(null);
  const [started, start] = useState(!!draft);
  const active = useRef(false);
  const returned = useRef(false);
  const busy = save.isPending;
  const theme = step === 0 ? 2 : (editDraft ?? plan).t;
  const [coverLoaded, setCoverLoaded] = useState(false);
  const [ready, setReady] = useState<number[]>([]);
  const [paperError, setPaperError] = useState<'MANDALART_FONT' | 'MANDALART_PAPER'>();
  const preparing = !ready.includes(theme);
  const load = preparing && (step !== 0 || coverLoaded);

  // 첫 카드가 뜨거나 시작을 누르면 편집 준비를 시작한다. 다른 테마를 고르면 이전 응답은 무시한다.
  useEffect(() => {
    if (!load) return;
    let live = true;
    loadPaper(theme).then(
      ([missingFont]) => {
        if (!live) return;
        if (missingFont) reportPlanError('MANDALART_FONT');
        setReady((loaded) => [...loaded, theme]);
      },
      (error) => {
        if (live) setPaperError(error === 'MANDALART_FONT' ? 'MANDALART_FONT' : 'MANDALART_PAPER');
      },
    );
    return () => {
      live = false;
    };
  }, [load, theme]);
  // 외부 글꼴을 받기 전에 시작한 경우에도 새 예시에만 대체 글꼴을 적용한다.
  if (step === 3 && !preparing && !previewReady(plan.f)) {
    const fallback = fonts.findIndex((_, index) => previewReady(index));
    if (fallback !== -1) setPlan({ ...plan, f: fallback });
  }
  function go(to: TStep) {
    if (to === 2 && !plan.goals[group]?.[0])
      setGroup(
        Math.max(
          0,
          plan.goals.findIndex((row) => row[0]),
        ),
      );
    if (to === 0) setFront(2);
    select(0);
    expand(false);
    zoom(false);
    setStep(to);
    window.scrollTo(0, 0);
  }
  function begin() {
    if (!active.current) return;
    if (!started) {
      const example = createExample(front);
      setPlan(example);
      start(true);
      trackEvent('mandalart_start');
    }
    go(3);
  }
  function next() {
    if (step === 0) {
      if (!mine && record && !started) {
        openConfirm({
          title: '새로운 만다라트를 완성하면 기존 이미지는 사라져요.',
          action: '계속할까요?',
          confirmText: '계속하기',
          onConfirm: begin,
        });
      } else begin();
      return;
    }
    if (step === 2) {
      trackOncePerVisit('mandalart_complete', styleParams(plan));
      if (mine) return finish();
    }
    go(order[order.indexOf(step) + 1]!);
  }
  function previous() {
    const previousStep = order[order.indexOf(step) - 1];
    if (previousStep !== undefined) go(previousStep);
  }
  function persist(updated: TPlan, action: 'save' | 'check' | 'edit') {
    if (busy || !memberId || !active.current) return;
    save.mutate(toRequest(updated, version), {
      onSuccess: (result) => {
        if (!active.current) return;
        setPlan(fromResponse(result));
        setVersion(result.version);
        if (action === 'edit') setEditDraft(null);
        if (action === 'save') {
          forgetDraft();
          recordStyle(updated, 'save');
          trackEvent('mandalart_save', styleParams(updated));
          if (mine) go(5);
          else navigate('/my-page/mandalart', { replace: true });
        } else if (action === 'edit') {
          recordStyle(updated, 'save');
          trackEvent('mandalart_edit', styleParams(updated));
        } else trackEvent('mandalart_check');
      },
    });
  }
  function finish() {
    if (!memberId) {
      const path = '/mandalart?resume=1';
      markLoginOrigin('mandalart', path);
      if (!keepDraft(plan) || readLoginReturnPath() !== path) {
        toast.error('작성 내용을 유지하려면 브라우저의 사이트 저장을 허용해 주세요.');
        return;
      }
      trackEvent('mandalart_login');
      navigate('/login');
      return;
    }
    if (draft && version !== null) {
      openConfirm({
        title: '이미 저장한 만다라트가 있어요',
        action: '새로 작성한 목표로 바꿀까요?',
        description: '이전 목표와 달성 기록이 교체돼요. 기존 기록은 마이페이지에서 확인할 수 있어요.',
        confirmText: '바꾸기',
        onConfirm: () => persist(plan, 'save'),
      });
    } else persist(plan, 'save');
  }
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    // 로그인 후 빈 보관함에만 자동 저장한다. 기존 계획은 교체를 확인한다.
    if (draft && !preparing && !returned.current) {
      returned.current = true;
      if (!record) persist(draft, 'save');
    }
  });
  // 수정 중에는 입력과 스타일을 임시본에서만 변경하고 저장 성공 후에만 닫는다.
  function startEditing() {
    setEditDraft(plan);
  }
  function cancelEditing() {
    setEditDraft(null);
  }
  function saveEditing() {
    if (!editDraft) return;
    const updated = applyEdits(plan, editDraft);
    if (updated === plan) return cancelEditing();
    persist(updated, 'edit');
  }
  function confirmClearChecks() {
    const count = plan.done.filter(Boolean).length;
    if (busy || editDraft || !count || step !== 5) return;
    openConfirm({
      title: '달성 체크 전체 해제',
      action: `전체 목표에서 체크 ${count}개를 해제할까요?`,
      description: '목표와 글꼴, 프레임은 유지돼요.',
      confirmText: '전체 해제',
      confirmVariant: 'alert',
      onConfirm: () => persist(clearChecks(plan), 'check'),
    });
  }
  function activate({ g, idx }: TCell) {
    if (busy || editDraft) return;
    if (!idx) return pick(g);
    persist(toggleGoal(plan, g, idx), 'check');
  }
  function pick(index: number) {
    zoom(step === 5);
    setGroup(index);
    select(0);
    expand(false);
  }
  return {
    step,
    preparing,
    paperError,
    setCoverLoaded,
    plan: editDraft ?? plan,
    change: editDraft ? setEditDraft : setPlan,
    busy,
    front,
    setFront,
    next,
    previous,
    finish,
    group,
    pick,
    zoomed,
    zoom,
    editing: !!editDraft,
    startEditing,
    cancelEditing,
    saveEditing,
    selected,
    select,
    expanded,
    expand,
    activate,
    confirmClearChecks,
  };
}
