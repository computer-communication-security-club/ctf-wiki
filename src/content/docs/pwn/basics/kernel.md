---
title: Kernel-ийн үндэс
description: Ring 0 ба ring 3, kernel рүү орох зам (syscall, ioctl), cred бүтэц, userland руу буцах iretq, kernel-ийн хамгаалалтууд — kernel pwn эхлэхээс өмнө мэдэх зүйлс.
pagefind: false
---

Userland pwn-д бид нэг **процессыг** эвдэж түүний эрхээр shell авдаг. **Kernel pwn**-д харин үйлдлийн системийн
цөм (**kernel**) доторх алдааг ашиглаж, ямар ч процессыг **root** болгоно. Энэ хуудас kernel бодлого
([ret2usr](../../kernel/ret2usr/) гэх мэт) эхлэхээс өмнө мэдэх ёстой ойлголтуудыг тайлбарлана.

:::caution[Туршилтын хуудас]
Kernel сэдэв туршилтын шатандаа байгаа: энэ хуудас хайлтад орохгүй, агуулга нь өөрчлөгдөж болно.
:::

## Ring 0 ба ring 3

x86-64 CPU нь кодыг эрхийн **түвшинд** (ring) ажиллуулдаг:

| Түвшин | Хэн | Юу хийж чадах |
|--------|-----|----------------|
| **Ring 3** (user mode) | Энгийн программ (`bash`, бидний exploit) | Зөвхөн өөрийн санах ой. Hardware, бусад процесс руу шууд хандахгүй |
| **Ring 0** (kernel mode) | Kernel, kernel модуль (драйвер) | Бүх санах ой, бүх hardware, бүх процесс |

Одоогийн түвшин нь `cs` регистрийн доод 2 бит (**CPL**): ring 3 дээр `cs = 0x33`, ring 0 дээр `cs = 0x10`.

Санах ой ч мөн хоёр хуваагдана. 64-bit Linux-д **userland** нь доод хагаст (`0x0000000000000000` –
`0x00007fffffffffff`), **kernel** нь дээд хагаст (`0xffff800000000000`-аас дээш) байрладаг. Тиймээс
`0xffffffff81…` гэх мэт хаяг харвал энэ нь kernel-ийн код.

## Kernel рүү орох зам

Userland программ kernel-ийн кодыг шууд дуудаж чадахгүй. Зөвхөн тусгай "хаалгаар" ордог:

- **Syscall** — `read`, `write`, `open` гэх мэт. `syscall` заавар CPU-г ring 0 руу шилжүүлж kernel-ийн entry код руу
  үсэрнэ ([calling convention — Syscall](../calling-convention/#syscall)).
- **Төхөөрөмжийн файл** — kernel модуль (драйвер) `/dev/<нэр>` файл үүсгэдэг. Хэрэглэгч түүнийг `open` хийгээд
  `read`, `write`, `ioctl` дуудахад kernel тэр модулийн функцийг ажиллуулна.

CTF-ийн kernel бодлогын ихэнх нь **эмзэг драйвер**: `/dev/vuln` гэх мэт төхөөрөмж, түүний `ioctl` дотор алдаа байдаг.

```c
int fd = open("/dev/vuln", O_RDWR);
ioctl(fd, CMD, &arg);      // kernel дотор драйверийн vuln_ioctl(file, CMD, &arg) ажиллана
```

Драйвер бүр `file_operations` бүтцээр аль системийн дуудлагад ямар функц ажиллахыг заадаг:

```c
static const struct file_operations vuln_fops = {
    .unlocked_ioctl = vuln_ioctl,   // ioctl() дуудагдахад
    .read           = vuln_read,    // read() дуудагдахад
};
```

### copy_from_user ба copy_to_user

Kernel хэрэглэгчийн өгсөн заагчийг шууд уншдаггүй. Оронд нь эдгээр функцээр хуулдаг:

| Функц | Чиглэл |
|-------|--------|
| `copy_from_user(dst, src, n)` | userland `src` → kernel `dst` |
| `copy_to_user(dst, src, n)` | kernel `src` → userland `dst` |

Эдгээр функц хаяг нь userland-д байгаа эсэхийг шалгадаг ч **`n` хэмжээ kernel буферт багтах эсэхийг шалгадаггүй** —
тэрийг драйвер өөрөө шалгах ёстой. Шалгаагүй бол kernel stack эсвэл heap overflow үүснэ.

## Kernel модуль

Драйверийг ихэвчлэн kernel-ийг дахин compile хийлгүйгээр **модуль** (`.ko` файл) болгон ачаалдаг:

```console
/ # insmod /vuln.ko            # модулийг ачаална (root)
/ # lsmod                      # ачаалагдсан модулиуд
/ # cat /sys/module/vuln/sections/.text   # модулийн кодын хаяг (зөвхөн root)
```

Модулийн хаягийг debug хийхэд хэрэглэнэ ([Kernel хэрэгсэл](../../tools/kernel/#gdb-ээр-холбогдох)).

## Credential: процессын эрх

Kernel процесс бүрийг `struct task_struct`-ээр, түүний эрхийг **`struct cred`**-ээр хадгалдаг:

```c
struct cred {
    ...
    kuid_t uid;    // 1000 бол энгийн хэрэглэгч, 0 бол root
    kgid_t gid;
    kuid_t euid;   // effective uid — эрх шалгахад үүнийг ашиглана
    ...
};
```

Тиймээс kernel exploit-ийн гол зорилго нь **одоогийн процессын `cred`-ийг root болгох**. Хамгийн түгээмэл арга нь
kernel дотроос дараах функцийг дуудах:

```c
commit_creds(&init_cred);   // init процессын (root) cred-ийг одоогийн процесст өгнө
```

:::note[prepare_kernel_cred(0)]
Хуучин материалд `commit_creds(prepare_kernel_cred(0))` гэж бичдэг. Linux **6.2**-оос `prepare_kernel_cred(NULL)`
нь root cred буцаахаа больсон (WARN өгөөд `NULL` буцаана) тул шинэ kernel-д `&init_cred`-ийг шууд ашиглана.
:::

Өөр нэг арга нь `cred` бүтцийн `uid`, `euid` гэх мэт талбаруудыг **санах ойд шууд 0 болгож** дарж бичих.
Энэ нь kernel heap дээр дурын хаягт бичих боломжтой үед хэрэглэгдэнэ.

## Userland руу буцах

Kernel дотор root болсны дараа userland руу **буцаж** shell нээх хэрэгтэй. Kernel-ийн stack эвдэрсэн тул ердийн
замаар буцахгүй — өөрсдөө **`swapgs; iretq`** хийнэ:

- **`swapgs`** — kernel ба user-ийн `gs` суурь хаягийг солино. Syscall-аар орохдоо kernel `swapgs` хийсэн тул
  буцахдаа дахин хийх ёстой.
- **`iretq`** — stack-аас 5 утга авч ring 3 руу буцна:

```
rsp+0x00  RIP      ← userland-д үргэлжлэх хаяг (жишээ нь shell нээх функц)
rsp+0x08  CS       ← 0x33 (ring 3)
rsp+0x10  RFLAGS
rsp+0x18  RSP      ← userland stack
rsp+0x20  SS       ← 0x2b
```

Эдгээр утгыг exploit **overflow-оос өмнө** хадгалдаг (`save_state()`):

```c
uint64_t user_cs, user_ss, user_rsp, user_rflags;

static void save_state(void) {
    __asm__ __volatile__(
        "movq %%cs,  %0\n"
        "movq %%ss,  %1\n"
        "movq %%rsp, %2\n"
        "pushfq\n\t popq %3\n"
        : "=r"(user_cs), "=r"(user_ss), "=r"(user_rsp), "=r"(user_rflags)
        :: "memory");
}
```

## Kernel-ийн хамгаалалтууд

Userland-ийн [хамгаалалтууд](../protections/)-тай адил kernel-д ч exploit-ийг хэцүү болгох хамгаалалтууд бий:

| Хамгаалалт | Юуг хориглодог | Унтраах (`-append` / QEMU) |
|------------|----------------|-----------------------------|
| **KASLR** | Kernel-ийн хаягийг таах (boot бүрт base санамсаргүй) | `nokaslr` |
| **SMEP** | Ring 0-д **userland код** ажиллуулах (ret2usr) | `nosmep` эсвэл SMEP-гүй CPU (`-cpu qemu64`) |
| **SMAP** | Ring 0-д **userland өгөгдөл** унших/бичих | `nosmap` эсвэл SMAP-гүй CPU |
| **KPTI** | Kernel-ийн page table-ийг userland-аас тусгаарлана (Meltdown-ийн эсрэг) | `nopti` |
| **Stack canary** | Kernel stack overflow-оор return address дарахыг барина | `CONFIG_STACKPROTECTOR` (compile үед) |
| **kptr_restrict** | Root биш хэрэглэгчид `/proc/kallsyms` дахь хаягийг `0` болгож харуулна | `/proc/sys/kernel/kptr_restrict` |
| **dmesg_restrict** | Root биш хэрэглэгч `dmesg` унших | `/proc/sys/kernel/dmesg_restrict` |

SMEP, SMAP нь `CR4` регистрийн **20**, **21**-р бит. Kernel ROP-оор `CR4`-ийг өөрчилж унтраах арга хуучин kernel-д
ажилладаг байсан ч орчин үеийн kernel эдгээр битийг "pin" хийдэг тул ажиллахгүй.

### Бодлогын хамгаалалтыг шалгах

Kernel бодлогод `checksec` байхгүй. Оронд нь **`run.sh`**-ийг уншина:

```sh
qemu-system-x86_64 \
  -kernel bzImage -initrd rootfs.cpio.gz \
  -append "console=ttyS0 nokaslr nopti quiet oops=panic panic=-1" \
  -cpu qemu64 ...
```

- `-append` дотор `nokaslr`, `nopti`, `nosmep`, `nosmap` байвал тэр хамгаалалт **унтраастай**.
- `-cpu qemu64` нь SMEP, SMAP-гүй. `-cpu qemu64,+smep,+smap` эсвэл `-cpu host` бол асаалттай байж магадгүй.
- `oops=panic` — kernel алдаа (Oops) гарвал шууд panic болно, тиймээс exploit алдвал VM унтарна.

VM дотроос ч шалгаж болно:

```console
/ $ grep -o -w -E 'smep|smap' /proc/cpuinfo | sort -u      # CPU дэмжиж байгаа эсэх
/ $ cat /sys/devices/system/cpu/vulnerabilities/meltdown    # "Mitigation: PTI" бол KPTI асаалттай
/ $ cat /proc/sys/kernel/kptr_restrict
```

## Oops: kernel уналт

Kernel алдаатай хаяг руу үсрэх эсвэл буруу санах ой унших үед **Oops** мэдээлэл хэвлэнэ. Энэ нь userland-ийн
`Segmentation fault`-тай адил боловч илүү их мэдээлэлтэй: `RIP`, регистрүүд, call trace. Exploit бичихдээ
Oops-ийн `RIP:` мөрийг харж return address-ийг амжилттай дарсан эсэхийг шалгадаг
([cyclic арга](../../kernel/ret2usr/#3-offset-олох)).

## Товч дүгнэлт

- Kernel pwn = ring 0 дахь алдааг ашиглаж процессыг **root** болгох.
- Ихэвчлэн **эмзэг драйвер** (`/dev/...`-ийн `ioctl`) дотор алдаа байна.
- Root болох: `commit_creds(&init_cred)` эсвэл `cred`-ийг шууд дарах.
- Буцах: `swapgs; iretq` (KPTI асаалттай бол тусгай trampoline).
- Хамгаалалтыг `run.sh`-ийн `-append`, `-cpu`-ээс уншина.

## Эх сурвалж

- [Linux kernel — Credentials in Linux](https://www.kernel.org/doc/html/latest/security/credentials.html)
- [Linux kernel — Page Table Isolation](https://www.kernel.org/doc/html/latest/arch/x86/pti.html)
- [pawnyable.cafe — Linux Kernel](https://pawnyable.cafe/linux-kernel/)
- [lkmidas — Learning Linux kernel exploitation](https://lkmidas.github.io/posts/20210123-linux-kernel-pwn-part-1/)
