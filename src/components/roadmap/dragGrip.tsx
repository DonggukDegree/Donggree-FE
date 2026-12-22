/** [수강 로드맵] 끌 수 있음을 알리는 손잡이 표시(PC 전용) */
export default function DragGrip() {
  return (
    <svg
      viewBox="0 0 10 16"
      fill="currentColor"
      aria-hidden
      className="hidden h-4 w-2.5 shrink-0 text-coolgray-30 lg:block"
    >
      {[3, 8, 13].flatMap((y) => [2, 8].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
    </svg>
  );
}
