# Sigenergy TC 0.2.14 · Public Beta

## AU/NZ Cloud region fix

TC now offers **Australia / New Zealand (AU/NZ)** in new setup, Cloud configuration and reauthentication. It uses region code `aus`, the separate `https://api-aus.sigencloud.com/` API and matching request headers. APAC remains a separate region. Existing saved selections, integration entries, dashboards and control permissions are not automatically changed.

The Cloud session, owner-control binding and shared setting provider all accept AUS. Region validation uses one catalogue to avoid accepting login but rejecting later controls. The pinned Cloud library moves from 0.1.7 to [0.1.8](https://github.com/solidfox/sigenergy-cloud/releases/tag/v0.1.8), the smallest update containing AUS support. Existing manual-control duration limits remain unchanged.

This addresses [issue #25](https://github.com/mbsintegrations/HomeAssistant-Sigenergy-TC/issues/25).

## Correct a previously selected APAC region

1. Install **0.2.14** from **Settings → Updates** / Marketplace, or update in HACS on older HA. Restart Home Assistant and refresh the browser/tablet or Companion App.
2. Open **Settings → Devices & services → Sigenergy TC → Configure → Configure Cloud**.
3. Select **Australia / New Zealand (AU/NZ)**, enter your own mySigen credentials, accept the optional unofficial interface and submit. Keep the existing entry and dashboards. If no entry was created because initial setup failed, select AU/NZ in that setup wizard instead.
4. Confirm Cloud connects to the intended plant. HA reauthentication also offers region correction and still rejects a different returned plant.

See the [full installation and region guide](installation.md#cloud-region-selection). Manual installation uses `sigenergy-tc-0.2.14.zip` and `SHA256SUMS.txt` attached to this release.

## Validation and limits

659 backend tests and 449 frontend tests pass, with Ruff. New regressions exercise the installed SDK's synthetic authentication/read routing and headers for AUS, EU, US, APAC and China; setup/options/reauthentication selectors; saved-region defaults and sibling settings; rejection of a different plant; control-session region identity; and unchanged duration rejection before any HTTP operation. The upstream SDK emits an aiohttp BasicAuth deprecation warning during these synthetic login tests; tests pass and this does not change supported runtime dependencies.

Isolated HA Test on Core 2026.10.1 loaded the candidate with a synthetic entry and locked writes. Its actual setup and Cloud options schemas both exposed the labelled AUS choice. Chrome confirmed the native setup form and regional guidance. Temporary flows were cancelled, the synthetic entry returned to disabled and Test was stopped. The real Test plant entry stayed disabled; production HA and the plant were untouched. Official HACS/Hassfest checks must pass before publication.

No real AU/NZ account was used. Successful software validation does not prove authentication on the reporter's account; confirmation from the reporter remains outstanding after publication.
