---
title: Kernel pwn хэрэгсэл
description: QEMU-ийн тохиргоо, rootfs задлах ба буцааж багцлах, vmlinux гаргах, gdb-ээр kernel debug хийх, exploit compile хийж VM руу дамжуулах.
pagefind: false
---

Kernel бодлого нь ихэвчлэн гурван файлтай ирдэг: **`bzImage`** (kernel), **`rootfs.cpio.gz`** (initramfs — жижиг file
system) ба тэдгээрийг QEMU-д ачаалах **`run.sh`**. Энэ хуудас тэдгээртэй ажиллах хэрэгслүүдийг тайлбарлана.
Ойлголтын хувьд [Kernel-ийн үндэс](../../basics/kernel/)-ийг эхэлж уншаарай.

:::caution[Туршилтын хуудас]
Kernel сэдэв туршилтын шатандаа байгаа: энэ хуудас хайлтад орохгүй, агуулга нь өөрчлөгдөж болно.
:::

Хэрэгтэй багцууд (Ubuntu):

```console
$ sudo apt install qemu-system-x86 cpio musl-tools gdb
$ pipx install git+https://github.com/marin-m/vmlinux-to-elf
```

## QEMU-ийн тохиргоо

Жишээ нь [ret2usr](../../kernel/ret2usr/)-ийн `run.sh`:

```sh
qemu-system-x86_64 \
  -kernel bzImage -initrd rootfs.cpio.gz \
  -append "console=ttyS0 nokaslr nopti quiet oops=panic panic=-1" \
  -cpu qemu64 -m 256M -smp 1 \
  -nographic -no-reboot -monitor none
```

| Сонголт | Утга |
|---------|------|
| `-kernel bzImage` | Ачаалах kernel |
| `-initrd rootfs.cpio.gz` | Санах ойд ачаалагдах file system (initramfs) |
| `-append "…"` | Kernel-ийн командын мөр. `nokaslr`, `nopti`, `nosmep`, `nosmap` нь хамгаалалт унтраана |
| `-cpu qemu64` | Эмуляц хийх CPU. `qemu64` нь SMEP, SMAP-гүй. `+smep,+smap` нэмбэл асна |
| `-m 256M -smp 1` | Санах ой, CPU-ийн тоо. `-smp 1` нь race condition-гүй, тогтвортой орчин өгнө |
| `-nographic` | Цонхгүй, serial console-ийг terminal руу холбоно (`console=ttyS0`-тэй хамт) |
| `-no-reboot` | Panic болоход дахин ачаалахын оронд QEMU-г хаана |
| `-monitor none` | QEMU monitor-ийг хаана. Үгүй бол `Ctrl-A C`-ээр monitor руу орж VM-ийг удирдах боломжтой |
| `-s` | `localhost:1234` дээр **gdb server** нээнэ |
| `-S` | CPU-г зогсоосон хэвээр эхлүүлнэ — gdb холбогдож `continue` хийтэл хүлээнэ |
| `-enable-kvm` | Hardware виртуалчлал (хурдан). Байхгүй бол QEMU TCG (software) горимд ажиллана |

QEMU-ээс гарах: `Ctrl-A` дараад `X`.

## rootfs задлах ба багцлах

`rootfs.cpio.gz` нь gzip-ээр шахсан **cpio** архив. Задалбал доторх `init` скрипт, драйвер (`.ko`), flag-ийг харж
болно:

```console
$ mkdir rootfs && cd rootfs
$ gzip -dc ../rootfs.cpio.gz | cpio -idm --quiet
$ cat init                 # boot хийхэд юу ажиллахыг харна
```

Өөрчилсний дараа буцааж багцлах (**`-H newc`** формат заавал):

```console
$ find . | cpio -o -H newc --quiet | gzip > ../rootfs-debug.cpio.gz
```

Ганц файл гаргахад задлах шаардлагагүй:

```console
$ gzip -dc rootfs.cpio.gz | cpio -i --quiet vuln.ko
```

### Debug-д root shell авах

`init` нь ихэвчлэн shell-ийг `setuidgid 1000`-аар (эрхгүй) нээдэг. Debug хийхэд **root** shell хэрэгтэй:
`/proc/kallsyms`, `/sys/module/*/sections/*` зэрэг нь зөвхөн root-д жинхэнэ хаягийг харуулдаг. Задалсан `init`-д
`1000`-ийг `0` болгоод багцлана:

```console
$ sed -i 's/setuidgid 1000/setuidgid 0/' init
$ find . | cpio -o -H newc --quiet | gzip > ../rootfs-debug.cpio.gz
```

Дараа нь `run.sh`-ийн `-initrd`-ийг `rootfs-debug.cpio.gz` болгож ачаална. Энэ нь зөвхөн **local debug**-д —
exploit эцэст нь анхны rootfs дээр uid 1000-аар ажиллах ёстой.

## vmlinux гаргах

`bzImage` нь **шахсан** kernel тул gdb шууд уншиж чадахгүй. gdb-д ELF хэлбэрийн **`vmlinux`** хэрэгтэй:

| Хэрэгсэл | Үр дүн |
|----------|--------|
| [`extract-vmlinux`](https://github.com/torvalds/linux/blob/master/scripts/extract-vmlinux) | Зөвхөн задална, **symbol-гүй** |
| [`vmlinux-to-elf`](https://github.com/marin-m/vmlinux-to-elf) | Kernel доторх `kallsyms` хүснэгтээс **symbol-уудыг сэргээнэ** |

`vmlinux-to-elf`-ийг ашиглах нь илүү тохиромжтой — функцийн нэрээр breakpoint тавьж, хаяг хайж болно:

```console
$ vmlinux-to-elf bzImage vmlinux
$ nm vmlinux | grep -w commit_creds         # kernel symbol-ийн хаяг
```

KASLR асаалттай үед энэ хаяг нь boot бүрт **шилжинэ** — `nm`-ийн утга нь зөвхөн base-аас хэр зайтай
(offset) байгааг харуулна.

## gdb-ээр холбогдох

QEMU-г `-s` (шаардлагатай бол `-S`)-тэй ачаалаад, өөр terminal-аас:

```console
$ gdb vmlinux
(gdb) target remote :1234
```

Kernel модулийн symbol-ийг ачаалахын тулд түүний `.text` хаяг хэрэгтэй. VM доторх **root** shell-ээс:

```console
/ # cat /sys/module/vuln/sections/.text
```

Гарсан хаягаар:

```console
(gdb) add-symbol-file vuln.ko <.text хаяг>
(gdb) hbreak *<функцийн хаяг>
(gdb) continue
```

- QEMU TCG горимд `break`, `hbreak` хоёулаа ажиллана. `-enable-kvm`-тэй үед **`hbreak`** хэрэглэнэ.
- [pwndbg](../gdb/) kernel debug-д ч ажиллана, гэхдээ зарим команд (`heap` гэх мэт) зөвхөн userland-д зориулагдсан.
- `nokaslr` үед модуль ихэвчлэн `0xffffffffa0000000` орчимд ачаалагддаг.

## Exploit compile хийх

Kernel бодлогын rootfs-д compiler, libc байдаггүй тул exploit-ийг **static** binary болгоно:

```console
$ musl-gcc -static -o exploit exploit.c     # жижиг (~50 KB)
$ gcc -static -o exploit exploit.c          # glibc — том (~900 KB)
```

`musl-gcc` нь хэмжээ жижиг тул remote руу дамжуулахад хурдан.

## VM руу exploit оруулах

**Local** — exploit-ийг rootfs-д хуулж дахин багцална (ret2usr-ийн `./run.sh exploit` үүнийг автоматаар хийдэг):

```console
$ cp exploit rootfs/exploit
$ cd rootfs && find . | cpio -o -H newc --quiet | gzip > ../rootfs-exploit.cpio.gz
```

**Remote** — сервер shell л өгдөг тул binary-г **base64** болгоод shell рүү paste хийнэ. Дэлгэрэнгүйг
[ret2usr — Remote дээр ажиллуулах](../../kernel/ret2usr/#8-remote-дээр-ажиллуулах)-аас үзнэ.

## Товч лавлах

| Хийх зүйл | Команд |
|-----------|--------|
| rootfs задлах | `gzip -dc rootfs.cpio.gz \| cpio -idm` |
| rootfs багцлах | `find . \| cpio -o -H newc \| gzip > out.cpio.gz` |
| vmlinux гаргах | `vmlinux-to-elf bzImage vmlinux` |
| gdb server | QEMU-д `-s` (`-S` — эхэнд зогсоох) |
| gdb холбох | `gdb vmlinux` → `target remote :1234` |
| Модулийн хаяг (VM, root) | `cat /sys/module/vuln/sections/.text` |
| Модулийн symbol (gdb) | `add-symbol-file vuln.ko <.text хаяг>` |
| Exploit compile | `musl-gcc -static -o exploit exploit.c` |
| QEMU-ээс гарах | `Ctrl-A`, `X` |

## Эх сурвалж

- [QEMU — Invocation](https://www.qemu.org/docs/master/system/invocation.html)
- [QEMU — GDB usage](https://www.qemu.org/docs/master/system/gdb.html)
- [vmlinux-to-elf](https://github.com/marin-m/vmlinux-to-elf)
- [pawnyable.cafe — Linux Kernel](https://pawnyable.cafe/linux-kernel/)
