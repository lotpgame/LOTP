// Service worker — PWA yüklenebilirliği için fetch handler şart (çevrimdışı önbellek YOK; oyun sunucu-tabanlı) + telefon bildirimleri.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {
  // Pass-through: isteği tarayıcıya bırak (respondWith çağırmıyoruz).
});

// Bildirim: metni sunucu oyuncunun dilinde yollar (src/server/pushService.ts).
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    /* bozuk içerik: yine de bir bildirim göstermek zorunlu (iPhone göstermeyeni abonelikten çıkarır) */
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Legends of the Piste", {
      body: data.body || "",
      tag: data.tag,
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      data: { url: data.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Yalnız oyunun kendi sayfaları açılır.
  const wanted = new URL((event.notification.data && event.notification.data.url) || "/kariyer", self.location.origin);
  const url = wanted.origin === self.location.origin ? wanted.href : self.location.origin;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (windows) => {
      const open = windows[0];
      if (!open) return self.clients.openWindow(url);
      await open.focus();
      return open.navigate(url).catch(() => self.clients.openWindow(url));
    }),
  );
});
