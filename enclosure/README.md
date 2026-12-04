# Enclosure

Work in progress – a 3D printable enclosure designed in Solid Edge. STEP and STL files will be added here.

## Design notes

- **Lying (flat) desk enclosure on feet**, like the original Tuya box. The PM module must lie flat with its ~5 mm vertical air hole free: an opening in the bottom directly below the hole, feet at least 5–10 mm high so air can reach it, and an outlet in the top directly above it.
- **Separate compartment for the ESP32** (it gets warm), with its own vents.
- **SCD40 and SGP41 at a side wall**, behind a vent grille, as far from the ESP32 and the PM module's heater as possible; SCD40 and SGP41 1–2 cm apart.
- **Material:** PETG (or ASA), **light colour** (less solar heating). Let fresh prints air out for a few days before use – outgassing affects the SGP41. No silicone inside (siloxanes poison MOX gas sensors).
- **Heat-set threaded inserts:** M2 for the modules (on 2–3 mm standoffs), M2.5/M3 for the lid. The ESP32 board has no mounting holes → rails or snap-fit clips.
- **Removable lid** (screws into inserts).
- **Antenna:** the on-board PCB antenna at an edge of the enclosure, no metal, screws or wires within ~1 cm. No external antenna needed.
- **USB-C** (the "ESP" port) accessible from the back, with strain relief for the cable.
- **Pin holes** to reach the BOOT and RST buttons (Zigbee reset, CO₂ calibration, restart).
- Re-measure the temperature offset after assembly.

## License

The enclosure design files are licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) (Attribution-NonCommercial): you may use, print, modify and share them for non-commercial purposes, with attribution. For commercial use, please contact the author.

Contributions to the enclosure design are accepted on the condition that the author may also use them commercially.
