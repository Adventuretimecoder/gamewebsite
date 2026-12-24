# Makoria

A site where people build, publish and play 3D games, with its own browser-based engine and Studio. It runs on ordinary PHP and MySQL hosting, including InfinityFree, and has an Android app for playing the games.

**[Download everything](https://github.com/Adventuretimecoder/gamewebsite/releases/latest/download/Makoria-Everything.zip)** · [Android app](https://github.com/Adventuretimecoder/gamewebsite/releases/latest/download/Makoria.apk) · [New website](https://github.com/Adventuretimecoder/gamewebsite/releases/latest/download/makoria-full.php) · [Website update](https://github.com/Adventuretimecoder/gamewebsite/releases/latest/download/makoria.php)

Makoria is independent and isn't connected to Roblox Corporation. It can't open or run Roblox games.

## Install

1. Create an empty site and a MySQL database on your host.
2. Upload `makoria-full.php` and open it in your browser.
3. Enter the database details and choose your owner login.

It needs PHP 8.0 or newer. More detail is in [docs/START-HERE.txt](docs/START-HERE.txt).

The app reads your site's address from [site-address.txt](site-address.txt). Put yours there after installing.

Games are played in the app only. Building and the staff panel are on the website.

## What's in it

| Folder | Contents |
| --- | --- |
| `engine/` | Renderer, runtime, script language, Studio and starter games |
| `site/` | The PHP website. `site/assets/engine.js` and `studio.js` are built from `engine/` |
| `android/` | The Android app |
| `tools/` | Packs `site/` into the one-file installers. `makoria.php` only has what changed since the release in `base.json` |

### Engine
WebGL2 renderer with instancing, soft shadows, 18 procedural materials, day and night, water, bloom and generated terrain. Physics, characters, enemies and tools. Scripts run in their own interpreter, so a creator's code can't reach the page, the network or anyone's account. Rigid bodies use [cannon-es](https://github.com/pmndrs/cannon-es) (MIT).

### Live servers
`site/app/worker.js` runs on Cloudflare's free plan (Workers and Durable Objects). The owner pastes an API token once under Staff panel, Server setup, and the site uploads it. Joining and staff commands use passes signed by the site and carried by the browser, because InfinityFree doesn't let sites contact workers.dev. Without it, games are single player.

### Site
Accounts with two-step login, avatars, marketplace with a currency ledger, friends, filtered chat, communities, creator teams and versions, help center, tickets answered by an AI assistant, account tools unlocked by an emailed code, reports, appeals, and a staff panel with 25 roles, approvals, emergency switches and a tamper-evident audit log.

## Not built yet

- Fully shared worlds. Players on a server share movement, tools, vehicles, chat and map enemies. Coins, doors and enemies made by scripts are per player unless the creator shares them with `server`.
- Trading, parties and group chats.
- Uploading audio or outside 3D models.
- Splitting tickets or cases, saved filters, reply-time targets and staff training cases.
- Translations.

The privacy notice and terms are drafts. Get them checked before opening sign-ups to the public, especially if children may join.

## Build it yourself

```
cd engine
npx esbuild main.js --bundle --minify --target=es2021 --outfile=../site/assets/engine.js
npx esbuild studio.js --bundle --minify --target=es2021 --outfile=../site/assets/studio.js
cd .. && php tools/build.php
```

Pushing to `main` builds the app and the installer and publishes both as a release.

## Version 2

- `engine/mesh.js`: triangle meshes, extra shapes, cut/join, bend/twist, file import (OBJ, GLB, GLTF, STL), collision
- `engine/net.js`: playing on a live server, and the staff viewer for live games and replays
- `engine/models.js`: 34 ready-made models, including drivable vehicles
- `engine/workshop.js`: Studio's modeling, arranging, land sculpting and model library tools
- `engine/clothes.js`: the clothing maker. Build it like the others: `esbuild clothes.js --bundle --minify --target=es2021 --outfile=../site/assets/clothes.js`
- `site/app/make.php`: held pictures, clothing, shared models, My reports
- `site/app/mod.php`: queues, evidence, approvals, rules, training, quality checks, access

Uploaded pictures wait in `site/app/held` until a person approves them. Still not built: multiplayer, trading, parties, group chats, uploaded audio, and pictures or textures on imported models.
