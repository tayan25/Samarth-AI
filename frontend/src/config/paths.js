// Only bookmarks from the pre-React site need these aliases.
export const legacyPaths = {
  "/index.html": "/",
  "/samarthAI.html": "/dashboard",
  "/weather-test.html": "/weather-test",
  "/pages/business-chat.html": "/business-chat",
  "/pages/call-support.html": "/call-support",
  "/pages/government-schemes.html": "/government-schemes",
  "/pages/loan-support.html": "/loan-support",
  "/pages/login.html": "/login",
  "/pages/partnerships.html": "/partnerships",
  "/pages/premium.html": "/premium",
  "/pages/profile-setup.html": "/profile-setup",
  "/pages/profile.html": "/profile",
  "/pages/revenue.html": "/revenue",
  "/pages/start-business.html": "/start-business",
};

export function legacyRedirect({ pathname, search, hash }) {
  const oldPath = pathname.replace(/^\/frontend(?=\/|$)/, "");
  const path =
    legacyPaths[oldPath] || (oldPath === "/" || oldPath === "" ? "/" : null);
  return path && path !== pathname ? path + search + hash : null;
}
