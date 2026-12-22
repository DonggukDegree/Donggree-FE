/** [마이페이지] 화면 모드 선택: 시스템 설정, 라이트, 다크 */
import { FEATURES } from '@/constants/features';
import { useThemeStore } from '@/stores/themeStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { THEME_MODES, type TThemeMode } from '@/utils/theme';

const LABELS: Record<TThemeMode, string> = { system: '시스템 설정', light: '라이트', dark: '다크' };

export default function ThemeSetting() {
  const { mode, setMode } = useThemeStore();
  if (!FEATURES.REDESIGN) return null;
  return (
    <fieldset className="surface w-full p-5">
      <legend className="sr-only">화면 모드</legend>
      <p aria-hidden="true" className="mb-3 text-heading-6 text-coolgray-90">
        화면 모드
      </p>
      <div className="flex rounded-[22px] bg-coolgray-10 p-1">
        {THEME_MODES.map((value) => (
          <label
            key={value}
            className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-[18px] text-[15px] font-semibold has-focus-visible:outline-3 has-focus-visible:outline-primary-60 ${
              mode === value ? 'bg-white text-primary-90 shadow-sm' : 'text-coolgray-60'
            }`}
          >
            <input
              type="radio"
              name="theme"
              value={value}
              checked={mode === value}
              onChange={() => {
                trackEvent('theme_change', { theme_mode: value });
                setMode(value);
              }}
              className="sr-only"
            />
            {LABELS[value]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
