# Sigenergy TC 0.2.16 · Public Beta

## New monitoring sensors

TC can now replace the separate Sigenergy Local Modbus integration for everyday monitoring. These sensors are read-only and use the same documented register addresses and scaling:

| Device | Sensors |
|---|---|
| Plant | Battery state of health, battery average cell temperature, plant alarms |
| Primary inverter | PV1 and PV2 voltage, current and power, inverter internal temperature, inverter alarms |
| DC charger | Vehicle battery voltage, vehicle state of charge, charging current, session energy, session duration (minutes) |
| AC charger | AC charger alarms |

Alarm sensors show the number of active alarm bits (0 = no alarm). Their attributes list the raw alarm words and, for the AC charger, the published alarm names. PV string power is calculated from the measured string voltage and current.

Sensors appear only for devices TC knows. Plant sensors always appear with Modbus. Inverter sensors need the inverter unit ID, and charger sensors need the charger unit IDs.

## Moving from Sigenergy Local Modbus

If Sigenergy Local Modbus is configured for the same plant, TC learns the AC charger, DC charger and inverter unit IDs from it and stores them in TC's own entry. After restarting with 0.2.16 once, you can disable or remove the other integration and keep the readings. TC never enables local control by itself: the stored inverter unit is a monitoring-only setting.

Energy totals already match the other integration's counters, because both read the same plant registers. See [troubleshooting](troubleshooting.md#moving-from-sigenergy-local-modbus) for dashboards and the Energy dashboard.

## Safety and polling

Each optional block is read separately on the existing paced connection (one request per second). An unsupported or rejected block is skipped and does not affect power, SoC, energy counters or control. There are no new write registers, and charger start/stop is unchanged (Cloud charger controls remain available).

## Update

1. Install **0.2.16** through **Settings → Updates** / Marketplace, or update in HACS on older HA.
2. Restart Home Assistant, then refresh each browser/tablet or Companion App.
3. Keep your existing TC entry, entity mappings and dashboards. No reconfiguration is needed.

Manual installation uses `sigenergy-tc-0.2.16.zip` and `SHA256SUMS.txt` attached to this release. Follow the [installation and update guide](installation.md).
