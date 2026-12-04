# PM module protocol (Tuya TS0601 "Smart Air House Keeper")

The particulate matter module inside the Tuya TS0601 air quality box is an unbranded module. The only marking on its board is **`DUST-P-D`**. There is no datasheet, so the protocol below was captured with an ESP32 and ESPHome's UART debug feature.

<!-- TODO: add photos of the module (top, under the aluminium cover) -->
<!-- ![PM module](../images/pm-module.jpg) -->

## Hardware

- **No fan.** Air flows by convection through a ~5 mm vertical hole that goes through the whole module (bottom housing, PCB, aluminium cover); a small heater drives the airflow. The module must be mounted **flat, the same way as in the Tuya box**, with free air access below and above the hole.
- Supply: **5 V**.
- Logic level of TX: **3.3 V** (measured ~3.2 V idle) – can be connected directly to an ESP32.
- Analog front end: Microchip MCP6004 quad op-amp, plus a small 8-pin microcontroller.
- The module sends data by itself once per second – no request needed.

### Connectors

| Connector | Pins | Notes |
|---|---|---|
| 6-pin, small pitch (white) | TX, RX, P, NC, +5, G | The Tuya box only uses **TX, +5, G** |
| 4 pads, 2.54 mm | V, T, G, R | Same signals; handy as a test point |

Original 3-wire cable: **red = +5 V, black = GND, white = TX**.

## Serial settings

9600 baud, 8 data bits, no parity, 1 stop bit (8N1).

## Frame format

7 bytes, sent once per second:

```
AA  P1_H P1_L  P2_H P2_L  CS  FF
```

| Byte | Meaning |
|---|---|
| 0 | Header `0xAA` |
| 1–2 | Value 1, 16-bit big-endian → **PM2.5** (µg/m³) |
| 3–4 | Value 2, 16-bit big-endian → **PM10** (µg/m³) |
| 5 | Checksum = (byte 1 + byte 2 + byte 3 + byte 4) & 0xFF |
| 6 | Tail `0xFF` |

### Examples (captured)

```
AA 00 08 00 0A 12 FF   → 8, 10   (0x00+0x08+0x00+0x0A = 0x12)
AA 00 06 00 07 0D FF   → 6, 7
AA 00 07 00 09 10 FF   → 7, 9
AA 00 0A 00 0D 17 FF   → 10, 13
```

### Which value is which?

The assignment PM2.5 / PM10 is an **inference**, not documented:

- the second value is always ≥ the first one, as PM10 must be ≥ PM2.5;
- when coarse dust was sprinkled near the box, the second value rose more than the first (14 / 21 vs. ~1.15× at rest);
- the magnitude of the first value matched the PM2.5 reading the Tuya box displayed.

Other possibilities (PM1.0 / PM2.5, or two calibrations of the same value) cannot be fully excluded.

## ESPHome parsing

See the `uart:` block in [../esphome/air-quality-monitor.yaml](../esphome/air-quality-monitor.yaml). The UART debug `sequence` is used to collect a frame (50 ms timeout between frames), validate header, tail and checksum, and publish both values to template sensors.

To capture raw frames yourself:

```yaml
uart:
  rx_pin: GPIO3
  baud_rate: 9600
  debug:
    direction: RX
    dummy_receiver: true
    after:
      timeout: 50ms
    sequence:
      - lambda: UARTDebug::log_hex(direction, bytes, ' ');
```
