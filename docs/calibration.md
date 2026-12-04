# Calibration

## Temperature and humidity (SCD40)

The SCD40 heats itself up during measurement, so the temperature it reports is too high. This is expected – Sensirion recommends a temperature offset, and ESPHome's default `temperature_offset` is 4 °C.

The SCD40 uses the offset internally to recompute relative humidity as well, so **setting the offset fixes both values**. Use the sensor's own `temperature_offset` rather than an ESPHome `offset` filter for this reason.

How to measure it:

1. Put the device next to a reference thermometer (here: a Xiaomi temperature/humidity sensor), in the shade, away from heat sources, with the SCD40 a few cm away from the ESP32 and the PM module (both are warm).
2. Set `temperature_offset: 0`, flash, and let both settle for at least 30 minutes.
3. `temperature_offset` = SCD40 temperature − reference temperature.

On the test bench: SCD40 26.2 °C vs. reference 21.8 °C → **`temperature_offset: 4.4`**. After this, humidity matched the reference too.

Notes:

- **Re-measure once the device is in its enclosure** – the enclosure changes the thermal conditions.
- Optional: `measurement_mode: low_power_periodic` (one measurement every 30 s instead of 5 s) reduces self-heating; the offset then has to be measured again.
- The reference is not a lab instrument either (a Xiaomi sensor is roughly ±0.3 °C / a few % RH), but it is good enough.

## CO₂ (SCD40)

- **Automatic self-calibration (ASC)** is enabled. It assumes the sensor sees fresh air (~420 ppm) at least once a week, and needs about a week of continuous operation. It restarts after a power cycle. With regular ventilation it is usually all you need.
- `altitude_compensation` should be set to your altitude (air pressure affects the reading).

### Quick sanity check

Ventilate the room thoroughly (cross-draught for a few minutes). A healthy sensor drops quickly – here from ~1300 ppm to ~540 ppm in 4 minutes. Or put the device in an open window for 5 minutes: it should read roughly 420–450 ppm.

### Forced recalibration (FRC)

Only if the sensor is clearly off:

1. Put the device outdoors or in an open window for **at least 5 minutes**.
2. Press the **BOOT** button **3 times quickly** → the current reading is set to **420 ppm**.

Choose the moment carefully: on a calm, foggy winter day (temperature inversion) the air in a town can be 450–500+ ppm because of heating and traffic – calibrating to 420 ppm then makes the sensor read too low. A windy, clear day, away from chimneys and busy roads, is best. The global background level is currently around 425–430 ppm; the difference to 420 is within the sensor's accuracy.

## VOC and NOx index (SGP41)

No calibration is needed. The indices are relative (VOC: 100 = the sensor's learned average, NOx: 1 = average). The SGP41 needs 90 samples (~90 s) to stabilise after boot and some hours to learn its baseline. Temperature/humidity compensation uses the SCD40 values.
