# Release validation

## 0.2.15 Beta

659 backend tests and 465 frontend tests pass, with Ruff. New tests exercise the historical totals loader across all five ranges, local calendar/DST/leap boundaries, configured week starts, energy units and signs, incomplete and duplicate buckets, forecast rejection, exclusive range ends, Recorder baselines, Home/charger separation, coalescing, connection isolation, summary tiles and late date responses. Captured read-only live reports independently reconcile Day, Week, Month, Year and Lifetime values; current reports are distinct timed snapshots rather than forced equal totals. See the [release notes](release-0.2.15.md).

Isolated HA Test on minimum Core 2026.10.1 loaded 0.2.15 with only its synthetic entry enabled and live writes locked. The new totals module returned HTTP 200, native Recorder accepted the cumulative-change/kWh query, and the synthetic history route refused real Cloud access. Chrome exercised historical Day, Week, Month, Year and Lifetime, automatic production tiles, date changes and expanded details with synthetic buckets at desktop, 1024 × 768 tablet and 412 × 915 CSS-pixel phone widths. Totals and links remained usable; the phone dialog scrolled to its last controls without horizontal overflow. The real plant entry stayed disabled. The temporary fixture was removed, the synthetic entry disabled again and Test stopped. Production HA was read-only throughout; no plant commands were sent.

## 0.2.14 Beta

659 backend tests and 449 frontend tests pass, with Ruff. The installed sigenergy-cloud 0.1.8 client is exercised through synthetic HTTP for authentication and reads in all five regions, including matching endpoint/header context. Setup/options/reauthentication preserve region codes and sibling settings; changing region in reauthentication still requires the same plant. Control-session binding includes AUS and existing duration limits remain enforced. See the [release notes](release-0.2.14.md).

Isolated HA Test on minimum Core 2026.10.1 loaded the candidate with a synthetic entry and locked writes. Actual native setup and Cloud options schemas exposed Australia / New Zealand (AU/NZ); Chrome confirmed the native setup form and guidance. Temporary flows were cancelled, the synthetic entry disabled again and Test stopped. The real plant entry remained disabled, and no production HA changes or plant commands were performed. AU/NZ account login confirmation remains with the reporter.

## 0.2.13 Beta

632 backend tests and 449 frontend tests pass, with Ruff. New regressions verify that network details are denied to non-administrators before a request and after an administrator populated the cache, while other read-only presets remain available. Credential filtering covers nested lists/dictionaries and short `pwd` aliases. Frontend tests exercise the installer warning, initially disabled replacement, explicit consent, destination-change reset and refusal to save without consent, as well as ordinary page preservation. See the [release notes](release-0.2.13.md).

Isolated HA Test on Core 2026.10.1 loaded the candidate with only its synthetic entry enabled and live writes locked. Chrome confirmed the occupied Tab A7 menu warning, disabled Add button before consent, enabled button after ticking, and consent reset after changing destination. The dialog was checked at desktop and 412 × 915 CSS-pixel phone widths without saving a dashboard change. No Sigenergy error was recorded in the current Test log. The real plant entry stayed disabled; the synthetic entry was disabled again and HA Test was stopped afterward.

## 0.2.12 Beta

The planning service resolves the user-selected timezone through Home Assistant's async timezone helper, then passes the resolved object to a tariff plan that performs no timezone lookup. New registered-service regressions cover cold timezone resolution off the event-loop thread, reuse for all 48 planning slots, the spring and autumn daylight-saving transitions, and invalid timezone rejection before forecast reads. Existing tariff, planner and control tests remain in the full suite. See the [release notes](release-0.2.12.md).

625 backend tests and 447 frontend tests pass, with Ruff. Isolated HA Test on the minimum supported Core 2026.10.1 loaded the candidate and served its versioned frontend module. The actual preview service returned advisory plans using `America/St_Johns` and `Asia/Kathmandu`, with a cached Open-Meteo forecast, and rejected an unknown timezone through its validation response. No Sigenergy blocking-call warning was recorded. Plant writes remained locked and the real plant entry remained disabled; temporary forecast preferences and the synthetic entry's disabled state were restored after validation.

## 0.2.11 Beta

Live read-only diagnostics confirmed that the inverter answered Modbus requests and reported expanded battery capacity. Reloading the existing TC entry restored its local readings, matched the existing integration's SOC and capacity, and discovered the additional Cloud battery module. This established the recovery and stale-inventory symptoms on the installed 0.2.10 runtime.

The 0.2.11 fixes have regression coverage for disconnected-client recovery, reconnect pacing, preserving write behavior, added/removed Cloud modules, capacity refresh, invalid metadata, and faster Cloud fallback with local recovery. Full backend and frontend suites and official HACS/Hassfest validation run before publication. Isolated HA Test on Core 2026.10.1 loaded the 0.2.11 synthetic entry, served its versioned frontend resource with HTTP 200, and reported live writes locked. Its real plant entry remained disabled; the synthetic entry was returned to its prior disabled state after validation. These checks add no plant control commands. See the [release notes](release-0.2.11.md).

## 0.2.10 Beta

The owner reported completing the live AC/DC charger check and approved release. Automated validation covers state-aware buttons, stopping an accepted waiting session, temporary Fast sessions, restoration, and recovery. See the [release notes](release-0.2.10.md).

## 0.2.9 Beta

Live checks on an embedded dashboard confirmed plant-level battery percentage in the scene and battery ring with individual battery modules present. Chart selection persisted across a reload. PV Strings plotted two Recorder series mapped to the same inverter.

Live Home Assistant returned fresh Modbus and Cloud status, both configured forecast sources, Recorder and Cloud SOC history, and a tariff/forecast planning preview. Read-only checks covered the active operating mode, SOC limits, backup reserve, grid connection and export limit, AC/DC charge modes, DC charging limits, native profiles, tariffs, strategies, and both charger schedule lists. The live controller accepted dry runs for Hold, Charge, Discharge and Self-consumption. The AC session preview returned the existing charger mode.

The owner confirmed charger operation, battery Hold and grid transfer on their installed system. The separate end-to-end AC Surplus restoration, command expiry/cancel and native configuration writes are outside that report. At the time, DC temporary override and state-aware charger buttons were tracked under [issue #16](https://github.com/mbsintegrations/HomeAssistant-Sigenergy-TC/issues/16).

## 0.2.8 native strategy Alpha

590 backend and 443 frontend tests pass, with Ruff. Six browser cases exercise native strategy creation, editing, rename, delete, cancellation and proposal confirmation at desktop, tablet and phone sizes. The actual Cloud account returned saved native conversations and an informational assistant response using the ordinary configured account; fresh before/after reads showed unchanged plant strategies. Inert HA Test startup served the new strategy module and rejected native writes with control disabled. Supervised acceptance of real native strategy create/change/rename/delete writes is still pending. Release 0.2.8 makes these controls available for invited owner testing; the software checks and read-only account tests do not establish physical command acceptance. See the [release notes](release-0.2.8.md).

The validation workflow runs synthetic backend/frontend tests and official Hassfest/HACS checks. See the [live checks](https://github.com/mbsintegrations/HomeAssistant-Sigenergy-TC/actions/workflows/validate.yml), [Beta test guide](alpha-testing.md), and [capability matrix](compatibility.md).

Backend tests exercise transport errors, rate limits, partial acceptance/lost responses, restart recovery, immutable identities, owner priority, SOC/power bounds, expiry, export restrictions, DST/overnight scheduling, conflict detection and competing TC writers. Frontend tests exercise cards, charts, navigation, data normalization, availability, forms and control bindings. Browser examples check desktop, tablet and phone rendering without horizontal overflow or JavaScript errors.

HA Test validation keeps plant writes locked and checks native setup, service registration, module resources, independently running read sources and the optional notification blueprint. No software test or isolated readback proves real-world plant control. Physical verification is reported separately for each release.

## 0.2.5 regression verification

- Real-account isolated read-only testing verified the observed operating mode, measured daily totals, both installed chargers and battery-module collection. A restart restored inventory, mode and fresh daily observations before the first Cloud HTTP request.
- Backend regressions cover essential/optional refresh ordering, missing live fields versus valid history, real zeros, cache expiry, local midnight and cross-plant cache rejection. Request-gate tests cover persisted cooldowns, Retry-After, backoff and privacy-safe diagnostics.
- Browser checks cover 44 initial desktop/tablet/phone and embedded scene cases, plus 24 shrink/restore checks. Resize checks now assert panel overlap and tile containment, not only reachable controls.
- Owner-command contract and failure/recovery tests run against synthetic transports. No plant control commands were sent in this read-only validation. Actual command acceptance remains an invited Alpha hardware test, including cancel/expiry and native mySigen recovery.

See [chart source requirements](chart-catalogue.md) for electrical charts that need mapped Recorder sensors. The checks above do not imply that every chart is automatically populated on every installation, or that every firmware accepts every owner setting.

## 0.2.6 status and command-path checks

Backend tests cover charger unit isolation, AC waiting at zero power, optional unsupported values, command-priority release after cancellation, per-request pacing, grouped reads, identity checks immediately before writes, fresh readback reuse, restart recovery and cancellation. A synthetic Hold transaction uses 49 requests instead of 62 on 0.2.5, with the same five writes. Live timing depends on device response and the required checks.

Frontend checks cover connection labels across scenes, countdowns, pending/recovery/expiry states and active action labels. Browser geometry checks include an active Hold in 39 embedded cases plus 24 shrink/restore checks, alongside the five standard documentation layouts. Synthetic fixtures contain no credentials or plant-control client.

## 0.2.7 native configuration

566 backend and 437 frontend tests pass, with Ruff and the official GitHub validation jobs required before publication. Browser checks cover 44 existing overview/embedded layouts, 24 resize transitions and 15 native-preset dialogs across desktop, tablet and phone viewports. The preset checks include scrolling, horizontal containment, source distinctions and preserving an observed DC V2X selection.

Direct read-only testing in isolated HA Test used the configured EU owner account, rather than a browser session. It distinguished a real native Personal Strategy from an empty custom operating-profile catalogue and empty native charging-schedule lists, and verified the saved configuration described in [native settings](native-settings.md). Existing write settings were preserved; new reader coverage is not a physical command-acceptance claim.
