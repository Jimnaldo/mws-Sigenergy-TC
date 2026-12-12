# Troubleshooting

## Energy totals missing on earlier dates

Update to **0.2.15** or later, restart HA and refresh the browser/tablet or Companion App. Releases through 0.2.14 displayed historical Energy selectors without connecting them to a totals loader. Keep your existing integration and dashboard; do not reset energy baselines or remove the entry.

Check the selected timezone/date and Cloud connection. Historical Day totals come from daily energy buckets, not the power chart. With local Modbus only, enable Recorder for TC's plant cumulative energy sensors and allow statistics to accumulate. Missing pre-installation history or a gap remains unavailable; a zero is shown only when measured. **Recorded from** shows shorter Cloud coverage. See [historical energy totals](user-guide.md#historical-energy-totals).

| Symptom | Check |
| --- | --- |
| Integration not in picker | Correct `custom_components/sigen_hybrid` directory; restart; minimum HA version; installation log |
| Card not in picker | Refresh browser; check exactly one JS module resource; storage registration versus YAML resource configuration |
| Wrong/missing entities | Select the correct entry in the visual editor; verify entity-registry mapping and disabled entities; do not guess renamed entity IDs |
| Modbus unavailable | Installer enablement, actual host/port/unit, LAN reachability, sole/shared-client declaration and transport trace |
| Cloud login failed | Region/account/access and safe error category; failure is not automatically proof of a wrong password |
| Too many users/429 | Stop repeated reloads/logins; allow cooldown; inspect other native app sessions; keep Modbus readings active |
| Only one forecast badge | Check each provider's current valid data; missing/stale sources are excluded from that total even if averaging remains selected |
| Daily total differs | Confirm same calendar/time zone, source, baseline and refresh time; a new HA recorder integral is not the cloud's whole-day energy |
| Slow/missing charts | Selected common period, source connectivity, provider retention, request cooldown, cached versus missing data and Recorder retention |
| Command unavailable | Owner control enablement; advertised capability; cloud connectivity; native state; exact device identity and installer limits |
| Command uncertain/recovery pending | Do not repeat blindly. Inspect native state and follow the recovery guide |
| Strategy waiting | Master/rule enabled, current start-day window, fresh SOC and strict threshold; competing priorities/manual owner override |
| Strategy paused | Owner changes were preserved. Review them before deliberately resuming scheduling |

For a report include integration/HA version, connection combination, sanitized diagnostics, expected/actual behavior and a cropped screenshot. Never post passwords, tokens, private journals, addresses or device serials. Do not delete a recovery journal or raise installer limits to clear an error. [Security reports](../SECURITY.md).

## Daily energy is missing after first installation

Modbus cumulative meters cannot establish energy since midnight when TC is first installed during the day. With Cloud connected, TC now reads the measured current-day bucket from its shared calendar-history cache, at most once per 15 minutes. It does not integrate sampled power, fabricate zero, or subtract an asynchronous Cloud total from a local lifetime meter. Established local daily counters take priority. Cloud data retains its own observation time and expires independently of live-power refreshes.

Local-only installations need a continuous midnight crossing or an explicitly verified same-plant daily/cumulative migration pair. An overnight gap cannot recover a missing baseline. Missing or predicted Cloud buckets remain unavailable; check the Cloud connection and chart history. HA Recorder cannot reconstruct a full day that it did not record.

## Tablet headers or house labels are cut off

Update the integration and reload the dashboard to obtain the current frontend imports. The full drop-in measures the host area, and Photo House preserves the artwork/label ratio. On smaller spaces, scroll inside the drop-in to reach all controls. The supported custom shell should pass its content height using `--sigen-embedded-height`; an old shell that does not render embedded cards needs its own adapter update.

## Backend updated but the old interface remains

Earlier versions retained the unversioned registered TC resource, allowing an open tablet or browser to keep the previous module graph. Version 0.2.4 and later upgrade their own resource URL automatically. Restart HA after Marketplace/HACS updates, then fully reload the web view. In HA dashboard Resources, the TC URL should match the installed version, for example `?v=0.2.8`. Do not add a second copy of the same module.

## Installed chargers missing from Photo House

Version 0.2.3 hid charger labels when no instantaneous power entity was discovered, even when the Cloud inventory listed the device. Version 0.2.4 separates installed status from telemetry availability. AC/DC labels and cables use actual inventory; missing power stays unknown. Check the discovered inventory and any explicit null/exclusion mapping if a charger remains absent.

## A strategy exists in mySigen but not in TC

Update to 0.2.7 or later, restart HA and reload the dashboard. Open Personal strategies and check **Sigenergy plant strategies**, which is separate from **Home Assistant schedules**. Native Personal Strategies are a different Cloud collection from custom operating profiles. TC reads them with the configured Cloud login; no browser session is required. Failed reads remain errors, and an empty list applies only to the active operating mode.

## A DC charger uses V2X but the charging-mode popup is blank

Version 0.2.7 reads an existing native DC mode 2 as V2X and keeps it selected instead of silently selecting Fast charging. V2X dispatch is not implemented by the ordinary charging-mode writer.

## Native strategies are visible but controls are missing

Use 0.2.8 or later, restart HA after updating, and fully reload the client. Native rule management requires an HA administrator, a connected mySigen Cloud account and enabled Cloud plant control. Modbus alone cannot manage native rules. Keep the existing entry; no developer API key or browser session is required. A rule change is confirmed only by fresh native readback. If confirmation is uncertain, inspect mySigen before trying again; writes are never replayed automatically. See [native strategy controls](native-strategies.md).

## Battery capacity or module count remains unchanged after an expansion

Use version 0.2.11 or later. Cloud capacity and topology refresh with the detailed telemetry cycle, normally every 15 minutes, using the existing login and request gate. New module entities are added automatically. Provider cooldowns can delay a refresh. Local Modbus reads aggregate battery capacity on each successful snapshot; individual module identities and measurements use Cloud.

## TC battery percentage differs from another local integration

Compare the `data_source` and `observed_at` attributes of TC's battery SOC sensor. Healthy local readings take priority. During a Modbus outage, TC falls back to Cloud telemetry at one-minute intervals while detailed reads stay on their normal interval. Two different observation times can show different SOC values during charging or discharging.

## Modbus stopped after a startup or network failure

Version 0.2.11 reconnects a disconnected client before the next read, with at least 15 seconds between explicit attempts. Check TC's Modbus connection status and request trace. A transport exception exposes its class as `last_error_type` without including the host, credentials or response text. Restoring a connection never replays an uncertain write.

## AU/NZ Cloud sign-in fails when APAC was selected

Versions through 0.2.13 did not offer the separate AUS region. Update to 0.2.14 or later, restart HA and select **Australia / New Zealand (AU/NZ)** in **Configure → Configure Cloud**. APAC targets a different server and is not automatically changed by the update. Keep the existing integration entry and dashboards. See the [region correction steps](installation.md#cloud-region-selection).

## Moving from Sigenergy Local Modbus

Running TC and Sigenergy Local Modbus against the same plant makes both share one Modbus server, which can cause timeouts and mixed-up replies. From 0.2.16, TC covers that integration's everyday monitoring sensors (PV strings, temperatures, battery health, alarms and DC charging session details). To move:

1. Update to 0.2.16 and restart once while the other integration is still enabled. TC stores the charger and inverter unit IDs it learns from it.
2. Point dashboards and automations at the TC sensors. Lifetime energy sensors read the same plant counters, so values match.
3. In **Settings → Dashboards → Energy**, select TC's grid, solar and battery total sensors. Earlier history stays recorded under the old sensors.
4. Disable the other integration first, check TC's readings for a few days, then remove it.

Charger start/stop and DC power limits written through local Modbus are not part of TC; TC's Cloud charger controls remain available.
