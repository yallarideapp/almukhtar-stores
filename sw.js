// The helper behind the shop as an installed app. The build writes in which files it keeps:
//   live     the page shown without a connection, and nothing else. Products, prices, orders and
//            accounts always come from the server, so an old price is never shown.
//   preview  the whole browser-only shop and its panel, which have no server, so the installed
//            preview also opens without a connection. A photo is kept once it has been seen; one that
//            was never seen shows the shop's mark until the connection is back.
const KEEP = 'almukhtar-shop-722d340500';
const WHOLE = true;
const FILES = ["./","boot.js?v=722d340500","app.js?v=722d340500","styles.css?v=722d340500","admin/","admin/admin.js?v=722d340500","admin/admin.css?v=722d340500","assets/brand/icon-192.png","assets/brand/favicon.svg","assets/brand/logo-light.svg","assets/brand/logo.svg","assets/brand/name-light.svg","assets/brand/name.svg","assets/brand/ribbon.svg","assets/brand/word.svg","assets/cut/amber.webp","assets/cut/ball.webp","assets/cut/basket.webp","assets/cut/blender.webp","assets/cut/bottle-red.webp","assets/cut/bowls.webp","assets/cut/boxes.webp","assets/cut/cakestand.webp","assets/cut/cookware.webp","assets/cut/flask-red.webp","assets/cut/jug.webp","assets/cut/ladder.webp","assets/cut/lantern.webp","assets/cut/orchid.webp","assets/cut/plant-coral.webp","assets/cut/pots.webp","assets/cut/saute.webp","assets/cut/sofa.webp","assets/cut/tables.webp","assets/cut/tea.webp","assets/cut/thermos.webp"];
const ROOT = new URL('./', self.location).pathname;

// Straight from the web, past the browser's own memory: the page and its files must be of one build.
self.addEventListener('install', (event) => event.waitUntil(caches.open(KEEP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Other shops may live on the same address, so only this shop's older files are cleared.
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('almukhtar-shop-') && name !== KEEP) await caches.delete(name);
  await self.clients.claim();
})()));

const kept = async (request, how) => (await caches.open(KEEP)).match(request, how);
const pageFor = (path) => (!WHOLE ? 'offline' : /^admin(\/|$)/.test(path) ? 'admin/' : './');
async function photo(request) {
  const have = await kept(request);
  if (have) return have;
  let answer;
  try { answer = await fetch(request); } catch { return (await kept('assets/brand/favicon.svg')) || Response.error(); }
  if (answer.status === 200) { const copy = answer.clone(); caches.open(KEEP).then((c) => c.put(request, copy)).catch(() => {}); }
  return answer;
}
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(ROOT)) return;
  const path = url.pathname.slice(ROOT.length);
  if (!WHOLE && /^(api|admin)(\/|$)/.test(path)) return; // the server's answers, and the panel, which has its own helper
  if (request.mode === 'navigate') event.respondWith(fetch(request).catch(async () => (await kept(pageFor(path))) || Response.error()));
  else if (WHOLE && path.startsWith('assets/')) event.respondWith(photo(request));
  else if (FILES.some((f) => new URL(f, self.location).pathname === url.pathname)) event.respondWith((async () => (WHOLE && (await kept(request))) || fetch(request).catch(async () => (await kept(request, { ignoreSearch: true })) || Response.error()))());
});
