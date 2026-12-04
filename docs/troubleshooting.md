# Troubleshooting and lessons learned

Tested with ESPHome 2026.11.1–2026.11.2, ESP-IDF 5.5.6, Zigbee2MQTT 2.14.4 (zigbee-herdsman 11.3.0, zigbee-herdsman-converters 26.139.0; earlier 11.2.0 / 26.125.0), Sonoff ZBDongle-P coordinator (Z-Stack 20220219, later 20250321).

## Workflow after every firmware change

1. Flash over **USB** (no Wi-Fi → the ESPHome Device Builder always shows the device as "offline"; that is normal). Use a **data** cable – a charge-only cable makes the port disappear.
2. **Press RST once after flashing.** Without it the device sometimes came back with only the first endpoints reporting; neither repeated Reconfigure nor a shorter `polling_interval` helped, a single RST fixed it immediately.
3. If the device rejoins by itself and values keep coming: just press **Reconfigure** in Zigbee2MQTT.
4. Otherwise: hold **BOOT** for 5–10 s (Zigbee factory reset). If the board then stays in download mode (no log, "waiting for download"), press **RST** once.
5. In Zigbee2MQTT: **Force remove** the device if it is still listed, then **Permit join**.
6. If the interview fails, re-run it from the device page. Then **Reconfigure** (repeat if some endpoints time out – the error message lists them).
7. Be patient: PM values arrive every 30 s, the others every 60 s, and the SGP41 needs ~90 s to stabilise after boot.

## Zigbee

| Symptom | Cause / solution |
|---|---|
| Config error: "A Wifi Access Point can not be used together with Zigbee" | Remove the `ap:` (fallback hotspot) block and `captive_portal:` from the Wi-Fi config. |
| Wi-Fi + Zigbee end device works at first, then Zigbee goes silent | Radio sharing on the C6. Ended up with a Zigbee-only config. |
| `Failed to join network with status(0x03)` in the log | Permit join is not open, or the device was removed from Z2M and still tries to rejoin with the old network key → do the BOOT factory reset. |
| Interview failed | Re-run the interview from the device page; place the device near the coordinator. |
| All values land in one `analog_input` key | Z2M treats the device as generic → install the external converter. |
| Values arrive once, then nothing (`last_seen` updates, state is empty) | Reporting is not configured → press **Reconfigure** (the converter's `configure` binds and sets up reporting). |
| Reconfigure only configured some endpoints | Timeouts. Press Reconfigure again. If only the first endpoints keep reporting after a reflash, press **RST** on the board. As a last resort, bind and configure reporting per endpoint on the Bind / Reporting tabs of the device page. |
| `genIdentify.identify ... Timeout` | Harmless for an end device with 3 s polling. |
| After a removal, the device comes back without Permit join | It still had the network key and did a rejoin. |
| Minutes-long gaps in `last_seen`, values keep coming in the USB log | Messages lost at the parent. The parent was a smart plug; pairing with Permit join limited to the coordinator made it stable. See *Parent router* below. |
| End device shown **offline** although values keep arriving | Requests to the device get lost – usually the parent. Re-pair through the coordinator only. |
| `zigbee: router: true` → device still shown as **End Device**; offline although `last_seen` is seconds old | Board-specific, see *Router mode issue* below. Use the default end device mode on that board. |

### Zigbee2MQTT hangs on startup

Seen with Zigbee2MQTT 2.14.4 (zigbee-herdsman 11.3.0, zigbee-herdsman-converters 26.139.0) while the device was not responding (e.g. right after reflashing): on startup Zigbee2MQTT tried to read `genAnalogInput` attributes (`applicationType`, `maxPresentValue`, …) from every endpoint with a 10 s timeout each, and the startup (and the frontend) hung for a very long time. Removing the external converter did not help, and the add-on could not be stopped from its page.

What worked:

1. Stop the add-on via **Developer tools → Actions → `hassio.addon_stop`** (Zigbee2MQTT).
2. Back up `zigbee2mqtt/database.db`, then delete the line containing the device's IEEE address.
3. Start Zigbee2MQTT – it starts quickly. Then pair the device again (BOOT reset → it may rejoin without Permit join) and **Reconfigure**.

### Router mode issue

With `router: true` the config dump shows `Router: YES`, but on one board the device always joined as an End Device (device page and network map in Z2M). It can then send reports, but does not receive requests: the availability ping, `identify` and Reconfigure time out, so Z2M shows it as offline while `last_seen` is only seconds old. Presumably the device behaves as a router (no data polling) while its parent treats it as an end device and buffers messages that are never collected. Do **not** "fix" this with `availability: false` – that only hides the problem.

What was ruled out (Z-Stack 20250321 coordinator, ESPHome 2026.11.2):

- **Not the config:** a minimal config (`zigbee: router: true` + one template sensor) joined as a *Router* on a second board of the same type; the same second board also stayed a *Router* with 7 template sensors, the BOOT button / `zigbee.factory_reset` block and the UART block added. The very same minimal config on the first board joined as an *End Device*.
- **Not leftover data:** full chip erase (esptool-js "Erase Flash") before flashing, "Clean Build Files" in the Device Builder, `factory-reset mode` confirmed in the log.
- **Not the parent:** pairing with Permit join limited to the coordinator gave the same result.

The affected board has a dented RF shield (delivered damaged); whether that, or the board's history in the network (it was paired as an end device many times before), is the cause is not known. Workaround: use end device mode on that board, or use another board for router mode.

### Parent router

As an end device the board depends on its parent. Joined through a particular smart plug (router), it sent values but did not receive requests (offline, Reconfigure timeouts, gaps in `last_seen`), and the log showed `Parent link failure` at boot. Re-paired with *Permit join* limited to the **coordinator**, it became stable (online, LQI ~110). Check the parent on the Z2M network map if the device misbehaves.

## ESPHome

| Symptom | Cause / solution |
|---|---|
| Error with both `board` and `variant` under `esp32:` | Use `board` only. |
| No sensor values in the log | In ESPHome 2026.11.1 sensor states are logged at `VERBOSE` level. A per-component level cannot be more verbose than the global level. |
| `[V][sensor] 'PM2.5': Received new state …` every second, `'PM2.5' >> …` every 30 s | The first is the raw value before filters, the second the filtered value that is published (and sent over Zigbee). |
| Log does not show the boot messages | The serial log only shows what happens after connecting. Press RST with the log open. |
| `invalid header: 0xffffffff` after the first USB install | The firmware was not written. web.esphome.io → "Prepare for first use", then adopt the device in the dashboard, worked. Port name: "USB JTAG/serial debug unit". |
| "waiting for download" | The chip is in download mode (BOOT was held during reset). Press RST. |
| Device froze at the SGP41's 90th stabilising sample | Happened with the old `voc`/`nox` keys + `compensation`. With the new `voc_index`/`nox_index` keys compensation works fine (root cause not confirmed). |
| `scd4x.sensor set Warning flag: unspecified` at boot | Transient, measurements start normally afterwards. |
| Warning: GPIO9 is a strapping pin | Expected – it is the on-board BOOT button. Can be silenced with `ignore_strapping_warning: true`. |
| Device Builder offers "Update config" mentioning 2027.2 | Deprecated keys (e.g. the SGP41 `voc`/`nox`) – let it migrate them. |

## Measurement

- CO₂ near your desk can easily read 1000–1400 ppm: exhaled air contains tens of thousands of ppm. Place the final device at least 1 m away from where people sit.
- Sunshine on the device adds several degrees.
- Temperature reads ~4 °C high without an offset – see [calibration.md](calibration.md).
