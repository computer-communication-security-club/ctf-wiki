// docs.qbee.io шиг: баруун талын TOC-д дэлгэцэн дээр харагдаж буй бүх хэсгийг тодруулна.
// Хэсэг = гарчгаас дараагийн гарчиг хүртэл. Харагдаж буй гарчгууд `data-visible` авна (цагаан текст),
// замын цэнхэр зурвасын муж нь ul дээрх --hl-top/--hl-bottom (px). CSS нь эдгээрийг transition-ээр
// зөөлөн шилжүүлж, link бүрийн --y (ul доторх байрлал)-ийн дагуу замыг будна (custom.css).
function setup() {
  const toc = document.querySelector<HTMLElement>('starlight-toc');
  const list = toc?.querySelector<HTMLElement>('nav > ul');
  if (!toc || !list) return;
  const items = [...list.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
    .filter((link) => link.hash !== '#_top')
    .map((link) => ({ link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1))) }))
    .filter((i): i is { link: HTMLAnchorElement; heading: HTMLElement } => i.heading != null);
  if (!items.length) return;
  const content = document.querySelector('.sl-markdown-content');
  toc.setAttribute('data-smooth', '');

  // Link, li бүрийн ul доторх байрлал (хэмжээ өөрчлөгдөхөд л солигдоно)
  const measure = () => {
    const base = list.getBoundingClientRect().top;
    for (const { link } of items) {
      const r = link.getBoundingClientRect();
      link.style.setProperty('--y', `${r.top - base}px`);
      const li = link.parentElement!;
      li.style.setProperty('--yb', `${li.getBoundingClientRect().bottom - base}px`);
    }
  };

  let queued = false;
  const update = () => {
    queued = false;
    const viewTop = document.querySelector('header.header')?.getBoundingClientRect().height ?? 0;
    const viewBottom = window.innerHeight;
    const contentEnd = content?.getBoundingClientRect().bottom ?? Infinity;
    const base = list.getBoundingClientRect().top;
    let first: DOMRect | undefined;
    let last: DOMRect | undefined;
    items.forEach(({ link, heading }, i) => {
      const top = heading.getBoundingClientRect().top;
      const next = items[i + 1];
      const bottom = next ? next.heading.getBoundingClientRect().top : contentEnd;
      const visible = bottom > viewTop && top < viewBottom;
      link.toggleAttribute('data-visible', visible);
      if (visible) {
        last = link.getBoundingClientRect();
        first ??= last;
      }
    });
    list.style.setProperty('--hl-top', first ? `${first.top - base}px` : '0px');
    list.style.setProperty('--hl-bottom', last ? `${last.bottom - base}px` : '0px');
  };
  const schedule = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };

  measure();
  update();
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', () => {
    measure();
    schedule();
  });
  document.fonts?.ready.then(() => {
    measure();
    schedule();
  });
}
setup();
