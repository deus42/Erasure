# Private ERASURE review host

[Play the published build](https://erasure.exmachina/) · [Review pages](https://erasure.exmachina/review/) · [Build identity](https://erasure.exmachina/version.json)

## Publish

Run this from the repo root on ExMachina. Omit the date to publish the newest dated folder in `output/review/` that contains an `index.html`.

```sh
scripts/publish-review.py 2026-11-22
```

The command runs `yarn build` in `the-getaway/`, copies `dist/` and the selected gate into a new release, and checks local gate links and images. In the published HTML the gate's local “Відкрити гру” link opens the game on the same host. Previously published gate dates carry forward. Dated pages document their original gate. The game at `/` always opens the currently selected release.

The publisher serializes runs and atomically switches `current` after assembly. It keeps the latest five releases. Each `version.json` contains the full Git SHA, working-tree dirty flag from before the build, UTC publication time and selected review date. For a dirty build the release directory and timestamp distinguish snapshots made at the same SHA.

## Host

- Files live in `~/Library/Application Support/UntaggedReview/`. The `current` symlink points into `releases/`. The server sends `Cache-Control: no-store` so a reload picks up publication or rollback, including assets with stable names.
- The user LaunchAgent `~/Library/LaunchAgents/ai.deus.untagged-review.plist` runs `/usr/bin/python3 -IB` with `UntaggedReview/serve.py`. It serves only the release at `current` on `127.0.0.1:43857`. Launchd starts it at login and keeps it running. Errors go to `UntaggedReview/server.log`.
- The existing gateway in `~/Library/Application Support/ExmachinaDomains/` accepts loopback HTTP upstreams. A separate file server lets the existing TLS, Tailscale owner check and DNS rules handle the new hostname. The route is `erasure.exmachina` in `source/proxy.go` and `config.json` (originally added 2026-11-22 as `untagged.exmachina`, renamed 2026-12-07 to `redacted.exmachina`, and 2026-12-19 to `erasure.exmachina`), with target and origin `http://127.0.0.1:43857`. The gateway reissues its leaf certificate with the new name on startup using the existing CA.
- On the reviewing device, use the owner's Tailscale connection, private DNS and trusted Exmachina root. The gateway README documents device setup. Routine publication only changes the release symlink.

## Check

```sh
launchctl print "gui/$(id -u)/ai.deus.untagged-review" | grep 'state ='
lsof -nP -iTCP:43857 -sTCP:LISTEN
curl --noproxy '*' -fsS http://127.0.0.1:43857/version.json
curl --noproxy '*' -fsS https://erasure.exmachina/version.json
curl --noproxy '*' -fsS https://erasure.exmachina/.exmachina/health
```

The listener should show `127.0.0.1:43857`. Both version responses should match `current/version.json`. Open the dated gate through `/review/`, open a full-size frame, and use “Відкрити гру” → New Game → confirm cover. Check that the street and HUD appear and the browser console stays clear.

## Roll back a publication

Rollback becomes available after the second publication. List the retained release IDs, then supply the desired ID when prompted. The switch takes the publisher's lock.

```sh
cd "$HOME/Library/Application Support/UntaggedReview"
ls -1t releases
printf 'Retained release ID: '
read -r release
/usr/bin/python3 - "$release" <<'PY'
import fcntl, os, sys, tempfile
from pathlib import Path
with open(".publish.lock", "a") as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    name = sys.argv[1]
    target = Path("releases") / name
    if name != Path(name).name or not (target / "version.json").is_file():
        sys.exit("Unknown release ID")
    with tempfile.TemporaryDirectory(dir=".") as temp:
        link = Path(temp) / "current"
        link.symlink_to(target)
        os.replace(link, "current")
PY
curl --noproxy '*' -fsS https://erasure.exmachina/version.json
```

## Roll back the gateway addition

For the 2026-12-19 rename from `redacted.exmachina` to `erasure.exmachina`, use `ExmachinaDomains/backups/before-erasure-20261219T120000Z/`. The private backup before the 2026-12-07 rename (`untagged.exmachina` → `redacted.exmachina`) is `ExmachinaDomains/backups/before-redacted-20261207T165607Z/`. The original pre-installation backup (2026-11-22) is `ExmachinaDomains/backups/before-untagged-20261122T140750Z/`. Each contains the config, proxy source, binary, leaf certificate/key pair and README in their original relative paths. Keep them inside the gateway's private folder.

To undo only the latest rename, restore the 2026-12-19 backup and restart only the gateway. The commands below undo the original installation. If the gateway has changed since installation, preserve the later changes by removing only the Untagged route and hostname from the current config and source. Follow the test and rebuild procedure in the gateway README in that case.

```sh
(
  set -e
  cd "$HOME/Library/Application Support/ExmachinaDomains"
  backup=backups/before-untagged-20261122T140750Z
  for file in config.json source/proxy.go certificates/server.crt certificates/server.key README.md bin/exmachina-domains; do
    cp -p "$backup/$file" "$file.restore-untagged"
    mv -f "$file.restore-untagged" "$file"
  done
  launchctl kickstart -k "gui/$(id -u)/local.exmachina.domains"
)
```

Wait for `http://127.0.0.1:43830/status` to return `ready`, then check each prior HTTPS root against the [installation receipt](../../output/handoff/2026-11-22-claude-to-codex-T7.md). To retire the static service, unload `ai.deus.untagged-review` with `launchctl bootout "gui/$(id -u)/ai.deus.untagged-review"` and move its plist from `~/Library/LaunchAgents/` to the private publish folder before the next login.
