---
title: Userland
description: Энгийн программ (user space) дахь stack болон heap эмзэг байдлын бодлогуудын жагсаалт, санал болгох дарааллаар.
---

Userland бодлогууд нь энгийн Linux программ дахь санах ойн алдааг ашиглана. Дээрээс доош дарааллаар
уншихыг зөвлөе: хуудас бүр өмнөх хуудсуудын ойлголт дээр суурилна.

## Stack

- [ret2text](./ret2text/): stack overflow-оор return address-ийг дарж программын өөрийн `win()` функц руу үсрэх
- [ret2shellcode](./ret2shellcode/): NX унтраалттай үед өөрийн shellcode-оо stack дээр байрлуулж түүн рүү үсрэх
- [Format string](./format-string/): `printf()`-ийн format string алдаагаар санах ой уншиж, GOT дарж libc-ээр shell нээх

## Heap

- [tcache poisoning](./tcache-poison/): use-after-free-ээр libc/heap хаяг leak хийж, tcache-ийг хордуулан GOT дарах

Heap бодлогоос өмнө [Heap: chunk, bins, tcache](../basics/heap/) хуудсыг уншаарай.
