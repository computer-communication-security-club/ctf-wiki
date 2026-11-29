import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightThemeBlack from 'starlight-theme-black';

// ```ansi блокуудын өнгө: theme-ийн анхны terminal өнгөнүүдийн зарим нь (light дээр шар/цэнхэр,
// dark дээр саарал) дэвсгэртэйгээ хэт ойр тул уншигдахгүй байсан. Бүгд ≥4.5:1 contrast-тай.
const ansiColors = {
  dark: {
    Black: '#7f8796', Red: '#ff7373', Green: '#4ade80', Yellow: '#facc15',
    Blue: '#82aaff', Magenta: '#d68cf0', Cyan: '#22d3ee', White: '#d6deeb',
    BrightBlack: '#8f97a8', BrightRed: '#ff8f8f', BrightGreen: '#86efac', BrightYellow: '#fde047',
    BrightBlue: '#a5c3ff', BrightMagenta: '#e5a8f7', BrightCyan: '#67e8f9', BrightWhite: '#ffffff',
  },
  light: {
    Black: '#403f53', Red: '#c41a1a', Green: '#16794a', Yellow: '#8a5a00',
    Blue: '#1d5bbf', Magenta: '#a3237a', Cyan: '#00707a', White: '#5f636f',
    BrightBlack: '#666b78', BrightRed: '#b3261e', BrightGreen: '#1b6e3c', BrightYellow: '#7a5200',
    BrightBlue: '#2450a8', BrightMagenta: '#8f2a8f', BrightCyan: '#0f6670', BrightWhite: '#2b2b3a',
  },
};

// Туршилтын сэдвүүдийг (Kernel, Hypervisor) зөвхөн local dev дээр харуулна; production build
// (`astro build`)-д sidebar-аас нууна. (Хуудас өөрөө build хэвээр тул URL-аар нээгдэнэ.)
const hideExperimental = process.argv.includes('build');

// starlight-theme-black-ийн mobile цэс зөвхөн нэг түвшин харуулдаг тул (Pwn > Userland > Stack
// хоосон гарна) түүний `./MobileNav.astro` import-ыг өөрийн рекурсив хувилбараар солино.
// Theme-ийг шинэчилсний дараа mobile цэс ажиллаж байгааг шалгаарай.
const mobileNavOverride = {
  name: 'ctf-wiki:mobile-nav-override',
  enforce: 'pre',
  resolveId(source, importer) {
    if (source === './MobileNav.astro' && importer?.includes('starlight-theme-black')) {
      return fileURLToPath(new URL('./src/components/MobileNav.astro', import.meta.url));
    }
  },
};

export default defineConfig({
  site: 'https://ctf-wiki.sict-ccs.club',
  vite: { plugins: [mobileNavOverride] },
  integrations: [
    starlight({
      title: 'CTF Wiki',
      favicon: '/favicon.ico',
      // Theme-ийн PageTitle, Pagination-ыг docs.qbee.io загварын өөрийн хувилбараар солино.
      components: {
        PageTitle: './src/components/PageTitle.astro',
        Pagination: './src/components/Pagination.astro',
      },
      lastUpdated: true,
      plugins: [starlightThemeBlack({ docs: { showMarkdownActions: false }, sidebar: { useDropdowns: true } })],
      customCss: ['./src/styles/custom.css'],
      expressiveCode: {
        // terminal блокуудын дээрх 3 цэгтэй title bar-ыг арилгана
        defaultProps: {
          overridesByLang: {
            'ansi,console,sh,bash,shell,shellsession,powershell': { frame: 'code' },
          },
        },
        customizeTheme(theme) {
          for (const [name, color] of Object.entries(ansiColors[theme.type])) {
            theme.colors[`terminal.ansi${name}`] = color;
          }
        },
      },
      defaultLocale: 'root',
      locales: { root: { label: 'Монгол', lang: 'mn' } },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/computer-communication-security-club/ctf-wiki' }],
      sidebar: [
        // Ангилал (Pwn, Web, Crypto) > сэдэв (Userland) > дэд сэдэв (Stack, Heap). Илүү гүн бүү үүрлэ.
        // pwn/basics/*, pwn/tools/* sidebar-т байхгүй; бусад хуудаснаас холбоосоор хүрнэ.
        { label: 'Pwn', items: [
          { label: 'Userland', items: [
            { label: 'Stack', items: [
              { label: 'ret2text', slug: 'pwn/userland/ret2text' },
              { label: 'ret2shellcode', slug: 'pwn/userland/ret2shellcode' },
              { label: 'Format string', slug: 'pwn/userland/format-string' },
            ]},
            { label: 'Heap', items: [
              { label: 'tcache poisoning', slug: 'pwn/userland/tcache-poison' },
              ...(hideExperimental ? [] : [
                { label: 'FSOP', slug: 'pwn/userland/fsop' },
                { label: 'House of Apple 2', slug: 'pwn/userland/house-of-apple-2' },
              ]),
            ]},
          ]},
          ...(hideExperimental ? [] : [
            { label: 'Kernel', items: [
              { label: 'ret2usr', slug: 'pwn/kernel/ret2usr' },
              { label: 'Kernel ROP', slug: 'pwn/kernel/kernel-rop' },
            ]},
            { label: 'Hypervisor', items: [
              { label: 'VM escape', slug: 'pwn/hypervisor/vm-escape' },
            ]},
          ]),
        ]},
        // Web, Crypto гэх мэт ангиллыг Pwn-тэй зэрэгцүүлж энд нэмнэ.
      ],
    }),
  ],
});