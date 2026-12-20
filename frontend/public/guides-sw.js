// App launch and dashboard failures fall back to public text only.
// Never cache a network response or a URL supplied by the visitor.
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    request.mode !== "navigate" ||
    url.origin !== self.location.origin ||
    !["/", "/dashboard", "/home-farming"].includes(url.pathname) ||
    url.searchParams.has("code") ||
    url.searchParams.has("error")
  )
    return;
  event.respondWith(
    fetch(request).catch(async () => {
      const reader = await caches.open("samarth-public-guides-v1");
      const plant =
        url.pathname === "/home-farming" && url.searchParams.get("plant");
      const match =
        plant &&
        /^[a-z]+$/.test(plant) &&
        (await reader.match("/offline-reader/" + plant));
      return (
        match ||
        (await reader.match("/offline-reader/index")) ||
        Response.error()
      );
    }),
  );
});

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      const reader = await caches
        .match("/offline-reader/index")
        .catch(() => null);
      const message = reader?.headers.get("X-Samarth-Reminder");
      await self.registration.showNotification("Samarth AI", {
        body: message
          ? decodeURIComponent(message)
          : "Farm tasks or application reminders are due.",
        icon: "/samarth-192.png",
        tag: "samarth-farm",
      });
    })(),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/dashboard#notifications"));
});
