# Fazuul · Meridian

An independent multiplayer 3D adaptation of the Galacticomm BBS adventure. Everyone in a world shares the same island, loose parts, vehicles and puzzles. The adventure uses 353 location records. You can explore alone or with up to 32 connected guests. The final cooperative puzzle takes at least three people.

![Two guests at the spaceport gate](resort/alpha/site/gate.jpg)

## Play on your computer

Use a recent Node.js release with built-in SQLite (22.16 or later, tested on 26). From the project root, run

```sh
cd resort
npm ci
npm run field
```

Open [the spaceport](http://127.0.0.1:4210). This guest server binds to loopback and stores its world in `resort/field/meridian.sqlite`. It is for local play. Keep it private. The host below provides a separate world, accounts and access controls.

## Arriving on Fazuul

You booked seven days on Fazuul, an alien resort planet. The brochure promises return travel. Choose **Beam down** and see who’s waiting for you. Turn the page if you’re on a phone, then **Take my ticket** when you’re ready.

To head straight into the city, press **Esc**, choose **Skip** or start walking. Your ticket stays with you. Returning guests resume where they left off. On the Spaceport Tarmac, open **Help → Replay welcome** or visit the guestbook by the west gate. You can reread the note from your standby pass, or from Help when you’re away from the port.

## First walk

Your standby pass folds into a paper plane. Follow it to a loose part, or tap the gold letter on the compass to walk one street. The ticket opens the relevant object or a short description of the next turn. After a discovery, open the notebook and tap the stamp to choose another lead. Other guests can pick up the parts you see and change the route. If the city has run out of matching parts, follow the voices for a clue. Pick **Build a device** again to look for a pair. If the streets are still bare, the plane takes you as far as a jungle gate.

Tap **×** to put the pass away. Returning guests can opt in from **Help → Follow my ticket**. If you have a stamp, use **Standby pass** in Help or the stamp in the notebook. A destination you mark on the map takes priority. The plane stays inside the city gates.

Walk west through the circular gate. On a computer, hold **W** to walk. **Left-drag** to look around without changing course. Release while walking to ease the camera back. When stopped, release the left button and press **W** to walk the way you’re looking. **A/D** sidestep and **S** backs up. **Right-drag** to turn your guest toward the view. Hold **both mouse buttons** to walk and steer. Release either to stop mouse walking. Turn left with **Q** and right with **E** or **R**. Click objects, machines or guests to interact. Press **F** or **Space** for the nearby action. To walk by clicking a path, turn on **Help → Mouse look → Click paths to walk**. On a phone, use the left stick, drag to look or tap a path to walk. The compass works on both. Tap the player count for profile settings.

Tap the compass center or press **M**. Choose a visited place on the map or search by name or district. If you know a station code, the search also recognizes it for a place you’ve visited.

Follow the trail through the jungle or steer freely. Forks reconnect, and you can walk back the way you came. Repeated names and a blank map make it easy to get lost. Try remembering a patch of red trees, the sound of rain or the shape of the city wall.

Boots vary in pressure and scuff as you walk. They leave short-lived prints in wet earth. Listen for the rustle of nearby guests brushing past the fronds. The game respects reduced motion and the Effects volume setting.

Audio starts on your first interaction. Tap the speaker to mute. In **Help** (**H**), set **Music**, **Effects** and **Voices** separately, or pick one of seven scores. Under **Guest**, preview either voice, select **Captions only** or turn thoughts off. Only you hear your guest’s thoughts. You can keep them off and still hear the machines and the spoken clues. **By location** follows the current region. Jungle tracks alternate over time, so a change in music gives away nothing about your route. The browser remembers these settings.

Visions stay open until you dismiss them. Scroll to read a longer passage. A statue speaks to everyone present, while the orb and the Hall of Voices speak only to the listener. Open the notebook with **G** to replay your recorded clues and visions without taking another turn. If an object vanishes from your pack, watch for its original slot number and a brief outline.

**Umflungoo** is an optional word game in the Hall of Umflungoo. Offer a mongoo, then yell guesses. Letters in the right positions stay lit for everyone in the room. The first guest to yell the full word gets a flungoon. Crack it for 2, 5 or 12 crackers. Tap another guest in the room to pay for a part, a hint or help. Agree on the exchange first. Each guest keeps at least one cracker when paying. You can escape without any crackers.

In the cinema, the projectionist and audience share one clock. The audience gets the film dialogue and captions. Arrive late or turn audio back on and the show carries on from that moment. Tap the screen for the text. A machine in a neighboring room may call through the wall. Private readings stay with the guest holding the device.

## Meeting other guests

Face **West / City** on the Spaceport Tarmac. The striped kiosk on the left holds the **Guestbook**. Leave a welcome, a question or a plan for your next visit. The **Departures** board on the right cycles through the last ten flights home. Tap it to read the full list and times. An empty board means nobody on this island has escaped yet.

Tap the online count, then **Find a crew**. Choose **Go exploring**, **Work on a puzzle** or **Attempt a flight**. Other guests can answer on the radio or tap your suit and choose **I’ll join**. Meet at the tarmac. A call lasts ten minutes and ends if its guest disconnects or cloaks. Radio calls show the plan and crew names. They leave your position, pack and map private.

In the jungle, look for a copper plate with a quill beside a ruin. Tap **Trail marks** to read or etch a note. The old inscriptions still have their own controls. The port keeps 24 notes, and each of the 15 plates keeps five. Each guest gets one entry per place. You can edit or erase yours, hide a writer across the island or show hidden writers again. Keep personal information and puzzle solutions off the public pages.

Some experiments leave traces for up to twelve hours. Look for a crescent of disturbed dust, torn tickets or a few bright drops. Inspect the area to read the evidence. It gives away neither a name nor a solution.

Pause near the freenish in clear weather. A lantern ray may come to investigate. Try walking toward it. Shafts of light and pollen give way to showers that travel across the island. Under cover, the sound changes. The original storm and the sounds that point to clues keep their own rules.

## Host an invitation-only island

From `resort` after the install above, run

```sh
npm start
```

Open the [host dashboard](http://127.0.0.1:4281/) on that computer. Choose **Create invite**. Use one for yourself. The default allows a single new guest and expires in seven days. Copy the link or code before closing the dialog. Only its hash is saved. Each person chooses a guest ID and password. Use the same ID and password at any new address to resume. Starting on a second device moves your active guest there.

To let friends outside your network play, stop the local alpha with Ctrl+C. Install [cloudflared](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), then run

```sh
npm start -- --tunnel
```

The dashboard shows the new HTTPS address after a live check succeeds. Send new guests an invite link. Returning guests only need the address. Never share your dashboard. Connections go through a temporary Cloudflare Quick Tunnel to the player listener only. The address can change after reconnects. The host computer needs to stay awake and online. Stop with Ctrl+C to end access. The server never needs a Cloudflare account, voice API, or payment for local play.

This is a small private alpha. The landing page and source archive are publicly readable when the tunnel is open. Registration requires a valid invitation. Use a trusted machine. **Anyone with local access to the host's loopback ports can administer the island.** Do not forward either port, run on a shared computer, or put the dashboard behind a tunnel. The dashboard checks the Host and request origin. Each island must run as a single process. The server limits new connections, sign-ins, message sizes, and per-connection rates.

### Fixed HTTPS address with Docker

The Compose example uses a dedicated, remotely managed Cloudflare Tunnel. The game has no IP network. It listens on two private Unix sockets. Only the player socket is shared with the connector. The host dashboard stays on a separate mount. Both containers run as user 1000 and publish no ports.

On a Linux Docker host, build from a clean Git release. Set `FAZUUL_DIR` to an absolute, private path outside the checkout, owned by UID 1000. Supply the connector's `TUNNEL_TOKEN` to the tunnel through your stack environment or secret manager. Never type the token into a command, put it in a file or include it in the game image.

```sh
export FAZUUL_RELEASE=$(git rev-parse HEAD)
export FAZUUL_DIR=/srv/fazuul
export FAZUUL_PUBLIC_ORIGIN=https://play.example.org
install -d -m 700 "$FAZUUL_DIR" "$FAZUUL_DIR/island" "$FAZUUL_DIR/player" "$FAZUUL_DIR/host"
git archive "$FAZUUL_RELEASE" | docker build -t "fazuul-meridian:$FAZUUL_RELEASE" -f resort/alpha/Dockerfile -
```

1. For a migration, stop the previous game, check the SQLite database, then copy `island.sqlite` and `backups/` into `$FAZUUL_DIR/island`. Preserve private permissions. Keep a rollback copy. For an entirely new world, set `FAZUUL_REQUIRE_SAVE=0` for first launch only. Return it to `1` after saving the world.
2. Configure the tunnel with the exact player hostname and service `unix:/run/fazuul/player/http.sock`. Leave the request Host unchanged. Use `http_status:404` as the final rule. Point the proxied DNS record at that tunnel and require HTTPS. The origin checks the hostname, HTTPS forwarding header, client address and request origin.
3. Run `docker compose -f resort/alpha/compose.yaml up -d` or deploy that file as a standalone stack. Set `FAZUUL_REPOSITORY` to the public GitHub commit URL if available. The startup source archive includes the Dockerfile and Compose template. The image already contains the game audio.
4. Check the public `/api/status` response, game sign-in and WebSocket. The local health check tests the player socket only. Public requests to `/control` and `/desk.js` must fail.
5. Open the dashboard from a trusted computer using SSH. Adapt the path below to the host. Keep the connection open while using [the private dashboard](http://127.0.0.1:4281/).

```sh
ssh -NT -o ExitOnForwardFailure=yes -L 127.0.0.1:4281:/srv/fazuul/host/http.sock server
```

Back up the game before updating. Stop the existing game before attaching another container to the same island. A new hostname requires players to sign in again. Their accounts, invite codes and progress travel with the database.

### Host controls and data

- **Guestbook and jungle inscriptions** lists current public notes. Use **Remove** to erase a revision for all readers. Check the display name and text before confirming. A new edit has a new ID, so a stale dialog cannot erase it.
- **Rescue** sends a guest back to port with their pack, including at next login for an offline guest. **Sign out** ends current sessions. **Suspend** also blocks sign-in. **Recovery link** creates one password reset valid for 30 minutes. Only send it after verifying the recipient. Using it revokes existing sessions.
- **Pause island** disconnects players and keeps their saves. **Reset island** requires a typed confirmation. This makes a verified snapshot and clears world and character progress, retaining logins. Use it deliberately.
- **Back up now** makes a transactionally consistent SQLite snapshot and checks its integrity. The latest 14 daily copies and all manual, pre-reset and pre-restore copies are kept under the host’s data directory. These are local copies. Keep a private, encrypted off-device backup for disk failure. Backups contain private account data and hashes.
- The default data directory is `resort/alpha/.runtime/alpha`. Set `FAZUUL_HOME` to a private absolute path to move it. `PORT` and `HOST_PORT` default to 4280 and 4281. Both bind only to 127.0.0.1. You can set `FAZUUL_REPOSITORY` to the HTTPS GitHub URL of your release. Use the same settings after each restart.
- To restore, stop the server, then run `cd alpha` from `resort` and `node restore.js BACKUP_FILENAME.sqlite --confirm` with a filename from your own backups directory. The tool checks the copy, saves the current world, invalidates sessions and unused invites in the restored data, and restores the old world and account records. Passwords and suspensions also roll back. Check access before reopening.
- Guest IDs, password verifiers (scrypt), hashed sessions, recent play times, progress and in-game state are stored locally. Signed notes and the ten most recent departures are saved with the island. Older snapshots may contain erased notes. The application keeps no chat log or history of crew calls. Cloudflare handles remote connections. Give players a way to contact you if they need assistance.

## Jungle layouts

The default **physical jungle** joins 284 outdoor locations with 403 two-way trails. They form 120 independent circuits. Paths in the forest can differ from old walkthroughs. Nine previously empty clearings moved. Every landmark, puzzle site and starting item stays in place. The three approaches to the spaceport converge at one entrance. The force field still allows travel only toward the tarmac.

To use the historical compass table, start the server with `FAZUUL_JUNGLE=original`. For Docker Compose, set it in the stack environment and redeploy. All players share the same layout. Keep the same database and refresh open tabs when switching. Guests on a retired trail resume at its mouth in their saved clearing. The original layout also offers **Manual** and **Straight** views in Help.

For a quick walk near the derelict, run `npm run preview:jungle` from `resort/field` and open [the wreck](http://127.0.0.1:4230). This uses a disposable in-memory island.

## Development

```sh
# From resort
npm test
cd alpha
npm run check
cd ../field
npm run mouse
npm run community
npm run habitat
npm run trails
npm run jungle
npm run crossings
npm run underfoot
npm run shadows
npm run places
npm run lift
npm run passage
npm run visions
npm run experiences
npm run moments
npm run workings
npm run screenings
npm run transfer
npm run welcome
npm run first
npm run audio
```

The browser tests use Playwright with a local installation of Chrome. Set `WEBKIT=1` and install Playwright's matching WebKit build for the mobile engine checks. Tests use disposable databases. No production login is needed.

Run `ISLAND_PREVIEW=1 node test/reel.js island.mp4` from `resort/field` to capture the one-minute island tour with Chrome and FFmpeg. Choose a fresh output filename. The recording uses a disposable world, example departures and an accelerated rain front.

The JavaScript client renders the world in Three.js. The Node server runs the rules and sends WebSocket updates. The editable tables under `data/` include spoilers. The maps and messages were transcribed from a user-supplied MajorBBS archive, with earlier reference tables from the published GALFAZ work. The game does not run legacy binaries. The optional historical importer `source-material/read-map.mjs` documents the table format and requires the specific original archive and its extracted files. They are unnecessary to play or modify this release.

The game includes seven scores, ten device performances, a resort welcome, eight travel announcements, fifteen spoken clues, twelve cinema scenes, twenty-one room voices and six guest thoughts performed in two voices created with ElevenLabs. The recordings play locally with no audio service or API key. No player text is synthesized. The recordings are for use with Fazuul · Meridian only, including forks and modified versions. See the [game audio terms](resort/field/audio/README.md) for the exact scope and how to replace the recordings.

Generate the spaceport film using `npm run trailer` from `resort/alpha`. The script uses the actual game, Chrome and FFmpeg. Supply a fresh output directory as an argument to record another take.

## Source and license

See [NOTICE.md](NOTICE.md) for credits, changes and third-party licenses, and [LICENSE](LICENSE) for the code’s GNU Affero General Public License v3. The [game-only audio terms](resort/field/audio/README.md) apply solely to the recordings. Anyone who plays over a network can download the matching game source directly from the landing page. The host builds that archive at startup from the explicit file list in `resort/alpha/bundle.js`. Update the list when adding code. Restart the service after changes. Do not include passwords, invites, databases, private assets or local configuration in a source release.
