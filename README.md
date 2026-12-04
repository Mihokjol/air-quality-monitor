# ESP32-C6 Zigbee Air Quality Monitor

A DIY indoor air quality monitor built on an **ESP32-C6** running **ESPHome**, reporting over **Zigbee** to **Zigbee2MQTT** and Home Assistant. It reuses the particulate matter (PM) sensor from a cheap Tuya "Smart Air House Keeper" box and adds two Sensirion sensors for real CO₂ and VOC/NOx measurement.

> **Status: work in progress.** The device works and reports all 7 values to Home Assistant. The enclosure is still being designed, and Zigbee router mode is under investigation (see [Known issues](#known-issues)).

<!-- TODO: add a photo of the finished device -->
<!-- ![Air quality monitor](images/device.jpg) -->

## Measured values

| Value | Sensor | Zigbee endpoint |
|---|---|---|
| PM2.5 (µg/m³) | PM module from a Tuya TS0601 air box | 1 |
| PM10 (µg/m³) | PM module from a Tuya TS0601 air box | 2 |
| CO₂ (ppm) | Sensirion SCD40 (photoacoustic NDIR) | 3 |
| Temperature (°C) | Sensirion SCD40 | 4 |
| Relative humidity (%) | Sensirion SCD40 | 5 |
| VOC index | Sensirion SGP41 | 6 |
| NOx index | Sensirion SGP41 | 7 |

## Why?

The Tuya TS0601 "Smart Air House Keeper" (a very common, cheap Zigbee air quality box) shows a CO₂ value, but it is **not a real CO₂ measurement**: it is an "eCO₂" estimated from a metal-oxide (MOX) gas sensor. In practice it sat at a flat ~360 ppm (below the outdoor level) and jumped up when the room was ventilated. Its PM2.5 readings, however, looked plausible.

So the PM module was taken out of the Tuya box and combined with a real CO₂ sensor and a proper VOC/NOx sensor on an ESP32-C6, which speaks Zigbee natively.

## Highlights

- **Reverse-engineered protocol** of the Tuya box's PM module – see [docs/pm-module-protocol.md](docs/pm-module-protocol.md).
- **Zigbee-only ESPHome device** (no Wi-Fi) using ESPHome's native `zigbee` component on the ESP32-C6.
- **Zigbee2MQTT external converter** that maps the 7 analog endpoints to proper exposes (`pm25`, `pm10`, `co2`, `temperature`, `humidity`, `voc_index`, `nox_index`) and configures reporting.
- Documented calibration and a list of pitfalls found along the way.

## Hardware

| Part | Notes |
|---|---|
| ESP32-C6 dev board | Generic "nano ESP32-C6 N8" board (board: `esp32-c6-devkitc-1`). Pin labels = GPIO numbers. |
| PM module | Taken from a Tuya TS0601 "Smart Air House Keeper" (Zigbee2MQTT model `TS0601_smart_air_house_keeper`; board marked `DUST-P-D`, no fan). |
| Sensirion SCD40 module | CO₂, temperature, humidity – I²C address `0x62` |
| Sensirion SGP41 module (GY-SGP41) | VOC and NOx index – I²C address `0x59` |
| 5 V / 2 A USB power supply | Total consumption is a few hundred mA |

Wiring: see [docs/wiring.md](docs/wiring.md).

## Software requirements

- ESPHome with the native Zigbee component for ESP32 (available since 2026.5.0)
- Zigbee2MQTT with a Zigbee coordinator
- Home Assistant with the MQTT integration

Tested with:

| Component | Version |
|---|---|
| ESPHome | 2026.11.2 (ESP-IDF 5.5.6) |
| Zigbee2MQTT | 2.14.4 (zigbee-herdsman 11.3.0, zigbee-herdsman-converters 26.139.0) |
| Coordinator | Sonoff Zigbee 3.0 USB Dongle Plus (ZBDongle-P, CC2652P), Z-Stack 3.x.0 coordinator 20250321 |
| Home Assistant | 2026.12 |

## Quick start

1. **Wire it up** according to [docs/wiring.md](docs/wiring.md).
2. **Flash the ESPHome config** [esphome/air-quality-monitor.yaml](esphome/air-quality-monitor.yaml) over USB (the device has no Wi-Fi, so all flashing and logging happens over USB), then press **RST** once.
3. **Install the Zigbee2MQTT converter**: copy [zigbee2mqtt/air-quality-monitor.mjs](zigbee2mqtt/air-quality-monitor.mjs) to the `external_converters` folder in your Zigbee2MQTT data directory and restart Zigbee2MQTT.
4. **Pair**: hold the board's **BOOT** button for 5–10 s (Zigbee factory reset), then *Permit join* in Zigbee2MQTT. If the interview fails, re-run it from the device page. Tip: limit *Permit join* to the **coordinator** (dropdown next to the button) – see [Known issues](#known-issues).
5. **Reconfigure** the device in Zigbee2MQTT – this sets up attribute reporting. Without it the values arrive only once, during the interview.

After that the values show up in Zigbee2MQTT and, through the MQTT integration, in Home Assistant.

### Button functions (BOOT / GPIO9)

| Action | Function |
|---|---|
| Hold 5–20 s | Zigbee factory reset (leave network, ready to pair again) |
| Press 3× quickly | CO₂ forced recalibration to 420 ppm – **only after ≥ 5 minutes in fresh outdoor air** |

If the board stays in download mode after a long press (no log output, "waiting for download"), press **RST** once.

## Calibration

The SCD40 heats itself up during measurement, so its temperature reads high. A `temperature_offset` (here 4.4 °C, measured against a reference thermometer) fixes both temperature and humidity. CO₂ is handled by the sensor's automatic self-calibration, with an optional manual forced recalibration. Details: [docs/calibration.md](docs/calibration.md).

## Known issues

- **Zigbee router mode is not reliable yet.** With `zigbee: router: true`, a minimal test config joined as a *Router* on one ESP32-C6 board, but on another board of the same type (the one with a dented RF shield) every config – even the same minimal one, after a full flash erase – joined as an *End Device*. In that state the device sends reports but cannot receive requests (Reconfigure times out, Zigbee2MQTT shows it offline). Root cause unknown; the config therefore uses the default end device mode. Try `router: true` on your board – if Zigbee2MQTT shows it as *Router*, it is a nice mesh extender for a mains-powered device.
- **Parent router matters for an end device.** Joined through a particular smart plug, the device kept sending values but did not receive requests (offline in Zigbee2MQTT, Reconfigure timeouts, minutes-long gaps). Re-paired with *Permit join* limited to the coordinator, it is stable.
- **Zigbee2MQTT may hang on startup** if this device is paired but unpowered/unresponsive – see [docs/troubleshooting.md](docs/troubleshooting.md#zigbee2mqtt-hangs-on-startup).
- In this ESPHome version, sensor values only show up in the log at `VERBOSE` level.

More pitfalls and their solutions: [docs/troubleshooting.md](docs/troubleshooting.md).

## Enclosure

A 3D printable enclosure (designed in Solid Edge) is planned – see [enclosure/](enclosure/).

## A note on AI assistance

The ESPHome configuration, the Zigbee2MQTT converter and much of this documentation were written with the help of an AI assistant (Claude). The hardware build, the measurements, the protocol capture and all testing were done by hand, and everything here has been tested on the actual device.

## License

- Code and configuration: [MIT](LICENSE)
- Enclosure design files: CC BY-NC 4.0 – non-commercial use only (see [enclosure/README.md](enclosure/README.md))
