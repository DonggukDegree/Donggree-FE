/** [올해의 어워즈] 사진, 쿼리, 해시를 제외한 시작 페이지 초대 문구 */
import { invitationUrl } from '@/utils/share/campaign';

export function awardShareText(origin: string, method: 'link' | 'sns' = 'link') {
  const url = invitationUrl(origin, 'awards', method);
  return ['🏆 2026 올해의 어워즈', '올해를 딱 6장의 사진으로 남긴다면?', '🔗 같이 만들기 ' + url].join('\n');
}

export { copyInvitation as copyAwardLink, selectInvitation } from '@/utils/share/poster';
