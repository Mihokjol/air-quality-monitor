# Wiring

<!-- TODO: add a wiring photo or diagram -->

| From | To (ESP32-C6) |
|---|---|
| PM module +5 (red) | 5V |
| PM module G (black) | GND |
| PM module TX (white) | **GPIO3** |
| SCD40 VCC, SGP41 VCC | 3V3 |
| SCD40 GND, SGP41 GND | GND |
| SCD40 SDA, SGP41 SDA | **GPIO6** |
| SCD40 SCL, SGP41 SCL | **GPIO7** |

- Both I²C sensors share the same bus; their addresses do not collide (SCD40 `0x62`, SGP41 `0x59`).
- The board has only one 3V3 pin, so 3V3, GND, SDA and SCL are distributed with small bus boards (two isolated rows of 5 common pins each – one board for 3V3/GND, one for SDA/SCL).
- The PM module's 5 V goes directly to the ESP32's 5V (VBUS) pin – **never** to the 3V3 rail. Its ground can go to the common GND rail.
- The PM module's TX is 3.3 V logic, so no level shifter is needed.

## Pins to avoid on the ESP32-C6

| GPIO | Reason |
|---|---|
| 4, 5, 8, 9, 15 | Strapping pins (GPIO9 is the BOOT button – used here as an input on purpose) |
| 12, 13 | USB D-/D+ |

On the generic "nano ESP32-C6" board used here, the silkscreen numbers are the GPIO numbers.

## USB ports

The board has two USB-C ports:

- **ESP** – the C6's native USB Serial/JTAG. ESPHome sends its logs here by default; shows up as "USB JTAG/serial debug unit". **Use this one.**
- **CH** – a CH343 USB-UART bridge on UART0. Flashing works, but logs only appear if the logger is moved to UART0.

## Power

A 5 V / 2 A USB power supply is plenty: the whole device draws a few hundred mA (ESP32-C6 in Zigbee mode, the PM module's heater and LED, SCD40 peaks of ~150–200 mA, SGP41 a few mA).
