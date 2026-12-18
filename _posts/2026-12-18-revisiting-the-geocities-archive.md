---
layout: post
title: "Revisiting the GeoCities Archive"
author: "Nix McRetro"
date: 2026-12-18 00:00:00 +1100
categories: [computing, news, programming]
share_description: >-
  Three years after retiring my GeoCities rebuild, I'm back working with the original archives, Python, and SQLite to bring a little more of the old internet back to life. 🌐
---

![Reconstructed GeoCities entrance page featuring a neon 24-hour coffee sign and a large ENTER graphic against a black starfield background.](/assets/images/2026/12/geocities-archive/geocities-zauber-cybercoffee.jxl)

*Good cybercoffee, free stuff, and a starfield background. Welcome back to GeoCities!*
{: .media-caption }

Remember GeoCities? Back in 2021 I started rebuilding the GeoCities Archive as part of RetroChallenge, primarily so I'd have something to browse over dial-up using my MiSTer. I eventually had a Raspberry Pi serving up a sizeable chunk of the old internet, complete with all the peculiarities that came with websites from the 1990s.

By October 2023, I'd [pulled the plug on the whole thing](https://mcretro.net/geocities-archive-retired-dockerisation-abandoned/). The amount of questionable material in the archive made running a publicly accessible copy rather impractical. My plans to move everything into Docker didn't get particularly far either.

Well, here we are in December 2026, working on GeoCities again!

## Back to the Beginning

Rather than picking up where I left off with Rebuild V5, I've gone back to the original archives. The previous rebuild is still useful for comparison, but this time around I want to keep the original data intact and make the reconstructed websites separately.

One of the problems with merging multiple GeoCities archives is that two files can have exactly the same name and contain completely different things. Throw in uppercase and lowercase filenames, international GeoCities domains, and websites that have been captured more than once, and things get rather complicated.

Even two identical copies of a webpage can be worth keeping track of separately. They might have come from different archives, with different versions of the images they originally referenced. Simply deleting everything that looks like a duplicate isn't necessarily doing the archive any favours.

![Case-collision report distinguishing identical file contents from conflicting versions of archived resources, with historical URLs redacted.](/assets/images/2026/12/geocities-archive/geocities-case-collision-groups.jxl)

*Four copies of a file aren't necessarily four identical files!*
{: .media-caption }

The new approach stores identical file contents once, using their SHA-256 checksums, while keeping a record of where each copy came from. That should help keep the storage requirements down without losing information about the original files.

## Getting GeoCities Back on Screen

On the 14th December I successfully reconstructed a small portion of an original GeoCities archive on Ubuntu Server 26.04.1 LTS. Actual webpages and images were being served to a browser again, including material from international versions of GeoCities.

![Reconstructed Castle Brass homepage with a fantasy castle, a large purple moon, a decorative electric divider, and white introductory text on a black background.](/assets/images/2026/12/geocities-archive/geocities-castle-brass.jxl)

*A visit to Castle Brass, complete with its electrified divider and rather impressive moon.*
{: .media-caption }

The reconstruction software is being rewritten in Python, with SQLite doing much of the work keeping track of the files. Compared to the assortment of scripts and tools involved in my earlier rebuilds, I'm aiming to make things a little easier to maintain this time around.

There's also a directory for browsing the reconstructed websites, along with reports showing missing resources, conflicting filenames, and different versions of the same URL. If something hasn't been captured, I'd rather know it's missing than have the browser wander off onto the modern internet looking for it.

![Historical browsing directory listing GeoCities hosts, inferred website groups, and indexed HTML counts, with other domains redacted.](/assets/images/2026/12/geocities-archive/geocities-historical-directory.jxl)

*My new GeoCities directory. Nothing particularly fancy, but there's plenty to browse!*
{: .media-caption }

I've also been keeping track of the original file modification dates recorded in the archives. Some date all the way back to 1995! Of course, the date on a file isn't necessarily the date the website was captured.

![Historical date report listing archived file occurrences by recorded modification year from 1995 to 2011.](/assets/images/2026/12/geocities-archive/geocities-historical-dates.jxl)

*A little trip through the years, according to the modification dates of the archived files.*
{: .media-caption }

## A Rather Large Database

Getting the webpages to display was one thing. Working out how to keep track of all the links between them was another matter entirely.

Every image, stylesheet, and hyperlink can potentially point to something stored elsewhere in the archives. If I add another archive later on, some of those previously missing files might suddenly become available. Ideally, I shouldn't have to rebuild every single website just to account for a handful of newly discovered images.

I've been experimenting with keeping an index of those references in SQLite. Testing three different ways of storing the same information produced some rather interesting results using a sample of historical data.

| Database format | Combined size |
| --------------- | ------------- |
| Original format | 48.7 MiB      |
| Second format   | 42.0 MiB      |
| Third format    | 31.6 MiB      |

The third format came in around 35% smaller than the original. A useful saving, particularly when you consider how many references there are going to be across the entire archive. Whether that saving holds up across all of GeoCities remains to be seen.

The latest bit of work involves splitting the reference database into smaller databases while still allowing webpages to find resources anywhere in the collection. There's little point in finding a missing GIF in another archive if the software can't see past the contents of its own little database!

## Where to From Here?

The new reconstruction software now has over 400 automated tests covering everything from filename handling to broken links and database integrity. I'm also testing what happens when things go wrong, which, given my previous experiences with GeoCities, seems like time well spent.

The remaining work includes getting the smaller databases working together, checking that links are updated correctly when new files become available, and making sure the reconstructed pages still resemble what was originally captured.

For now, I'm reconstructing small portions of the archive for private browsing. I'm not planning on bringing the publicly accessible GeoCities server back in its previous form. The problems that led me to retire it in 2023 haven't magically disappeared.

The reconstruction software is available over on [GitHub](https://github.com/NixMcRetro/GeoCities), including the old scripts from 2022. If you're interested in the less glamorous bits of rebuilding the internet, there's plenty of documentation to sift through.

Perhaps I'll eventually have something to dial into with a 56k modem again. 🌐

### Related Posts

- [The GeoCities Archive Rebuild Blog](https://mcretro.net/the-geocities-archive-rebuild-blog/)
- [Rebuilding GeoCities on macOS 12](https://mcretro.net/rebuilding-geocities-on-macos-12/)
- [RetroChallenge 2022/10 - GeoCities Rebuild on Dial-up at 28.8k](https://mcretro.net/retrochallenge-2022-10-geocities-rebuild-on-dial-up-at-28-8k/)
- [GeoCities Archive Retired, Dockerisation Abandoned](https://mcretro.net/geocities-archive-retired-dockerisation-abandoned/)
