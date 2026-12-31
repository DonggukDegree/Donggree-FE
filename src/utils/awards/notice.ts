/** [올해의 어워즈] 페이지 테마와 관계없이 흰 바탕에 검은 글씨로 안내한다. */
import { toast } from 'sonner';

export function awardToast(message: string) {
  toast(message, {
    id: 'awards-notice',
    style: { background: '#fff', color: '#000', border: 'none' },
  });
}
