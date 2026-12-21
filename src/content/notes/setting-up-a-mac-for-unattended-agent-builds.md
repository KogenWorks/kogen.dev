---
title: "Setting up a Mac for unattended agent builds"
summary: "What I changed on a spare Mac so coding agents can build, test and survive restarts without anyone sitting at the screen."
author: "Almir Sarajčić"
status: "published"
publishedAt: "2026-12-21"
---

Sometimes I'd catch `fseventsd` using 100% of a CPU core during my builds. Investigating why led me to tens of thousands of files a day still landing on the system volume from Xcode, simulators, tool installs and agent state, and from there down the whole rabbit hole of setting up my Mac Studio as a Mac nobody sits at.

In [Tuning macOS for development](/notes/2026-10-30/tuning-macos-for-development/), I wrote about a Mac I sit at and noted I hadn't tried `.fseventsd/no_log` on this workload. I've used it on two Macs since: it stops `fseventsd` from writing event history to disk, though `fseventsd` still uses CPU while builds churn through temp files.

## One build account

On a Mac I also sit at, I keep coding-agent builds in a separate standard user so a stray shell command or `pkill` can't touch my files or processes. On a dedicated Mac that only builds and holds no personal data, splitting Homebrew, `launchd` and updates across two accounts just creates friction.

I consolidated my Mac Studio onto one admin build account (`build-user`) with passwordless `sudo`. It owns the checkouts, caches, simulators, Homebrew, `cron`, Xcode signing (with its own Apple developer account; no iCloud sign-in is needed), the GitHub SSH key and GPG.

Before deleting the old user with `sudo sysadminctl -deleteUser <old-user>`, check each app's own settings view rather than only checking listening ports. Ports can look fine while an app still points at a saved path in the old home directory.

## Use a separate work volume

Put disposable build work on a separate APFS volume (`/Volumes/Work`) with Spotlight off and event-history logging off. That keeps build churn off the system volume and makes cleanup safe.

```sh
sudo mdutil -i off /Volumes/Work
sudo touch /Volumes/Work/.metadata_never_index
sudo mkdir -p /Volumes/Work/.fseventsd
sudo touch /Volumes/Work/.fseventsd/no_log
```

Create the work directories and point your build caches and temp directory there. Set these in `~/.zshenv` for SSH and interactive shells, and at the top of `crontab` for scheduled jobs, because `cron` doesn't read your shell init files:

```sh
mkdir -p /Volumes/Work/t /Volumes/Work/cache/{go-build,gomod,xdg,cargo,npm,gradle,android}
```

```sh
# ~/.zshenv
W=/Volumes/Work
if [ -d "$W/t" ]; then
  export TMPDIR="$W/t"
  export GOTMPDIR="$W/t"
  export GOCACHE="$W/cache/go-build"
  export GOMODCACHE="$W/cache/gomod"
  export XDG_CACHE_HOME="$W/cache/xdg"
  export CARGO_HOME="$W/cache/cargo"
  export NPM_CONFIG_CACHE="$W/cache/npm"
  export GRADLE_USER_HOME="$W/cache/gradle"
  export ANDROID_USER_HOME="$W/cache/android"
fi
```

Keep `TMPDIR` short. Long temp paths break Unix domain sockets with `EINVAL` once the socket path passes about 104 bytes.

Even with `TMPDIR` and `HOME` caches moved, Xcode `DerivedData`, `CoreSimulator`, tool installs and agent CLI state still write to the system volume unless you move them while no builds are running.

### Xcode `DerivedData`

Point Xcode's custom location to the work volume so `xcodebuild test-without-building` (which ignores `HOME`) writes there too:

```sh
mkdir -p /Volumes/Work/cache/DerivedData
defaults write com.apple.dt.Xcode IDEDerivedDataLocationStyle -string Custom
defaults write com.apple.dt.Xcode IDECustomDerivedDataLocation -string /Volumes/Work/cache/DerivedData
rm -rf "$HOME/Library/Developer/Xcode/DerivedData"/*
```

### `CoreSimulator`

`xcodebuild` has no flag to move the simulator device set, so shut down simulators, stop the CoreSimulator `launchd` jobs (a plain `pkill` respawns them), copy with `ditto`, swap in a symlink and verify:

```sh
mkdir -p /Volumes/Work/home
xcrun simctl shutdown all
for svc in CoreSimulatorService SimulatorTrampoline SimLaunchHost-arm64; do
  launchctl remove "com.apple.CoreSimulator.$svc" 2>/dev/null || true
done
ditto "$HOME/Library/Developer/CoreSimulator" /Volumes/Work/home/xcode-sim
mv "$HOME/Library/Developer/CoreSimulator" "$HOME/Library/Developer/CoreSimulator.old"
ln -s /Volumes/Work/home/xcode-sim "$HOME/Library/Developer/CoreSimulator"
xcrun simctl list devices
```

Once a test simulator boots cleanly, delete `~/Library/Developer/CoreSimulator.old`.

### Tool installs and agent CLI state

Move `~/.local/share` tool installs or agent CLI config folders with `ditto` (keeping `600` permissions on auth tokens) and a symlink while the agent is idle, then run a one-shot check to confirm the login still works.

One caveat if you disable Spotlight on an external disk: `mdutil -i off` fails with `error -400` when ownership is ignored on that disk. Creating `.metadata_never_index` at the volume root worked instead, though the disk kept reporting Spotlight enabled until a reboot, and macOS blocks restarting Spotlight by hand.

## Privacy & Security permissions

Your agent can script everything above, but macOS only accepts three Privacy & Security permissions from a real click at the screen (at the desk or over Screen Sharing, once per machine):

1. Developer Tools: enable your terminal or SSH launcher (`/usr/libexec/sshd-keygen-wrapper`), as covered in [Tuning macOS for development](/notes/2026-10-30/tuning-macos-for-development/).
2. Accessibility: enable your UI automation driver.
3. Screen Recording: enable the same UI automation driver.

![macOS Accessibility settings with CuaDriver, sshd-keygen-wrapper and xcrun enabled.](/notes/unattended-macos/accessibility.png)

![macOS Screen & System Audio Recording settings with CuaDriver enabled.](/notes/unattended-macos/screen-recording.png)

For example, I use Cua Driver (`cua-driver`) to drive app and simulator UIs during checks. Over bare SSH with no GUI session, `cua-driver permissions status` fails because the app can't answer. Run it at login via a `LaunchAgent` in `~/Library/LaunchAgents` with `LimitLoadToSessionType` set to `Aqua` and `RunAtLoad` set to `true`, launching `/usr/bin/open -n -g -a /Applications/CuaDriver.app --args serve`, so macOS binds Accessibility and Screen Recording permissions to the `.app` bundle. Note that the driver returns `screen_locked` whenever the screen locks or the screen saver starts.

## Surviving a restart

Login items (`LaunchAgents`) stop when a desktop session logs out, which killed my local model server when my session ended. Move background services to `/Library/LaunchDaemons` so they start at boot:

- Copy the `.plist` to `/Library/LaunchDaemons/<label>.plist`, owned by `root:wheel` with mode `644`.
- Remove `LimitLoadToSessionType` and `LimitLoadToHosts`.
- Set `UserName` to `build-user` (or the service's owner).
- Disable the user agent with `launchctl disable user/<uid>/<label>`, then load the daemon with `launchctl bootstrap system /Library/LaunchDaemons/<label>.plist`.

Pair that with auto-login for `build-user` (FileVault must be off) so the desktop session (`Dock`) and login keychain for `codesign` come back on reboot.

![macOS Users & Groups settings with Automatically log in as set to Kogen Runner.](/notes/unattended-macos/auto-login.png)

By default, macOS still lands on a lock screen or locks when idle, so set these four preferences to keep the screen unlocked for UI checks:

```sh
sudo defaults write /Library/Preferences/com.apple.loginwindow autoLoginUserScreenLocked -bool false
sysadminctl -screenLock off -password -
sudo pmset -a displaysleep 0 sleep 0
defaults -currentHost write com.apple.screensaver idleTime -int 0
```

Without `autoLoginUserScreenLocked -bool false`, auto-login landed on a locked screen and UI checks failed.

On a non-admin laptop where I can't change `pmset`, `caffeinate -ims -w <pid>` only holds the machine awake while a build is running, so it slept between builds and missed `cron` ticks. Having every 5-minute tick run `caffeinate -ims -t 600` keeps the hold longer than the gap to the next tick.

Test a real restart before trusting it. Drain active builds, run `sudo shutdown -r now` over SSH, then verify over SSH within a few minutes (SSH back under a minute, services up within a few minutes):
- Console user is `build-user`: `stat -f %Su /dev/console` and `pgrep -u build-user -x Dock`.
- Daemon ports are listening: `sudo lsof -nP -iTCP -sTCP:LISTEN`.
- Volumes are mounted and Spotlight is off: `df -h /Volumes/Work` and `mdutil -s /Volumes/Work`.
- Signing identity is unlocked: `security find-identity -v -p codesign`.
- UI driver is healthy after boot and still passes 20 minutes later: `cua-driver doctor`.

## What else broke

Adding `build-user` to the `admin` group broke Homebrew and `gpg` signed commits because group `admin` permissions overrode `others` read and execute bits. Give group `admin` the bits `others` already had:

```sh
find /opt/homebrew -perm -004 ! -perm -040 -exec chmod -h g+r {} +
find /opt/homebrew -perm -001 ! -perm -010 -exec chmod -h g+x {} +
```

`cron` on macOS starts jobs at scheduling priority 20 on the efficiency cores, and no flag inside `cron` lifts it. Running from `cron` instead of SSH didn't skip XProtect scans either. Re-run the 5-minute tick over `ssh localhost` and keep that SSH session open until the launched work finishes, because newly written scripts stall right after the SSH session closes.

Symlinking a tool-install folder onto `/Volumes/Work` broke cleanup because the script compared `(dir / "current").resolve()` against an unresolved candidate path, didn't match, and deleted the live install. Call `.resolve()` on both sides.

Using broad `pkill -f` by binary name under one build user killed processes belonging to a second active build. Track PIDs or process groups, or match the exact checkout path, instead of killing by binary name.

