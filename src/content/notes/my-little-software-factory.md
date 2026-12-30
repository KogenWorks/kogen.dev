---
title: "My little software factory"
summary: "Five computers, a queue in Kogen Studio, and cron scripts that turn a chat request into a checked, reviewed commit."
author: "Almir Sarajčić"
status: "published"
publishedAt: "2026-12-30"
topics: [unattended, harness, checks]
---

Five computers pull from one queue in [Kogen Studio](/studio/): three at home in Nairobi and two rented Hetzner servers in Europe.

None of the home machines were bought for this, and each one takes the work it fits:

- **MacBook Pro 14" (M4 Pro, 12 cores, 24 GB):** My daily laptop, which also runs builds in the background. It handles the heavy Kogen Studio builds because Studio's compile and test suite want the most cores.
- **Mac Studio (M1 Max, 10 cores, 32 GB):** Runs unattended for 19 repositories ([how I set it up](/notes/2026-12-21/setting-up-a-mac-for-unattended-agent-builds/)), backups, and releases, and it is the only machine that runs Xcode for iOS builds.
- **2015 MacBook Pro 13" (Intel i5, 8 GB, Ubuntu Linux):** Sits lid-closed in a cupboard taking lighter builds, skipping Studio and the heavier core Kogen repositories.
- **Two Hetzner servers in Europe (4 vCPU / 16 GB and 2 vCPU / 8 GB):** Better, steadier internet than Nairobi and closer to the AI providers. They run Linux builds, releases, deploys, and daily upkeep, and the smaller server also stands by to cover Studio builds when both Macs go offline.

Each repo on a machine has its own *lane*: a local checkout, the setup to run its tests, and a cron + Python script polling Studio every five minutes.

Over seven days, 583 small, scoped changes landed across 26 repositories (195 of the week's 608 landed attempts were to Studio itself). 87% landed on the first try (544 of 624), with a 19-minute median attempt and a 48-minute median wait from queued to landed. Across those 608 landed attempts, the laptop finished 183, the Mac Studio 171, the larger Hetzner server 126, the smaller one 91, and the 2015 Linux MacBook in the cupboard 37.

![Five computers reading from one Kogen Studio queue: MacBook Pro M4 Pro, Mac Studio M1 Max, 2015 Linux MacBook Pro, and two rented European Hetzner servers.](/notes/my-little-software-factory/computers.png)

<figure>
  <img src="/notes/my-little-software-factory/desk.jpg" alt="MacBook Pro on top of a black cabinet with the Mac Studio running underneath inside the open cupboard." loading="lazy" />
  <figcaption style="font-size: 0.9rem; color: var(--muted); text-align: center; margin-top: 8px;">Cooling setup: an open cupboard and whatever was nearby to keep airflow going.</figcaption>
</figure>

## How a request reaches production

I say what I want in chat with my coding agent (Antigravity today, ChatGPT desktop a few days ago, or anything else connected to Studio) instead of writing tickets by hand. That coordinating session searches the queue, confirms the problem on the current code, and writes a short request with Problem, Need, and Acceptance.

A second, fresh model reads the request and answers `READY` or `NOT READY`, with one fix round, before it enters Studio's queue. Every five minutes, a free computer claims the next eligible item.

From there, [Kogen](/) runs **Shape** to turn the request into a spec. On routine items, no person approves it: the script reads Kogen's approval card, verifies it, and approves its SHA-256 hash. Then **Build** writes the change in an isolated copy and runs the repo's own checks (format, compile, lint, tests) for up to six rounds. **Review** runs a different model that never saw the builder's conversation ([why I keep review separate](/notes/2026-09-12/dont-let-the-coding-agent-grade-its-own-work/)).

If Review approves, Kogen writes one signed commit. From there my script pushes without force, reads the remote back, and marks the item landed. Separate scripts watch `main` and deploy with health checks and rollback on most servers, while websites deploy through Cloudflare Pages on push.

I keep rotating models as new ones come out. I didn't even touch Gemini until a week or two ago; before that I ran setups with ChatGPT, Claude, and even Qwen. Today Kogen supports ChatGPT, Claude, and Gemini, and right now Gemini handles most of Ready, Shape, Build, and Review, with stronger models only on repositories that need them ([you don't need the biggest model everywhere](/notes/2026-09-13/you-dont-need-astra/)). Because `kogen-executor` and `.kogen/models.yaml` keep model choice out of the pipeline code, swapping a model is a config edit.

![Eight steps across four layers from chat to a live deploy: Chat and Ready, Kogen Studio queue, Kogen (Shape, Build, Review and signed commit), and your Factory scripts (push and deploy).](/notes/my-little-software-factory/way-of-a-request.png)

## Power cuts, Nairobi internet, and automatic takeover

I'm in Nairobi, where neither power nor internet is as stable as it was back home in Bosnia and Herzegovina. A home machine can lose power or drop off the network mid-run, so the European Hetzner servers keep the queue moving when Nairobi goes dark.

If a lane goes quiet for 45 minutes, Studio puts the item back in the queue and ignores any late report from the dead machine. Once every home machine has been quiet for 45 minutes, the smaller European server steps in to cover their queues, including Studio builds (skipping only Studio's 21 macOS-only tests), and stops taking new cover items as soon as a home machine checks back in.

## Plain scripts, not a dark factory

I used to run an unattended manager agent every half hour to watch the queues, then dropped it. Plain five-minute scripts don't invent work or burn tokens retrying broken setups.

I don't believe in dark factories, at least not for new features. Maybe in the future, not today. I tried it earlier and even had a rule that a build machine should never sit idle. Agents responded by inventing trivial work and obscure edge cases just to keep the hosts busy, burning tokens and making the codebase more complex for no real gain.

Now I shape new features myself, backed by agent research and experiments in Kogen Studio's Lab. For Kogen itself, changes don't go in until a Lab experiment proves they actually help. The only work agents can queue on their own comes from real error messages.

I still decide product questions, answer held items, and open a review chat when a build gets stuck. Everything routine runs unattended on plain scripts.

## What is Kogen, what is Studio, and what is my Factory

**Kogen** is the open-source CLI (Apache 2.0): one request becomes one checked, reviewed, signed commit. **[Kogen Studio](/studio/)** is the self-hosted MCP and CLI workspace that holds the queue, decisions, documents, issues, Lab experiments, and attempt records, and runs queued items through `studio queue run` and background loops.

**Factory** is my own bespoke set of cron and Python scripts tying my five machines, deploys, backups, standby failover, and disk cleanup together. Studio loops handle the shared runner pieces, not every team's infrastructure or workflow, so every customer ends up with their own thin Factory scripts around Kogen and Studio.

![Three layers: Your Factory (bespoke scripts per setup), Kogen Studio (queue, records, and background loops), and Kogen (open-source Shape, Build, and Review CLI).](/notes/my-little-software-factory/what-is-what.png)

If you want to build a setup like this step by step, I cover the habits behind it in [Vibe Coding for Adults](https://vibecodingforadults.com/).
