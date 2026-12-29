---
title: "Setting up a Mac for unattended agent builds"
summary: "What I changed on a spare Mac so coding agents can build, test and survive restarts without anyone sitting at the screen."
author: "Almir Sarajčić"
status: "published"
publishedAt: "2026-12-21"
topics: [unattended, mac-setup]
---

`fseventsd` is the macOS background process that watches the filesystem and logs every file created, changed or deleted so Spotlight, Time Machine and apps know what moved. During a single coding-agent build and test run, tools create and delete tens of thousands of temporary files, and I kept catching `fseventsd` pinned at 100% of a CPU core trying to keep up.

In [Tuning macOS for development](/notes/2026-10-30/tuning-macos-for-development/), I wrote about a Mac I sit at and noted I hadn't tried `.fseventsd/no_log` on that workload yet. Trying to actually get `fseventsd` and Spotlight off my builds pulled me into turning my Mac Studio into a build machine nobody sits at.

## What `.fseventsd/no_log` does and doesn't do

To keep build churn off the boot volume, I put checkouts, temp directories and caches on a separate APFS volume (`/Volumes/Work`) with Spotlight and saved event logs turned off:

```sh
sudo mdutil -i off /Volumes/Work
sudo touch /Volumes/Work/.metadata_never_index
sudo mkdir -p /Volumes/Work/.fseventsd
sudo touch /Volumes/Work/.fseventsd/no_log
```

I've used `.fseventsd/no_log` on two Macs now. It stops `fseventsd` from writing the event history log to disk on that volume, which keeps history from piling up, though `fseventsd` still uses CPU to process live file events while a run is churning through temp files.

On an external disk mounted with ownership ignored, `mdutil -i off` fails with `error -400`. Creating `.metadata_never_index` at the volume root worked instead, though the disk kept reporting Spotlight enabled until a reboot, and macOS blocks restarting Spotlight by hand.

## What still writes to the system volume

Pointing `TMPDIR`, `GOTMPDIR`, `GOCACHE`, `XDG_CACHE_HOME` and similar environment variables at `/Volumes/Work` in `~/.zshenv` and at the top of `crontab` (since `cron` skips shell init files) moves most temp churn. Keep `TMPDIR` short, because Unix domain sockets break with `EINVAL` once a socket path passes about 104 bytes.

Even with those variables set, Xcode and the iOS simulators ignore `HOME` and keep writing tens of thousands of files a day to the boot volume.

For Xcode `DerivedData`, set a custom location so `xcodebuild test-without-building` writes to the work volume too:

```sh
defaults write com.apple.dt.Xcode IDEDerivedDataLocationStyle -string Custom
defaults write com.apple.dt.Xcode IDECustomDerivedDataLocation -string /Volumes/Work/cache/DerivedData
rm -rf "$HOME/Library/Developer/Xcode/DerivedData"/*
```

`xcodebuild` has no flag to move the simulator device set, so shut down the simulators, unload the CoreSimulator `launchd` jobs (a plain `pkill` respawns them), copy with `ditto` and replace the folder with a symlink:

```sh
xcrun simctl shutdown all
for svc in CoreSimulatorService SimulatorTrampoline SimLaunchHost-arm64; do
  launchctl remove "com.apple.CoreSimulator.$svc" 2>/dev/null || true
done
ditto "$HOME/Library/Developer/CoreSimulator" /Volumes/Work/home/xcode-sim
mv "$HOME/Library/Developer/CoreSimulator" "$HOME/Library/Developer/CoreSimulator.old"
ln -s /Volumes/Work/home/xcode-sim "$HOME/Library/Developer/CoreSimulator"
```

Once a simulator boots cleanly, delete the `.old` folder. I did the same `ditto` + symlink move for `~/.local/share` tool installs and agent CLI state (making sure `ditto` kept `600` permissions on auth tokens).

## One build account and Privacy & Security

On a Mac I also use, I keep builds under a separate standard user so a stray shell command or `pkill` can't touch my personal files. On a dedicated build Mac with no personal data, keeping two accounts meant fighting over Homebrew ownership, `launchd` jobs and OS updates, so I moved everything onto one admin build account (`build-user`) with passwordless `sudo`. It owns the repos, caches, Homebrew, `cron`, GPG, SSH keys and Xcode signing (with its own developer account; no iCloud sign-in is needed). Before deleting the old user with `sudo sysadminctl -deleteUser <old-user>`, check each app's own settings view, not just listening ports, so nothing still points at the old home directory.

Your agent can script almost everything above, except three switches in **System Settings → Privacy & Security** that macOS only accepts from a real click at the screen (at the desk or over Screen Sharing, once per machine): Developer Tools (for `/usr/libexec/sshd-keygen-wrapper`, covered in the October Note), Accessibility and Screen Recording.

![macOS Accessibility settings with CuaDriver, sshd-keygen-wrapper and xcrun enabled.](/notes/unattended-macos/accessibility.png)

![macOS Screen & System Audio Recording settings with CuaDriver enabled.](/notes/unattended-macos/screen-recording.png)

For UI checks, I use Cua Driver (`cua-driver`) to drive app and simulator windows. Over bare SSH with no GUI session, it can't see the screen or click anything. Starting it at login via a `LaunchAgent` in `~/Library/LaunchAgents` with `LimitLoadToSessionType` set to `Aqua` and `RunAtLoad` set to `true`, launching `/usr/bin/open -n -g -a /Applications/CuaDriver.app --args serve`, makes macOS bind Accessibility and Screen Recording permissions to the `.app` bundle.

## Surviving a logout or reboot

`LaunchAgents` are tied to a desktop login session, so when my desktop session logged out, my local model server stopped with it. Any service that should stay up across logouts and reboots belongs in `/Library/LaunchDaemons` (`root:wheel`, mode `644`) with `UserName` set to `build-user` and `LimitLoadToSessionType` removed. Disable the user agent with `launchctl disable user/<uid>/<label>`, then load the daemon with `launchctl bootstrap system /Library/LaunchDaemons/<label>.plist`.

Because UI checks still need a desktop session and `codesign` needs an unlocked login keychain, enable auto-login for `build-user` (FileVault must be off).

![macOS Users & Groups settings with Automatically log in as set to Kogen Runner.](/notes/unattended-macos/auto-login.png)

The catch is that macOS still lands on a lock screen after auto-login unless you explicitly turn it off, which makes every UI driver call fail with `screen_locked`:

```sh
sudo defaults write /Library/Preferences/com.apple.loginwindow autoLoginUserScreenLocked -bool false
sysadminctl -screenLock off -password -
sudo pmset -a displaysleep 0 sleep 0
defaults -currentHost write com.apple.screensaver idleTime -int 0
```

On a non-admin laptop where I can't change `pmset`, `caffeinate -ims -w <pid>` only holds the machine awake while a build is running, so it slept between builds and missed `cron` ticks. Running `caffeinate -ims -t 600` on every 5-minute tick keeps the hold longer than the gap between ticks.

## Other things that broke

Adding `build-user` to the `admin` group broke Homebrew and `gpg` signed commits because Unix group permissions override `others`: files readable by `others` weren't readable by group `admin`. Fix both read and execute bits across `/opt/homebrew`:

```sh
find /opt/homebrew -perm -004 ! -perm -040 -exec chmod -h g+r {} +
find /opt/homebrew -perm -001 ! -perm -010 -exec chmod -h g+x {} +
```

`cron` on macOS runs jobs at scheduling priority 20 on the efficiency cores, and no flag inside `cron` lifts it. Running from `cron` instead of SSH didn't skip XProtect scans either. Re-run the 5-minute tick over `ssh localhost` and keep that SSH session open until the launched work finishes, because newly written scripts stall right after the SSH session closes.

Symlinking a tool-install folder onto `/Volumes/Work` broke cleanup because the script compared `(dir / "current").resolve()` against an unresolved path and deleted the live install; call `.resolve()` on both sides. And using broad `pkill -f` by binary name under one build user killed a second active build; track PIDs or process groups instead.
