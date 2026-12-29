---
title: "When to keep a quiet Claude Code session warm"
summary: "Why hourly cache warming stops paying after a few hours, and a free hook that keeps warm, wakes once, or hands off to a fresh session."
author: "Almir Sarajčić"
status: "published"
publishedAt: "2026-12-29"
topics: [cache, cost]
---

If you step away from a big Claude Code session and come back after an hour, the prompt cache has expired. Your next message has to re-read the entire conversation from scratch, so you pay for it all over again. To avoid that, I used to think the safe move was to ping the session every 55 to 58 minutes.

Hourly warming is only cheaper for a few hours. At Anthropic's API list prices for a 300K-token conversation on the one-hour cache, keeping it warm beats starting fresh from a short 15K-token handoff for two to four hours, and then starting fresh is cheaper.

<div class="table-scroll">
<table aria-label="1-hour prompt cache break-even at 300K tokens" style="width:100%;border-collapse:collapse;font-size:clamp(14px,3.7vw,17px);line-height:1.4;font-variant-numeric:tabular-nums;margin:4px 0 12px;border-top:2px solid #191919"><thead><tr><th scope="col" style="padding:13px 8px 13px 0;text-align:left;font-weight:600;border-bottom:1px solid #191919">Model</th><th scope="col" style="padding:13px 6px;text-align:right;font-weight:600;border-bottom:1px solid #191919">Reading it all again</th><th scope="col" style="padding:13px 6px;text-align:right;font-weight:600;border-bottom:1px solid #191919">One silent wake</th><th scope="col" style="padding:13px 6px;text-align:right;font-weight:600;border-bottom:1px solid #191919">Starting fresh</th><th scope="col" style="padding:13px 0 13px 6px;text-align:right;font-weight:600;border-bottom:1px solid #191919">Wakes until fresh is cheaper</th></tr></thead><tbody><tr><th scope="row" style="padding:13px 8px 13px 0;text-align:left;font-weight:400;white-space:nowrap;border-bottom:1px solid #dadcda">Fable 5.2</th><td style="padding:13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">$4.80</td><td style="padding:13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">$0.065</td><td style="padding:13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">$0.244</td><td style="padding:13px 0 13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">3.8</td></tr><tr><th scope="row" style="padding:13px 8px 13px 0;text-align:left;font-weight:400;white-space:nowrap;border-bottom:1px solid #dadcda">Opus 5.6</th><td style="padding:13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">$2.40</td><td style="padding:13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">$0.062</td><td style="padding:13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">$0.124</td><td style="padding:13px 0 13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">2.0</td></tr><tr><th scope="row" style="padding:13px 8px 13px 0;text-align:left;font-weight:400;white-space:nowrap;border-bottom:1px solid #dadcda">Sonnet 5.6</th><td style="padding:13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">$1.20</td><td style="padding:13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">$0.031</td><td style="padding:13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">$0.062</td><td style="padding:13px 0 13px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid #dadcda">2.0</td></tr></tbody></table>
</div>

One wake is about an hour. Against reading the whole conversation again, warming would pay for about 74 wakes on Fable 5.2 and about 38 on the other two, though that comparison misleads because you can start fresh instead. A `/loop` wake that re-arms itself sends about two requests, so you get roughly half as many wakes.

These are API list prices, not subscription allowance. Anthropic does not publish how it weights cache reads and writes against plan limits.

I looked at [what happens to Codex caches after a break](/notes/2026-12-13/what-happened-to-my-guaranteed-cache-hit/) earlier, and Claude Code already handles some long idle periods on its own with [idle compaction](/notes/2026-12-05/claude-code-compacts-while-i-m-away/). Before waking a quiet session on purpose, check whether anything is still coming.

Across 365 notifications from 31 hours of our own agent runs, 64% needed nobody woken and only 7% needed someone right away. Most of what would wake an agent did not need it, so ask before waking.

## Silent warming works

On Claude Code 2.1.358 with Haiku 5.5, a silent wake at 55.5 minutes kept the main session warm without adding a turn to it: a throwaway fork of the session sends one tiny request, so the cache stays warm and nothing appears in your conversation. At 63 minutes, the main session still read all 63,042 tokens from cache. Without that wake, a control session at 62 minutes had to rewrite 43,226 tokens.

If you only want silent warming for interactive sessions, [`karanb192/cache-tax`](https://github.com/karanb192/cache-tax) already does that well. Use it when you don't need a check command or automatic tab migration.

## Checking before you wake the session

I wanted a hook that checks whether anything is still worth waiting for, and then does the right one of three things. You leave the session, and before the hour is up the hook runs one small check command that returns `0` to keep the cache warm, `10` when there is nothing left to wait for, or `20` to wake the agent once. Say you pushed a branch and went to lunch, and you only care about CI:

```sh
run=$(gh run list --limit 1 --json status,conclusion --jq '.[0] | .status + " " + .conclusion')
case "$run" in
  *failure) echo "CI failed"; exit 20 ;;  # wake the agent once
  queued*|in_progress*) exit 0 ;;         # keep the cache warm
  *) exit 10 ;;                           # nothing to wait for
esac
```

From there, one of three things follows. If CI is still running, the hook keeps the cache warm with a silent wake, as long as you have not passed the break-even point. If CI finished green and nothing else is queued, it writes a short handoff and lets the cache expire. If CI failed, it wakes the session once with the failure message so the agent can look at it.

When you come back to a session that did go cold, typing into it stops the send before it costs anything. Your message is kept, and a fresh Ghostty tab or tmux window opens with the handoff and the same session settings. The full move with real Claude Code sessions is proven in tmux; in Ghostty, only opening the new tab and closing the old one is proven, with small scripts. If you send the message again, you pay for the old session on purpose.

Setup details, flags, and exit codes are in the [quiet-session README in harness-tweaks](https://github.com/almirsarajcic/harness-tweaks/tree/main/tweaks/claude-code/quiet-session).

Make sure `"idleCompaction": false` is set in `~/.claude/settings.json` if you wake near 55 minutes, because Claude Code's built-in idle compaction fires around 54 minutes on contexts of 200K tokens or more.

## Limits

This has not been used for weeks yet. In one nearly four-hour test run on a 119K-token Haiku session in tmux, it completed two silent wakes ($0.018 total), one real wake, a handoff, and a cold move without intervention, versus $0.099 to rewrite that cache cold.

If your laptop slept past the hour, the hook does not pay to warm a cache that is already gone. It was tested on macOS with Claude Code 2.1.358, Ghostty 1.4.0, and tmux 3.8. A throwaway fork refreshing a one-hour main cache is observed behavior on 2.1.358; Anthropic's docs place forks in the five-minute bucket, so a future release could change it.

Today [Kogen Studio](/studio) keeps queues, builds, decisions, and standing orders in one place so a fresh session can pick up without mining an old transcript.
