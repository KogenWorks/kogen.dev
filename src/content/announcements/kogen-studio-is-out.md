---
title: "Kogen Studio is out"
summary: "A local-first workspace for coding agents over MCP and CLI, with versioned decisions, a build queue, and a Lab for recording experiments."
author: Almir Sarajčić
status: published
publishedAt: 2026-12-31
---

I built Kogen Studio because my coding agents kept forgetting what we had already decided. Every new session started from scratch, or from whatever half-remembered context I pasted into a prompt. Yesterday I wrote about [how I run my own software factory](/notes/2026-12-30/my-little-software-factory/), and Studio is the workspace underneath it.

Kogen Studio is out today at [kogen.dev/studio](https://kogen.dev/studio/).

## Why we deleted the web UI

Earlier versions of Studio had a browser UI. We retired it. Agents do not need a Kanban board to drag cards around, and I did not want to spend my day middle-managing a dashboard. When you have multiple agents running across repos, a web board turns you into the bottleneck.

Your agents connect to Studio directly over MCP (`studio mcp`), and you drive it from the CLI.

## How it works with Kogen

Open-source `kogen` lives inside a single Git repository and handles shaping, approving, and building Intents there. Kogen Studio sits above your repositories on your own machine, backed by PostgreSQL 18, so every product shares one local workspace:

- **Product Room:** Store decisions, specs, and feature framing with their revision history. When an agent starts a session, it queries what was agreed instead of guessing.
- **Lab:** Record experiments, runs, and findings in one place as you test ideas.
- **Workshop:** Queue scoped work and hand it to your coding agent.

In practice, your agent connects to `studio mcp` over stdio to read decisions and log Lab findings while you check decision state (`studio decisions-check`) or dispatch queued work (`studio queue run`) from the terminal.

Studio never calls a model itself. It has no token markup and no hosted inference. Your agents use your own API keys or subscriptions, and licensing is an offline signed license key so nothing phones home unless you configure it to.

## Requirements and pricing

Kogen Studio runs locally on macOS 15 or later (Apple Silicon) and Linux (`x86_64`, glibc 2.39 or later) with PostgreSQL 18.

Kogen Studio works for solo builders and teams alike. Founding pricing is $99/yr for the first 20 Solo buyers ($199/yr after), Team is $499/yr for up to 5 seats, and there is an optional $1,500 two-day setup if you want help getting your workspace and agent loop running.

Get it at [https://kogen.dev/studio/](https://kogen.dev/studio/).
