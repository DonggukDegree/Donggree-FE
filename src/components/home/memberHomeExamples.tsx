/**
 * [새 홈] 아직 데이터가 없는 카드의 화면 초안
 * VITE_HOME_EXAMPLE이 true일 때만 보인다. 값은 모두 예시라 카드마다 예시라고 표시한다. 데이터가 준비되면 실제 카드로 바꾼다.
 */
import type { ReactNode } from 'react';

export const SHOWS_HOME_EXAMPLES = import.meta.env.VITE_HOME_EXAMPLE === 'true';

function ExampleCard({ title, isWide = false, children }: { title: string; isWide?: boolean; children: ReactNode }) {
  return (
    <section className={`surface member-card ${isWide ? 'is-wide' : ''}`}>
      <h2>
        {title}
        <span className="text-[11px] font-medium">예시</span>
      </h2>
      {children}
    </section>
  );
}

const MEALS = [
  { place: '상록원 3층', menu: ['제육덮밥', '유부우동'] },
  { place: '상록원 1층', menu: ['치즈돈까스', '김치볶음밥'] },
];

export function CampusExampleCards() {
  return (
    <>
      <ExampleCard title="오늘 날씨">
        <span className="member-card-big">4° / -3°</span>
        <span className="member-card-sub mt-auto">
          저녁엔 많이 추워요.
          <br />
          두꺼운 외투를 챙기세요
        </span>
      </ExampleCard>
      <ExampleCard title="열람실">
        <span className="member-card-big">132석 남음</span>
        <span className="member-card-sub mt-auto">
          IF Zone 48석
          <br />
          IC Zone 84석
        </span>
      </ExampleCard>
      <ExampleCard title="오늘의 학식" isWide>
        <div className="grid grid-cols-2 gap-3.5">
          {MEALS.map((meal) => (
            <div key={meal.place}>
              <p className="member-card-main">{meal.place}</p>
              {meal.menu.map((name) => (
                <p key={name} className="member-card-sub">
                  {name}
                </p>
              ))}
            </div>
          ))}
        </div>
      </ExampleCard>
    </>
  );
}

export function ScheduleExampleCard() {
  return (
    <ExampleCard title="다가오는 학사일정" isWide>
      <div className="member-card-row">
        <span className="member-card-main">1학기 수강신청</span>
        <span className="member-card-big text-primary-90">D-12</span>
      </div>
    </ExampleCard>
  );
}
