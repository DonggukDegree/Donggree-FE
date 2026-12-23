/**
 * 기기 알림 전용 서비스 워커. 화면이나 응답을 저장하지 않으므로 배포한 새 화면이 늦게 보이는 일이 없다.
 * 알림 내용은 서버(WebPushClient)가 보내는 { id, topic, title, body, link }.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    // 읽을 수 없는 알림도 아래 기본 문구로 보여 준다. 아무것도 띄우지 않으면 브라우저가 구독을 끊을 수 있다.
  }
  event.waitUntil(
    self.registration.showNotification(data.title || '동그리에 새 소식이 있어요', {
      body: data.body || '',
      icon: '/app-icon-192.png',
      tag: data.id ? `notification-${data.id}` : undefined,
      data,
    }),
  );
});

// 다른 사이트 주소가 오면 홈을 연다.
const toPath = ({ link, id, topic }) => {
  const url = new URL(link || '/', self.location.origin);
  if (url.origin !== self.location.origin) return '/';
  if (id && topic) url.searchParams.set('push', `${id}-${String(topic).toLowerCase()}`);
  return url.pathname + url.search + url.hash;
};

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = toPath(event.notification.data || {});
  event.waitUntil(
    (async () => {
      const [opened] = await self.clients.matchAll({ type: 'window' });
      if (!opened) return self.clients.openWindow(path);
      opened.postMessage({ type: 'open-notification', path });
      return opened.focus();
    })(),
  );
});
