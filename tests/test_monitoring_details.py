"""Optional read-only monitoring details from the documented register map."""

from types import SimpleNamespace

from custom_components.sigen_hybrid.core.chargers import monitoring_inverter_unit, units_to_persist
from custom_components.sigen_hybrid.core.errors import TransportError
from custom_components.sigen_hybrid.core.modbus import ModbusTransport
from custom_components.sigen_hybrid.core.registers import DETAIL_BLOCKS, WRITE_REGISTERS, alarm_summary

ENDPOINT = {"host": "test.invalid", "port": 502}


class DetailClient:
    """Answers each documented block from a word table; records every request."""

    def __init__(self, words, reject=()):
        self.words, self.reject, self.requests = words, set(reject), []

    async def read_input_registers(self, *, device_id, address, count):
        self.requests.append((device_id, address, count))
        if (device_id, address) in self.reject:
            raise TransportError("rejected")
        return SimpleNamespace(registers=[self.words.get((device_id, address + i), 0) for i in range(count)],
                               isError=lambda: False)

    async def write_registers(self, **kwargs):  # pragma: no cover - must never be called
        raise AssertionError("monitoring must never write")


def transport(client, *, inverter=1, ac=2, dc=1):
    result = ModbusTransport(client, charger_units={"ac": ac, "dc": dc}, inverter_unit=inverter)
    result.sleep = lambda _seconds: _noop()
    return result


async def _noop():
    return None


def test_detail_blocks_are_read_only_contiguous_and_avoid_write_addresses():
    writes = {reg.address for reg in WRITE_REGISTERS.values()}
    for device, address, fields in DETAIL_BLOCKS:
        assert device in {"plant", "inverter", "ac", "dc"}
        offset = address
        for _key, reg in fields:
            assert reg.address == offset and not reg.holding
            offset += reg.count
        assert not writes & set(range(address, offset))


async def test_details_decode_documented_scaling_and_derive_string_power():
    words = {
        (247, 30087): 1000, (247, 30286): 0xFF9C,  # 100.0 %, -10.0 C
        (1, 31003): 415, (1, 31027): 3502, (1, 31028): 812, (1, 31029): 65535, (1, 31030): 65535,
        (1, 31500): 3990, (1, 31501): 1250, (1, 31504): 655, (1, 31506): 1234, (1, 31508): 5400,
        (2, 32013): 0b10,
    }
    values = await transport(DetailClient(words)).detail_readings()
    assert values["battery_soh"] == 100 and values["battery_cell_temperature"] == -10
    assert values["inverter_temperature"] == 41.5
    assert values["pv1_voltage"] == 350.2 and values["pv1_current"] == 8.12 and values["pv1_power"] == 2.844
    assert "pv2_voltage" not in values and "pv2_power" not in values  # unavailable marker is not zero
    assert values["dc_vehicle_voltage"] == 399 and values["dc_charging_current"] == 125
    assert values["dc_vehicle_soc"] == 65.5 and values["dc_session_energy"] == 12.34
    assert values["dc_session_duration"] == 90  # seconds reported as minutes
    assert values["ac_charger_alarms"] == 1
    assert values["ac_charger_alarms_detail"]["active"] == ["Relay stuck"]
    assert values["plant_alarms"] == 0 and values["plant_alarms_detail"]["complete"] is True


async def test_a_rejected_block_is_skipped_without_affecting_other_details():
    client = DetailClient({(1, 31027): 3000, (1, 31028): 100, (247, 30087): 990}, reject={(1, 31027)})
    values = await transport(client).detail_readings()
    assert "pv1_voltage" not in values and values["battery_soh"] == 99
    assert client.requests.count((1, 31027, 4)) == 1  # never retried in the same cycle


async def test_unknown_units_skip_their_blocks_entirely():
    client = DetailClient({})
    await transport(client, inverter=None, ac=None, dc=None).detail_readings()
    assert {device for device, _address, _count in client.requests} == {247}


def test_alarm_summary_marks_incomplete_groups_and_names_unknown_bits():
    summary = alarm_summary({"plant_alarm_1": 0b1000_0000_0000_0001, "inverter_alarm_2": 0})
    assert summary["plant_alarms"] == 2 and summary["plant_alarms_detail"]["complete"] is False
    assert summary["plant_alarms_detail"]["active"] == ["plant_alarm_1 bit 0", "plant_alarm_1 bit 15"]
    assert summary["inverter_alarms"] == 0
    assert "ac_charger_alarms" not in summary


def test_monitoring_inverter_unit_prefers_configuration_then_unambiguous_peer():
    peer = {"plant_connection": ENDPOINT, "inverter_connections": {"one": {**ENDPOINT, "slave_id": 1}}}
    assert monitoring_inverter_unit(ENDPOINT) is None
    assert monitoring_inverter_unit(ENDPOINT, [peer]) == 1
    assert monitoring_inverter_unit({**ENDPOINT, "inverter_unit_id": 5}, [peer]) == 5
    assert monitoring_inverter_unit({**ENDPOINT, "monitoring_inverter_unit_id": 4}, [peer]) == 4
    assert monitoring_inverter_unit({**ENDPOINT, "host": "other.invalid"}, [peer]) is None
    peer["inverter_connections"]["two"] = {**ENDPOINT, "slave_id": 2}
    assert monitoring_inverter_unit(ENDPOINT, [peer]) is None


def test_learned_units_persist_without_overwriting_or_enabling_local_control():
    assert units_to_persist(ENDPOINT, {"ac": 2, "dc": 1}, 1) == {
        "ac_charger_unit_id": 2, "dc_charger_unit_id": 1, "monitoring_inverter_unit_id": 1}
    assert units_to_persist({**ENDPOINT, "ac_charger_unit_id": 3}, {"ac": 3, "dc": None}, None) == {}
    assert "monitoring_inverter_unit_id" not in units_to_persist({**ENDPOINT, "inverter_unit_id": 1}, {}, 1)
    assert "inverter_unit_id" not in units_to_persist(ENDPOINT, {}, 1)
