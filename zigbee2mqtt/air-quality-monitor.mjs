// Zigbee2MQTT external converter – ESP32-C6 Zigbee Air Quality Monitor (ESPHome)
//
// Install: copy this file to <Zigbee2MQTT data dir>/external_converters/air-quality-monitor.mjs
// (the extension must be .mjs), restart Zigbee2MQTT, then press "Reconfigure" on the device page.
//
// ESPHome exposes every sensor as a genAnalogInput cluster on its own endpoint, in the order
// of the sensors in the YAML. Without this converter Zigbee2MQTT writes all of them to the
// same "analog_input" key. Endpoints not listed in ENDPOINTS show up as "analog_<endpoint>".

import * as exposes from 'zigbee-herdsman-converters/lib/exposes';

const e = exposes.presets;
const ea = exposes.access;

const ENDPOINTS = {
    1: 'pm25',
    2: 'pm10',
    3: 'co2',
    4: 'temperature',
    5: 'humidity',
    6: 'voc_index',
    7: 'nox_index',
};

// Decimals per key (everything else is rounded to an integer)
const DECIMALS = {
    temperature: 1,
    humidity: 1,
};

const round = (value, decimals) => {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
};

const fzAnalog = {
    cluster: 'genAnalogInput',
    type: ['attributeReport', 'readResponse'],
    convert: (model, msg, publish, options, meta) => {
        if (msg.data.presentValue === undefined) return;
        const key = ENDPOINTS[msg.endpoint.ID] ?? `analog_${msg.endpoint.ID}`;
        return {[key]: round(msg.data.presentValue, DECIMALS[key] ?? 0)};
    },
};

export default {
    // The Zigbee model ID is the ESPHome node name ("esphome: name:").
    zigbeeModel: ['air-quality-monitor', 'levegominoseg'],
    model: 'air-quality-monitor',
    vendor: 'ESPHome',
    description: 'DIY air quality monitor (ESP32-C6: PM, SCD40, SGP41)',
    fromZigbee: [fzAnalog],
    toZigbee: [],
    exposes: [
        e.pm25(),
        e.pm10(),
        e.co2(),
        e.temperature(),
        e.humidity(),
        e.numeric('voc_index', ea.STATE).withLabel('VOC index').withDescription('Sensirion VOC index (1–500, 100 = average)'),
        e.numeric('nox_index', ea.STATE).withLabel('NOx index').withDescription('Sensirion NOx index (1–500, 1 = average)'),
    ],
    // Bind genAnalogInput on every endpoint to the coordinator and configure reporting.
    // Each endpoint is tried separately, so a single timeout does not stop the others;
    // run "Reconfigure" again to retry the ones that failed.
    configure: async (device, coordinatorEndpoint, logger) => {
        const failed = [];
        for (const id of Object.keys(ENDPOINTS).map(Number)) {
            const endpoint = device.getEndpoint(id);
            if (!endpoint) continue;
            try {
                await endpoint.bind('genAnalogInput', coordinatorEndpoint);
                await endpoint.configureReporting('genAnalogInput', [
                    {attribute: 'presentValue', minimumReportInterval: 10, maximumReportInterval: 300, reportableChange: 0},
                ]);
            } catch (error) {
                failed.push(`${id} (${ENDPOINTS[id]}): ${error.message ?? error}`);
            }
        }
        if (failed.length > 0) {
            throw new Error(`Failed to configure reporting on endpoint(s): ${failed.join('; ')}`);
        }
    },
};
