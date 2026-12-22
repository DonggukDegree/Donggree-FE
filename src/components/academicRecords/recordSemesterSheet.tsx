/** [학업 정보 > 새 디자인] 학기 이름을 정하는 시트. 새 학기를 넣거나 있는 학기의 이름을 바꾸고 지운다. */
import { useState } from 'react';

import Button from '@/components/common/inputs/button';
import TextField from '@/components/common/inputs/textField';
import RoadmapSheet from '@/components/roadmap/roadmapSheet';

interface IRecordSemesterSheetProps {
  name?: string; // 없으면 새 학기
  usedNames: string[];
  onSave: (name: string) => void;
  onRemove?: () => void;
  onClose: () => void;
}

export default function RecordSemesterSheet({
  name = '',
  usedNames,
  onSave,
  onRemove,
  onClose,
}: IRecordSemesterSheetProps) {
  const [value, setValue] = useState(name);
  const trimmed = value.trim();
  const isUsed = trimmed !== name && usedNames.includes(trimmed);
  const isValid = trimmed !== '' && !isUsed;

  return (
    <RoadmapSheet
      title={name ? '학기 수정' : '학기 추가'}
      onClose={onClose}
      footer={
        <>
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="min-h-12 shrink-0 cursor-pointer rounded-xl border border-coolgray-20 px-5 text-button-s text-alert"
            >
              학기 삭제
            </button>
          )}
          <Button className="flex-1" variant={isValid ? 'primary' : 'disabled'} onClick={() => onSave(trimmed)}>
            {name ? '완료' : '다음'}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isValid) onSave(trimmed);
        }}
      >
        <label htmlFor="record-semester" className="mb-1.5 block text-body-s text-coolgray-60">
          학기 이름
        </label>
        <TextField
          id="record-semester"
          className="w-full"
          autoComplete="off"
          placeholder="예: 2026-2"
          value={value}
          error={isUsed ? '이미 있는 학기예요.' : undefined}
          onChange={(event) => setValue(event.target.value)}
        />
      </form>
    </RoadmapSheet>
  );
}
