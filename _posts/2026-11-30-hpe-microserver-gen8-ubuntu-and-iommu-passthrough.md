---
layout: post
title: "HPE MicroServer Gen8 - Ubuntu and IOMMU Passthrough"
author: "Nix McRetro"
date: 2026-11-30
categories: [computing, guides]
share_description: >-
  A failing 16 TB WD Red Pro leads to some unexpected Linux kernel troubleshooting on an HPE MicroServer Gen8. Fortunately, TrueNAS already has the workaround! 💾
---

![HP L1706 LCD monitor displaying Fastfetch on the Xubuntu 26.04.1 desktop of an HPE MicroServer Gen8.](/assets/images/2026/11/hpe-microserver-gen8-ubuntu-and-iommu-passthrough/hpe-gen8-xubuntu-fastfetch.jxl)

*Xubuntu running on the spare Gen8, complete with Fastfetch and my HP L1706 from 2006.*
{: .media-caption }

One of my 16 TB WD Red Pro drives has been looking a bit suspicious lately. It's still under warranty, so I pulled it from my main HPE MicroServer Gen8 running TrueNAS and moved it over to my spare Gen8 for some testing.

Every six to twelve months or so I like to fire up the spare MicroServer along with my HP L1706 LCD monitor, just to make sure everything still works. The monitor dates back to 2006 and is still happily running away at 1280 x 1024. Twenty years old now!

![Western Digital WD161KFGX Red Pro and Ultrastar DC HC550 16 TB hard drives fitted in MicroServer drive caddies.](/assets/images/2026/11/hpe-microserver-gen8-ubuntu-and-iommu-passthrough/wd-red-pro-and-comparison-drive.jxl)

*A 16 TB WD Red Pro alongside a 16 TB Ultrastar DC HC550.*
{: .media-caption }

The WD Red Pro has been replaced in my RAIDZ1 pool by a drive similar to the Ultrastar pictured above. Before I could get around to testing the Red Pro, however, I had a few problems installing Ubuntu Server 26.04.1 LTS on the spare MicroServer.

I started with a Samsung 860 EVO 1 TB SSD, but the installer kept throwing SATA and filesystem errors. I swapped it out for a Kingston UV400 120 GB SSD and tried both the SATA3 (6 Gbps, bays 1 and 2) and SATA2 (3 Gbps, bays 3 and 4) ports. Same problem. Back in went the Samsung!

![HP L1706 LCD monitor displaying SATA write errors during Ubuntu Server installation.](/assets/images/2026/11/hpe-microserver-gen8-ubuntu-and-iommu-passthrough/hpe-gen8-ubuntu-installer-errors.jxl)

*SATA errors during the Ubuntu Server installation.*
{: .media-caption }

After a bit of digging, I came across a report from just a few days earlier involving the Gen8 MicroServer and a mean looking Linux kernel bug related to Intel VT-d and IOMMU. Not only can it cause SATA errors, but it can also result in silent data corruption.

The workaround was to add `iommu=pt` to the kernel boot parameters in GRUB. With that in place, the installation went through without any further trouble.

Naturally, that had me wondering about my other MicroServer running TrueNAS. Thankfully, TrueNAS 25.10.8 already had IOMMU passthrough enabled, and both of my ZFS pools had passed their most recent scrubs without a single error. Phew!

I've opted for the Xubuntu desktop this time around, given the onboard Matrox G200EH graphics aren't particularly powerful. I've installed Fastfetch and have been putting together a collection of diagnostic utilities including s-tui, stress-ng, iotop-c and GSmartControl.

Hopefully the drive will still be in warranty when it has completely failed! 😅

### Sources

- [Linux IOMMU Bug Report](https://lore-kernel.gnuweeb.org/linux-iommu/awX_cNOqtTjAP33a%40ryzen/T/)

### Related Posts

- [TrueNAS Tinkering](https://mcretro.net/truenas-tinkering/)
- [HPE MicroServer with TrueNAS SCALE - Clunking Hard Drives](https://mcretro.net/hpe-microserver-with-truenas-scale-clunking-hard-drives/)
