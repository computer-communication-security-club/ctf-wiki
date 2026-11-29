import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

// docs.qbee.io шиг: дээд ангиллууд (Pwn, Web, Crypto, ...) header-ийн tab болж, зүүн sidebar
// зөвхөн одоогийн ангиллын модыг харуулна. Ангиллыг URL-ийн эхний хэсгээр (/pwn/...) тодорхойлно,
// тиймээс sidebar-т байхгүй pwn/basics/*, pwn/tools/* хуудсууд ч Pwn-ийн sidebar-тай харагдана.

/** Бүлгийн доторх эхний link (tab дарахад очих хуудас). */
function firstLink(entry) {
  if (entry.type === 'link') return entry;
  for (const child of entry.entries) {
    const link = firstLink(child);
    if (link) return link;
  }
  return undefined;
}

const segment = (href) => href.split('/').filter(Boolean)[0] ?? '';

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const current = segment(context.url.pathname);

  const tabs = route.sidebar
    .filter((entry) => entry.type === 'group')
    .map((group) => {
      const link = firstLink(group);
      return link && { label: group.label, href: link.href, prefix: segment(link.href), group };
    })
    .filter(Boolean);

  context.locals.categoryTabs = tabs.map(({ label, href, prefix }) => ({
    label,
    href,
    isCurrent: prefix === current,
  }));

  const active = tabs.find((tab) => tab.prefix === current);
  if (!active) return; // нүүр хуудас гэх мэт: бүх модыг хэвээр харуулна

  route.sidebar = active.group.entries;

  // Өмнөх/дараагийн хуудас өөр ангилал руу үсрэхгүй.
  for (const key of ['prev', 'next']) {
    const link = route.pagination[key];
    if (link && segment(link.href) !== current) route.pagination[key] = undefined;
  }
});
