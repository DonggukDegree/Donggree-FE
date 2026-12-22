/** [수강 로드맵] 학기 고르기 창. 과목을 담을 학기와 추가할 계절학기를 고를 때 쓴다. */
import RoadmapSheet from '@/components/roadmap/roadmapSheet';
import { semesterLabel } from '@/utils/roadmap/semester';

interface ISemesterSheetProps {
  title: string;
  options: { id: string; detail: string }[];
  emptyText?: string;
  onSelect: (semesterId: string) => void;
  onClose: () => void;
}

export default function SemesterSheet({ title, options, emptyText, onSelect, onClose }: ISemesterSheetProps) {
  return (
    <RoadmapSheet title={title} onClose={onClose}>
      {options.length === 0 && <p className="text-body-m text-coolgray-60">{emptyText}</p>}
      <ul className="tabular-nums">
        {options.map(({ id, detail }) => (
          <li key={id} className="border-b border-coolgray-10">
            <button
              type="button"
              onClick={() => onSelect(id)}
              className="flex min-h-14 w-full cursor-pointer items-center justify-between px-1 font-semibold hover:bg-primary-30"
            >
              {semesterLabel(id)}
              <span className="text-sm font-normal text-coolgray-60">{detail}</span>
            </button>
          </li>
        ))}
      </ul>
    </RoadmapSheet>
  );
}
