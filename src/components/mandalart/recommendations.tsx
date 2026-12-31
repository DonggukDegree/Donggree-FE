/** [만다라트] 작성과 보관함에서 같은 큰 목표 목록을 사용한다. 추천어는 큰 목표 작성에만 제공한다. */
import type useEditor from '@/hooks/mandalart/useEditor';
import { sample } from '@/utils/mandalart/examples';
import { changeGoal } from '@/utils/mandalart/plan';

import Icon from './icon';

const topics = [
  '운동',
  '학업',
  '가족',
  '진로',
  '재테크',
  '독서',
  '창작',
  '휴식',
  '외국어',
  '자기계발',
  '우정',
  '취업',
  '마음',
  '연애',
  '경험',
  '여행',
];
export default function Recommendations({ editor }: { editor: ReturnType<typeof useEditor> }) {
  const { plan, step, selected, select, expanded, expand, group, pick, zoomed, zoom, editing, busy, change } = editor;
  if (step === 2 || step === 5)
    return (
      <div id="options">
        <div id="pick" role="group" aria-label="큰 목표 선택">
          {step === 5 && (
            <button disabled={busy} aria-pressed={!zoomed} onClick={() => zoom(false)}>
              {editing ? '큰 목표' : '전체'}
            </button>
          )}
          {plan.goals.map(([goal], i) => (
            <button
              disabled={busy}
              key={sample[i]![0]}
              aria-pressed={(step === 2 || zoomed) && i === group}
              onClick={() => pick(i)}
            >
              {goal || '빈칸'}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <div id="more">
      <button id="toggle" aria-expanded={expanded} aria-controls="words" onClick={() => expand(!expanded)}>
        <Icon name="spark" />
        추천 키워드
        <Icon name="chev" />
      </button>
      <div id="words" hidden={!expanded}>
        {topics.map((word) => (
          <button
            key={word}
            className="keyword"
            onClick={() => {
              change(changeGoal(plan, selected, 0, word));
              select((selected + 1) % 8);
            }}
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  );
}
