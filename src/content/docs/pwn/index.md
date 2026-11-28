---
title: Pwn
description: Binary exploitation буюу программын санах ойн алдааг ашиглан удирдлагыг нь авах чиглэлийн бүх сэдэв, бодлогын жагсаалт.
---

**Pwn** (binary exploitation) нь программын санах ойн алдааг (buffer overflow, use-after-free гэх мэт)
ашиглан түүний ажиллах урсгалыг өөрчилж, ихэвчлэн shell нээх чиглэл юм. Бодлого бүр эмзэг binary,
эх код, `docker run`-аар асаах server-тэй ирдэг.

## Userland

Энгийн программ (user space) дахь эмзэг байдал. Pwn-ийг эндээс эхлүүлээрэй. [Бүх Userland бодлого →](./userland/)

- **Stack**: [ret2text](./userland/ret2text/), [ret2shellcode](./userland/ret2shellcode/), [Format string](./userland/format-string/)
- **Heap**: [tcache poisoning](./userland/tcache-poison/)

## Суурь мэдлэг

Бодлогууд эдгээр ойлголтыг ашигладаг. Хуудас бүрийн `Юуны өмнө` хэсэг аль нь хэрэгтэйг заана.

- [Calling convention](./basics/calling-convention/): функц дуудахад аргумент, буцах утга, регистр хаана байрладаг
- [GOT ба PLT](./basics/got-plt/): dynamic linking, lazy binding
- [Heap: chunk, bins, tcache](./basics/heap/): glibc malloc-ийн дотоод бүтэц
- [Хамгаалалтууд](./basics/protections/): NX, stack canary, ASLR, PIE, RELRO ба `checksec`

## Хэрэгслүүд

- [pwntools](./tools/pwntools/): exploit бичих Python сан, `pwn template`
- [pwndbg](./tools/gdb/): gdb-ээр binary шинжлэх, debug хийх
- [pwninit](./tools/pwninit/): бодлогыг өгсөн libc/ld-тэй ажиллуулахаар тохируулах
- [ropper](./tools/ropper/): ROP gadget хайх
