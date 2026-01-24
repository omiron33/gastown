# HUD Mock Verification

## Goal
Confirm HUD reacts to quest + trace mock states without altering core app state.

## Steps
1. Run the dev server: `npm run dev`.
2. Visit the hub route with HUD mock enabled: `http://127.0.0.1:5173/hub?hud=mock`.
3. Confirm the HUD shows the mock quest title ("Echoes in the Yard") and trace tier ("warning").
4. Toggle to a non-mock URL (remove `?hud=mock`) and confirm HUD reverts to live state.

## Notes
- The mock flag is only active in `import.meta.env.DEV`.
- Mock data is sourced from `src/app/hud/mock.ts`.
