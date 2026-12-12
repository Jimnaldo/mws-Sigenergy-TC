# Sigenergy TC 0.2.15 · Public Beta

## Fixes

- Connect **Energy statistics** to recorded totals for **Day, Week, Month, Year and Lifetime**, including historical dates in full dashboards, embedded dashboards and standalone cards. Earlier releases offered these selectors without loading their historical totals.
- Load the **Energy Produced** Month and Year tiles from measured history. When native cumulative production is unavailable, its Lifetime tile can use measured Cloud annual buckets.
- Use measured Cloud daily/monthly/annual energy buckets. A historical Day reads its daily kWh bucket from the weekly report; it never adds up power chart samples. Today retains live daily counters, and plant-aligned native cumulative counters remain the preferred Lifetime source.
- Fall back to Home Assistant Recorder's cumulative energy changes when Cloud history is unavailable. Recorder must contain a preceding baseline and every requested day; missing history stays unavailable. No historical measurements are invented or backfilled into HA.
- Keep Home and charger consumption separate in the flow breakdown: plant Modbus load counters include charging, while Cloud reports Home and chargers separately. Today's existing Home tiles retain their plant counter meaning.
- Handle local calendar boundaries, configured week starts, daylight-saving changes, leap days, exclusive end boundaries and measured zero correctly. Cloud history starting after commissioning is labelled **Recorded from**; internal gaps remain unknown.
- Preserve the selected date, detail links and scroll position while totals arrive. Ignore delayed responses for an earlier selection. Shared bounded caches avoid repeated reads and use the existing Cloud request budget.

## Update

1. Install **0.2.15** through **Settings → Updates** / Marketplace, or update in HACS on older HA.
2. Restart Home Assistant, then refresh each browser/tablet or Companion App. If an open dashboard still uses old code, close and reopen it or refresh its frontend cache.
3. Keep your existing TC entry, entity mappings and dashboards. Open **Energy**, select a previous date, and check each period. No reconfiguration or baseline reset is needed.

Manual installation uses `sigenergy-tc-0.2.15.zip` and `SHA256SUMS.txt` attached to this release. Follow the [installation and update guide](installation.md).

## Data coverage and validation

Cloud history requires the configured mySigen connection and whatever measured history Sigenergy retains for that plant. Local history requires Recorder statistics for TC's plant cumulative energy sensors; TC cannot recover days from before they were recorded. Current periods are totals so far and can differ slightly between independently cached Cloud reports and fresh Modbus counters.

659 backend tests and 465 frontend tests pass, with Ruff. New tests cover all five periods, unit/sign conversion, DST and leap dates, week starts, gaps, unknowns, duplicates, forecasts, range ends, cumulative baselines, Home/charger separation, request coalescing, account/connection isolation and out-of-order date responses. Read-only captured live energy reports were checked across all five ranges. Isolated HA Test validates the installed bundle and synthetic read-only frontend interactions; these checks send no plant commands. See [validation scope](acceptance.md).
