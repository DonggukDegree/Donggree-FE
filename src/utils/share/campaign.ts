// [연말연초 공유] 기기에서 선택한 앱은 알 수 없다. 서비스와 진입 버튼만 표시한다.
const campaigns = { awards: 'awards_2026', mandalart: 'mandalart_2027' };
type TService = keyof typeof campaigns;
type TButton = 'sns' | 'link';
export function invitationUrl(origin: string, service: TService, button: TButton) {
  const url = new URL('/' + service, origin);
  url.search = new URLSearchParams({
    utm_source: 'donggree',
    utm_medium: 'share',
    utm_campaign: campaigns[service],
    utm_content: button,
  }).toString();
  return url.href;
}
export function invitationSource(service: TService, search: string) {
  const params = new URLSearchParams(search);
  const button = params.get('utm_content');
  if (
    params.get('utm_source') !== 'donggree' ||
    params.get('utm_medium') !== 'share' ||
    params.get('utm_campaign') !== campaigns[service]
  )
    return null;
  return button === 'sns' || (service === 'awards' && button === 'link') ? button : null;
}
