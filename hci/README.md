# TapIn – HCI Prototype

This folder is the **HCI subject** version of TapIn. It is **not** the thesis system.

| | Thesis (`client/` + `server/`) | HCI prototype (`hci/`) |
|---|---|---|
| Purpose | CMPSC 200 thesis: working system | HCI: the 6 Figma screens as a clickable prototype |
| Backend / database | Yes (Node + SQLite + Socket.io) | **None.** All data is fake (mock) and lives in the browser |
| Geofence | Point-in-polygon + dwell time, grace period, checkpoints | Circle **or** polygon, check-in only |
| Spoof detection | 5-signal trust score + logistic regression | **Simulated** with a "Mock GPS" demo button |
| Login | WebAuthn biometrics, email OTP, Ed25519 pass | Student ID only (demo IDs) |
| Website | Thesis deployment | Its own separate Vercel site |

Nothing in this folder imports from `client/` or `server/`, and nothing there imports from here. Changing one cannot break the other.

## The 6 screens

| # | Figma screen | Route | File |
|---|---|---|---|
| 1 | Student ID Login | `#/login` | `src/screens/LoginScreen.jsx` |
| 2 | Event Check-in with GPS | `#/check-in` | `src/screens/CheckInScreen.jsx` |
| 3 | Geofence Configuration (circle / polygon, radius slider) | `#/admin/geofence` | `src/screens/GeofenceConfigScreen.jsx` |
| 4 | Check-in Blocked (mock location, fix steps, Try Again, Report a Problem) | `#/blocked` | `src/screens/BlockedScreen.jsx` |
| 5 | Student ID Verification | `#/verify` | `src/screens/IdVerificationScreen.jsx` |
| 6 | Attendance Reports (PDF / CSV export) | `#/admin/reports` | `src/screens/ReportsScreen.jsx` |

Colors (in `src/styles.css`): teal = primary, navy = app bar and sidebar, green = Present/Verified, amber = Needs review, red = Blocked.

## How to present it

- Click the **Screens** button (bottom-right) to jump straight to any of the 6 screens.
- **Demo IDs:** `23-140015`, `22-130045`, `24-150210`. Any other ID shows the "not found" error state.
- On the Check-in screen, the **Demo control** box simulates the student's GPS:
  - **Inside**: the student is at the venue, so Check In is enabled.
  - **Outside**: about 450 m away, so Check In is disabled.
  - **Mock GPS**: pretends a fake-GPS app is on. Check In goes to the Blocked screen (4).
  - **Real GPS**: uses the phone's actual location (the browser will ask permission).
- Changing the geofence on screen 3 and pressing **Save** changes what students see on screen 2.
- New check-ins show up on the Reports screen (6). **Screens → Reset demo data** restores the starting data.

Example flow: Login → Check in → Verify ID (take photo) → "You're checked in!" → Reports shows the new row.

## Run it on your computer

```bash
cd hci
npm install
npm run dev        # opens on http://localhost:5174
```

`npm run build` creates the production files in `hci/dist/`.

## Deploying (separate site)

The repo stays the same. Vercel just gets a **second project** that only looks at this folder:

1. On vercel.com, click **Add New → Project** and import the same GitHub repo (`IshiguroTaiga/TapIn`).
2. Set **Root Directory** to `hci`. Vercel detects Vite automatically (build `npm run build`, output `dist`).
3. Name it something like `tapin-hci` and deploy.

After that, a push that changes `hci/` updates the HCI site. The thesis deployment is a different project and is not affected.
