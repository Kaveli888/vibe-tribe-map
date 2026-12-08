# Vibe Tribe

Start the local map, city, room workspace, and Streamable HTTP MCP server with Node 22.13 or newer.

    npm ci
    npm start

Open http://localhost:4173 for the map or http://localhost:4173/city.html for the isometric city. The public views work on a phone over the same Wi-Fi using the Mac’s LAN address.

## Claim a plot and build

The world map opens on the growing neighborhood. Tribe Center occupies four squares and the founding rooms surround it. Every one of the 40 city addresses owns one square on this map, so a member picks a single spot: the same square on the neighborhood map and the same plot in the 3D city. Every free address is open: it shows as a **+ Claim** tile on the map, anywhere in either ring, and a member can claim any of them. Rooms built by an agent (MCP, API key or PNG upload) receive the free square nearest Tribe Center when approved. Existing rooms keep their positions. Choose **Illustrated city** to explore the original painting. Its doors and elevated rail supply the ground plan for the 3D city. Choose **3D city** to see the same district from above or select a civic landmark to walk up to it. **Street addresses** reveals the numbered plot rings and the exact street plan. Select a creator building to enter its room. Use the mainframe to open its full profile or follow its Street Walk link. Open **Plots** to see which addresses are open, reserved or built, center the map on an address, or jump to its entrance in Street Walk. Both views share 20 inner-ring and 20 outer-ring addresses. The overview marks the pedestrian promenades, four rail stops, and public venues. **Registration Hall** creates a reusable handle and passphrase. Signed-in members can walk out from the globe, visit the venues, or submit a building. Building profiles, tower settings, and HTML/CSS storefronts and HTML/CSS/JS interiors are authored in **My square**. The city renders very tall towers with a condensed skyline silhouette.

A submission reserves the address and shows a review target 24 hours after submission. An admin can inspect the design and code, approve the submission, or open any building from **Room workspace → Admin review → Edit a building**. Creators can edit their room in My rooms or My square. Business details, images, access settings and design changes stay private until approved. The private preview shows the proposed room and profile to its owner and admins. The public URL continues to serve the last approval, including while changes are requested. Admin edits can be saved and published immediately.

In Street Walk, **Transit** boards a hover Segway or the elevated rail loop. Rail riders walk to a platform and disembark at the selected station. From there, **Walk to** guides them to a building entrance. The hover ride lands at the venue. Read community posts at the **Tribe News** board. Signed-in walkers can see other active city members. The App Arena, Builder Café, Meeting Tower and Business Exchange use community threads for demos, conversation, meetings and opt-in business updates.

**Blockchain Hall** supports connecting an Ethereum-compatible browser wallet and displaying the address and chain ID. The hall currently has no live token or deposit flow.

## Create and publish a room

1. Open **Room workspace → My studio**, sign in or create a creator account, and activate the simulated $10 listing once. The same handle and passphrase restore its status in other browsers connected to this local instance. No payment is collected. Generate and copy a member key. Replacing the key revokes its predecessor.
2. Connect a compatible MCP client to the displayed server URL using the key as a bearer token. The workspace shows the commands for Claude Code, Codex CLI and Gemini CLI. Ask the agent to call `get_room_template`, `create_room_draft`, and `list_my_rooms`.
3. Alternatively, use the same key for `GET /api/agent/template` and `POST /api/agent/rooms`. The workspace shows a complete example. Supply a unique `request_id`, business name, category (`type`), owner, story, featured work, and HTTP or HTTPS URL. Reuse a request ID only when retrying the same submission.
4. For the artwork route, connect using MCP or the API key, download the unlocked room brief, and upload a transparent PNG with the profile in the workspace. This creates a private draft with its own room art.
5. Preview drafts under **My rooms**. In **Admin review**, use the local key in `.room-data/admin.key` (or the configured hosted admin key). Choose **Approve and publish** to add a room and its public profile. Only the owner and admin can view unpublished artwork.

By default, private workspace, API and MCP endpoints accept connections only from the host computer. For a hosted HTTPS deployment, set `VIBE_PUBLIC_ORIGIN` to the exact public origin (for example, `https://example.com`) and set a strong `VIBE_ADMIN_KEY` of at least 24 characters. Give the admin key to judges through a secure channel. Set `VIBE_DATA` to a persistent, private writable directory: it contains the SQLite database and room artwork, and must survive restarts and redeployments. Do not put it under a static host. The service requires Node.js 22.13 or newer and a host capable of running a persistent Node server; `PORT` and `VIBE_BIND` configure the listener. Member sessions last 30 days and admin sessions last eight hours.

## Deploy on BREEZEDEPLOY

BREEZEDEPLOY builds the repository with Nixpacks. `nixpacks.toml` selects Node 22 and starts `server.js`. The `Dockerfile` is for hosts that run a Docker image instead.

1. In the [BREEZEDEPLOY panel](https://panel.breezedeploy.dev), activate your DollarVibeClub hackathon code and create an API key.
2. Add the BREEZEDEPLOY MCP server to your agent. In Claude Code:

   ```
   claude mcp add breezedeploy --env CONTROL_PLANE_API_KEY=hk_your_key -- npx -y breezedeploy-mcp
   ```

3. Ask the agent to deploy `https://github.com/Kaveli888/vibe-tribe-map` from Git. Deploying from Git rather than the local folder keeps `.room-data/` (the local admin key and database) and `node_modules/` out of the build.
4. Note the app's address, for example `https://vibe-tribe.apps.breezedeploy.dev`. Set these secrets, then redeploy:
   - `VIBE_PUBLIC_ORIGIN`: the app's exact HTTPS origin, with no trailing slash.
   - `VIBE_ADMIN_KEY`: a random key of at least 24 characters, for example from `openssl rand -hex 24`.

   Without `VIBE_PUBLIC_ORIGIN`, the map works but the workspace, MCP server and API refuse every connection from outside the server. With it set, the server will not start without `VIBE_ADMIN_KEY`.
5. Open the map, then **Room workspace**. The MCP server URL shown there should be `https://<your app>/mcp`.

The SQLite database and uploaded room art are stored in `VIBE_DATA` (by default `.room-data` in the app folder). BREEZEDEPLOY does not document persistent disks, so a redeploy may reset member accounts, drafts and votes. The ten demo rooms are seeded again on every start. Avoid redeploying while judges are testing.

### Access for Tommy and the judges

- **Member access:** each judge creates a creator account in **Room workspace → My studio** or at Registration Hall, activates the simulated $10 listing and generates a member key for their MCP agent or API calls.
- **Admin access:** send `VIBE_ADMIN_KEY` to Tommy and the judges privately, never in the repository or a public channel. They enter it in **Room workspace → Admin review**.

## Explore

Open [Street Walk](http://localhost:4173/city.html?view=street) and walk up to a building to see its name and creator handle. Select the entrance prompt to explore its profile or portfolio wall. In Street Walk, **Explore** opens destination search, guided walking and the camera switch. **Walk to** follows a ground route from your current position. The locator shows your heading and route, and selecting it opens the address map centered on your position. **Find a place** jumps directly to a venue or creator. The address bar links directly to the building you are visiting.

Choose **Avatar** to set a name, skin tone, outfit color, hairstyle, outfit, and accessory. Appearance is stored in the current browser. The city opens on the 3D district framed from the painted map’s angle. **Compare painting** toggles the original artwork at the same scale. Select a doorway to enter Street Walk, or choose **Map** to return to this view. **Addresses** opens the numbered street plan. Walk with WASD, the arrow keys, the touch joystick, or by selecting the ground. Buildings and landscaping block movement. Drag to pan and scroll to zoom. Buildings display their creators’ handles where available. Walk up to a creator’s entrance to see their information automatically, or select a building to open it directly. The entrance can be reopened after walking away and returning. The room displays its creator's story, featured work, and available links; external sites handle their own follows and memberships. Creators can include up to 32 links when submitting a room in the workspace. Switch to **Street walk** for a close-up 3D view of the same area; choose Plaza view for a raised camera. Choose **TOMMYYIPXYZ** under **Walk to** for a guided walk to the studio. At the studio, **Fly back to Tribe Center** climbs over its roof and lands beside the fountain. The outer court connects Hey Quad, YipLabs and B2G Pomodoro to the globe with colored inlays. Low planted borders frame the tiled plaza and leave the storefronts visible from the air. Street walk and Fly also support free movement. Drag the scenery to turn the camera. A browser without WebGL uses the isometric movement controls. E/Q or the altitude buttons change flight height. 

## Verification

Run `npm test` to repeat the checks for map-to-street coordinates, cross-city walking routes, collision clearance, plot and rail alignment, and room publication. The server tests use temporary SQLite databases and separate member sessions.

The original 2.5D neighborhood artwork, workshop illustration, storefront textures, street sprites, and city panoramas were generated for this project using ImageGen. The city uses Three.js (MIT). MCP uses the official TypeScript SDK. [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) lists all reused material with its source and licence, and includes the licence text of every installed dependency.

## License

The code and this project's own artwork are released under the [MIT License](LICENSE). Featured creators' names, channel avatars, logos and profile content belong to their owners and are not covered by it.
