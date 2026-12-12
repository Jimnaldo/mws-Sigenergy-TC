"""Narrow register allowlist adapted from TypQxQ/Sigenergy-Local-Modbus.

Copyright (c) 2025 Andrei Ignat. MIT; see licenses/TypQxQ-MIT.txt.
Upstream register definition blob: b040b69320e5a07df351dc6233ab68aa76fe65df.
Addresses are absolute protocol addresses. Never try alternate offsets on writes.
"""

import struct
from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Register:
    address: int
    count: int = 1
    gain: float = 1
    signed: bool = False
    holding: bool = False

    def decode(self, values: list[int]) -> float:
        if len(values) != self.count or any(not 0 <= v <= 65535 for v in values):
            raise ValueError("Invalid register response length or word")
        raw = b"".join(struct.pack(">H", v) for v in values)
        return int.from_bytes(raw, "big", signed=self.signed) / self.gain

    def encode(self, value: float) -> list[int]:
        if not isfinite(value):
            raise ValueError("Non-finite register value")
        scaled = round(value * self.gain)
        raw = scaled.to_bytes(self.count * 2, "big", signed=self.signed)
        return list(struct.unpack(">" + "H" * self.count, raw))


READ_REGISTERS = {
    "grid_sensor_connected": Register(30004),
    "native_mode": Register(30003),
    "grid_kw": Register(30005, 2, 1000, True),
    "grid_state": Register(30009),
    "max_active_kw": Register(30010, 2, 1000),
    "soc": Register(30014, 1, 10),
    "pv_kw": Register(30035, 2, 1000),
    "battery_kw": Register(30037, 2, 1000, True),
    "max_charge_kw": Register(30068, 2, 1000),
    "max_discharge_kw": Register(30070, 2, 1000),
    "running_state": Register(30051),
    "capacity_kwh": Register(30083, 2, 100),
    "home_kw": Register(30282, 2, 1000, True),
    "total_load_kw": Register(30284, 2, 1000, True),
}

WRITE_REGISTERS = {
    "remote_ems": Register(40029, holding=True),
    "remote_mode": Register(40031, holding=True),
    "charge_limit_kw": Register(40032, 2, 1000, holding=True),
    "discharge_limit_kw": Register(40034, 2, 1000, holding=True),
    "pv_limit_kw": Register(40036, 2, 1000, holding=True),
    "grid_export_limit_kw": Register(40038, 2, 1000, holding=True),
    "grid_import_limit_kw": Register(40040, 2, 1000, holding=True),
    "backup_soc": Register(40046, 1, 10, holding=True),
    "charge_cutoff_soc": Register(40047, 1, 10, holding=True),
    "discharge_cutoff_soc": Register(40048, 1, 10, holding=True),
}
# Optional plant energy registers (same absolute addresses and gains as upstream).
# Keep separate from essential control telemetry: unsupported energy registers
# must never take working power/SoC readings offline.
ENERGY_REGISTERS = {
    "solar_lifetime": Register(30088, 4, 100),
    "home_today": Register(30092, 2, 100),
    "home_lifetime": Register(30094, 4, 100),
    "battery_charge_lifetime": Register(30200, 4, 100),
    "battery_discharge_lifetime": Register(30204, 4, 100),
    "dc_plant_lifetime": Register(30208, 4, 100),
    "dc_discharge_lifetime": Register(30212, 4, 100),
    "grid_import_lifetime": Register(30216, 4, 100),
    "grid_export_lifetime": Register(30220, 4, 100),
    "ac_plant_lifetime": Register(30232, 4, 100),
}
# Optional read-only monitoring details (same absolute addresses, gains and
# signedness as upstream). Each entry is one documented contiguous block that is
# read on its own; a missing or rejected block never affects control telemetry.
# Device "plant" is unit 247, "inverter" the primary inverter unit, and "ac"/"dc"
# the charger units already used for charger state. A None key skips a word.
DETAIL_BLOCKS = (
    ("plant", 30027, (("plant_alarm_1", Register(30027)), ("plant_alarm_2", Register(30028)),
                      ("plant_alarm_3", Register(30029)), ("plant_alarm_4", Register(30030)))),
    ("plant", 30072, (("plant_alarm_5", Register(30072)),)),
    ("plant", 30087, (("battery_soh", Register(30087, 1, 10)),)),
    ("plant", 30280, (("plant_alarm_6", Register(30280)), ("plant_alarm_7", Register(30281)))),
    ("plant", 30286, (("battery_cell_temperature", Register(30286, 1, 10, True)),)),
    ("inverter", 30605, tuple((f"inverter_alarm_{n}", Register(30604 + n)) for n in range(1, 6))),
    ("inverter", 31003, (("inverter_temperature", Register(31003, 1, 10, True)),)),
    ("inverter", 31027, (("pv1_voltage", Register(31027, 1, 10, True)), ("pv1_current", Register(31028, 1, 100, True)),
                         ("pv2_voltage", Register(31029, 1, 10, True)), ("pv2_current", Register(31030, 1, 100, True)))),
    ("dc", 31500, (("dc_vehicle_voltage", Register(31500, 1, 10)), ("dc_charging_current", Register(31501, 1, 10)),
                   (None, Register(31502, 2)), ("dc_vehicle_soc", Register(31504, 1, 10)),
                   ("dc_session_energy", Register(31505, 2, 100)), ("dc_session_duration", Register(31507, 2)))),
    ("ac", 32012, (("ac_alarm_1", Register(32012)), ("ac_alarm_2", Register(32013)), ("ac_alarm_3", Register(32014)))),
)
ALARM_GROUPS = {
    "plant_alarms": tuple(f"plant_alarm_{n}" for n in range(1, 8)),
    "inverter_alarms": tuple(f"inverter_alarm_{n}" for n in range(1, 6)),
    "ac_charger_alarms": ("ac_alarm_1", "ac_alarm_2", "ac_alarm_3"),
}
# Published AC charger alarm bits (upstream appendix); other bits stay numeric.
AC_CHARGER_ALARM_BITS = {
    "ac_alarm_1": ("Grid overvoltage", "Grid undervoltage", "Overload", "Short circuit", "Charging output overcurrent",
                   "Leak current out of limit", "Grounding fault", "Abnormal phase sequence of grid wiring"),
    "ac_alarm_2": ("Leak current detection circuit fault", "Relay stuck", "Pilot circuit fault",
                   "Auxiliary power supply module fault", "Electric lock fault", "Lamp panel communication fault"),
    "ac_alarm_3": ("Too high internal temperature", "Charging cable fault", "Meter communication fault"),
}


def alarm_summary(values):
    """Active-bit count per group plus raw words; an incomplete group stays unknown."""
    result = {}
    for group, keys in ALARM_GROUPS.items():
        if not any(key in values for key in keys):
            continue
        words = {key: int(values[key]) for key in keys if key in values}
        active = [
            (AC_CHARGER_ALARM_BITS.get(key, ()) + (None,) * 16)[bit] or f"{key} bit {bit}"
            for key, word in words.items()
            for bit in range(16)
            if word >> bit & 1
        ]
        result[group] = len(active)
        result[f"{group}_detail"] = {"words": {key: f"0x{word:04X}" for key, word in words.items()}, "active": active,
                                     "complete": len(words) == len(keys)}
    return result


# Grid-code, protection and installer credentials are never writable here.
REMOTE_MODES = {"hold": 1, "self_consumption": 2, "charge": 4, "discharge": 5}


def optional_limit(value: float) -> float | None:
    """Normalize the uint32 unset marker; never use it as an equipment rating."""
    return None if not isfinite(value) or value >= 4_294_967.294 else value
