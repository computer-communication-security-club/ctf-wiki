import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

// docs.qbee.io шиг: sidebar-ийн дээд бүлгүүд (Эхлэл, Pwn, Web, ...) header-ийн tab болж, зүүн
// sidebar зөвхөн одоогийн бүлгийн модыг харуулна. Хуудас аль бүлэгт байгааг sidebar-аас олно;
// sidebar-т байхгүй хуудсыг (pwn/basics/*, pwn/tools/*) URL-ийн эхний хэсгээр (/pwn/...) олно.

/** Бүлгийн доторх эхний link (tab дарахад очих хуудас). */
function firstLink(entry) {
  if (entry.type === 'link') return entry;
  for (const child of entry.entries) {
    const link = firstLink(child);
    if (link) return link;
  }
  return undefined;
}

/** Бүлгийн бүх link-ийн href. */
function hrefs(entry, out = new Set()) {
  if (entry.type === 'link') out.add(entry.href);
  else entry.entries.forEach((child) => hrefs(child, out));
  return out;
}

const hasCurrent = (entry) =>
  entry.type === 'link' ? entry.isCurrent : entry.entries.some(hasCurrent);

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

  const active =
    tabs.find((tab) => hasCurrent(tab.group)) ?? tabs.find((tab) => tab.prefix && tab.prefix === current);

  context.locals.categoryTabs = tabs.map(({ label, href }) => ({
    label,
    href,
    isCurrent: active?.href === href,
  }));

  if (!active) return; // ямар ч бүлэгт хамаарахгүй хуудас: бүх модыг хэвээр харуулна

  route.sidebar = active.group.entries;

  // Өмнөх/дараагийн хуудас өөр ангилал руу үсрэхгүй.
  const inGroup = hrefs(active.group);
  for (const key of ['prev', 'next']) {
    const link = route.pagination[key];
    if (link && !inGroup.has(link.href)) route.pagination[key] = undefined;
  }
});
