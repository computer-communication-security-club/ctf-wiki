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
        Header: './src/components/Header.astro',
        PageTitle: './src/components/PageTitle.astro',
        Pagination: './src/components/Pagination.astro',
      },
      lastUpdated: true,
      // Ангиллын tab + зөвхөн одоогийн ангиллын sidebar (src/routeData.js).
      routeMiddleware: './src/routeData.js',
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
        // Эхлэл: нүүр хуудас болон ангилалд хамаарахгүй хуудсууд (docs.qbee.io-ийн "Getting Started" шиг).
        { label: 'Эхлэл', items: [
          { label: 'Нүүр', slug: 'index' },
          { label: 'Нэр томъёо', slug: 'glossary' },
        ]},
        { label: 'Pwn', items: [
          { label: 'Userland', items: [
            { label: 'Stack', items: [
              { label: 'ret2text', slug: 'pwn/userland/ret2text' },
              { label: 'ret2shellcode', slug: 'pwn/userland/ret2shellcode' },
              ...(hideExperimental ? [] : [
                { label: 'ret2libc', slug: 'pwn/userland/ret2libc' },
                { label: 'ROP (ret2syscall)', slug: 'pwn/userland/ret2syscall' },
              ]),
              { label: 'Format string', slug: 'pwn/userland/format-string' },
              ...(hideExperimental ? [] : [
                { label: 'Canary bypass', slug: 'pwn/userland/canary-bypass' },
                { label: 'PIE bypass', slug: 'pwn/userland/pie-bypass' },
                { label: 'Stack pivot', slug: 'pwn/userland/stack-pivot' },
                { label: 'ret2csu', slug: 'pwn/userland/ret2csu' },
                { label: 'SROP', slug: 'pwn/userland/srop' },
                { label: 'ret2dlresolve', slug: 'pwn/userland/ret2dlresolve' },
                { label: 'seccomp ба ORW', slug: 'pwn/userland/seccomp-orw' },
              ]),
            ]},
            { label: 'Heap', items: [
              ...(hideExperimental ? [] : [
                { label: 'Heap overflow', slug: 'pwn/userland/heap-overflow' },
                { label: 'Use-after-free', slug: 'pwn/userland/use-after-free' },
                { label: 'Double free', slug: 'pwn/userland/double-free' },
              ]),
              { label: 'tcache poisoning', slug: 'pwn/userland/tcache-poison' },
              ...(hideExperimental ? [] : [
                { label: 'Unsorted bin leak', slug: 'pwn/userland/unsorted-bin-leak' },
                { label: 'Safe-linking bypass', slug: 'pwn/userland/safe-linking' },
                // FSOP (онол) sidebar-т байхгүй; House of Apple 2-оос холбоосоор хүрнэ.
                { label: 'House of Apple 2', slug: 'pwn/userland/house-of-apple-2' },
              ]),
            ]},
          ]},
          ...(hideExperimental ? [] : [
            { label: 'Kernel', items: [
              { label: 'Stack', items: [
                { label: 'ret2usr', slug: 'pwn/kernel/ret2usr' },
                { label: 'Kernel ROP', slug: 'pwn/kernel/kernel-rop' },
                { label: 'KASLR ба canary', slug: 'pwn/kernel/kaslr-canary' },
                { label: 'modprobe_path', slug: 'pwn/kernel/modprobe-path' },
              ]},
              { label: 'Heap', items: [
                { label: 'Kernel UAF', slug: 'pwn/kernel/kernel-uaf' },
                { label: 'msg_msg ба pipe_buffer', slug: 'pwn/kernel/msg-msg' },
                { label: 'Double fetch', slug: 'pwn/kernel/double-fetch' },
              ]},
              { label: 'Container', items: [
                { label: 'Container escape', slug: 'pwn/kernel/container-escape' },
              ]},
            ]},
            { label: 'Hypervisor', items: [
              { label: 'VM escape', slug: 'pwn/hypervisor/vm-escape' },
            ]},
          ]),
        ]},
        // Web, Crypto, Reverse, Forensics, Attack-Defense: production-д харагдана. Хуудсууд одоогоор
        // хоосон stub (pagefind: false) тул агуулга нэмэгдэх хүртэл хайлтад орохгүй.
        { label: 'Web', items: [
          { label: 'Server-side', items: [
              { label: "SQL injection", slug: 'web/server-side/sqli' },
              { label: "Command injection", slug: 'web/server-side/command-injection' },
              { label: "Path traversal ба LFI", slug: 'web/server-side/path-traversal' },
              { label: "SSTI", slug: 'web/server-side/ssti' },
              { label: "SSRF", slug: 'web/server-side/ssrf' },
              { label: "XXE", slug: 'web/server-side/xxe' },
              { label: "Insecure deserialization", slug: 'web/server-side/deserialization' },
              { label: "File upload", slug: 'web/server-side/file-upload' },
          ]},
          { label: 'Client-side', items: [
              { label: "XSS", slug: 'web/client-side/xss' },
              { label: "CSRF", slug: 'web/client-side/csrf' },
          ]},
          { label: 'Auth', items: [
              { label: "JWT", slug: 'web/auth/jwt' },
              { label: "IDOR ба access control", slug: 'web/auth/idor' },
          ]},
        ]},
        { label: 'Crypto', items: [
          { label: 'Classical', items: [
              { label: "Сонгодог шифр", slug: 'crypto/classical/classical-ciphers' },
              { label: "XOR", slug: 'crypto/classical/xor' },
          ]},
          { label: 'RSA', items: [
              { label: "RSA-ийн үндэс", slug: 'crypto/rsa/rsa-basics' },
              { label: "Жижиг e", slug: 'crypto/rsa/rsa-small-e' },
              { label: "Common modulus", slug: 'crypto/rsa/rsa-common-modulus' },
              { label: "Wiener attack", slug: 'crypto/rsa/rsa-wiener' },
              { label: "n-ийг задлах", slug: 'crypto/rsa/rsa-factoring' },
          ]},
          { label: 'Symmetric', items: [
              { label: "ECB oracle", slug: 'crypto/symmetric/ecb-oracle' },
              { label: "CBC bit flipping", slug: 'crypto/symmetric/cbc-bit-flipping' },
              { label: "Padding oracle", slug: 'crypto/symmetric/padding-oracle' },
          ]},
          { label: 'Hash', items: [
              { label: "Hash length extension", slug: 'crypto/hash/length-extension' },
          ]},
        ]},
        { label: 'Reverse', items: [
          { label: 'Basics', items: [
              { label: "Static analysis", slug: 'reverse/basics/static-analysis' },
              { label: "Dynamic analysis", slug: 'reverse/basics/dynamic-analysis' },
          ]},
          { label: 'Techniques', items: [
              { label: "Anti-debugging", slug: 'reverse/techniques/anti-debug' },
              { label: "Obfuscation", slug: 'reverse/techniques/obfuscation' },
              { label: "VM crackme", slug: 'reverse/techniques/vm-crackme' },
          ]},
          { label: 'Platforms', items: [
              { label: "Python bytecode", slug: 'reverse/platforms/python-bytecode' },
              { label: "Java ба .NET", slug: 'reverse/platforms/jvm-dotnet' },
              { label: "Android APK", slug: 'reverse/platforms/android-apk' },
          ]},
        ]},
        { label: 'Forensics', items: [
          { label: 'File', items: [
              { label: "File carving", slug: 'forensics/file/file-carving' },
              { label: "Steganography", slug: 'forensics/file/steganography' },
          ]},
          { label: 'Network', items: [
              { label: "PCAP analysis", slug: 'forensics/network/pcap-analysis' },
          ]},
          { label: 'Memory', items: [
              { label: "Memory forensics", slug: 'forensics/memory/memory-forensics' },
          ]},
          { label: 'Disk', items: [
              { label: "Disk image", slug: 'forensics/disk/disk-image' },
          ]},
        ]},
        { label: 'Attack-Defense', items: [
          { label: 'Basics', items: [
              { label: "Attack-Defense гэж юу вэ", slug: 'attack-defense/basics/overview' },
              { label: "Бэлтгэл", slug: 'attack-defense/basics/preparation' },
          ]},
          { label: 'Defense', items: [
              { label: "Service patching", slug: 'attack-defense/defense/service-patching' },
              { label: "Traffic monitoring", slug: 'attack-defense/defense/traffic-monitoring' },
              { label: "Backup ба restore", slug: 'attack-defense/defense/backup-restore' },
          ]},
          { label: 'Attack', items: [
              { label: "Exploit automation", slug: 'attack-defense/attack/exploit-automation' },
              { label: "Flag submission", slug: 'attack-defense/attack/flag-submission' },
          ]},
        ]},
      ],
    }),
  ],
});