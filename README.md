# Smart Irrigation System — Irrigation Diverter Monitor

Static website (HTML, CSS, JavaScript) for the Tugas Besar Rekayasa Teknologi Cerdas (VH231904) project:
*Rancang Bangun Sistem Pintu Pengalih Air Irigasi Otomatis Berbasis ESP32 dengan Dua Titik Pemantauan Ketinggian Muka Air dan Mekanisme Diverter*.

Maysahra Ramadani (NRP 2036241032) · Valerian Yassar Aghazy (NRP 2036241034)

All files sit in one folder with no subfolders. There is no build step and no `node_modules`.

## Pages

| File | Content |
| --- | --- |
| `index.html` | Home: hero, system summary, links |
| `system-overview.html` | Schematic, signal and water flow, function of each part |
| `dashboard.html` | Live monitoring (DEMO MODE): H1, H2, diverter, status, chart, control logic K1–K5, thresholds, fault simulation, activity log |
| `components.html` | Components grouped by function, with connections |
| `about.html` | Background, system concept, objectives, benefits, team |

## Run locally

ES modules do not load from `file://`, so serve the folder with any static server:

```bash
python3 -m http.server 8000     # then open http://localhost:8000
```

## Deploy to Vercel

1. Upload every file in this folder to the root of a GitHub repository.
2. In Vercel, choose **Add New → Project**, import the repository.
3. Framework preset: **Other**. No build command, no output directory. Deploy.

`vercel.json` enables clean URLs, so `/dashboard` serves `dashboard.html`.

## Files

- `style.css`, `responsive.css`: design and breakpoints.
- `main.js`: entry point for every page. Fills icons and page content.
- `navigation.js`: current page marking and mobile menu.
- `dashboard.js`: simulation loop, rendering, threshold form, fault controls, activity log.
- `control.js`: control rules K1–K5 (pure logic, no DOM).
- `simulator.js`: demo data generator. The only data source in this build.
- `charts.js`: dependency-free SVG chart for H1 and H2.
- `components-data.js`: component and team content from the proposal.
- `assets.js`: inline SVG icons.

## Demo mode and safety

- All readings are generated. The dashboard shows DEMO MODE and says the data is simulated.
- The diverter, actuator and limit switches are simulated. The site sends no signal to any hardware and has no control that moves a physical gate.
- Threshold defaults (H1 Min 40 cm, HMin 5 cm, HMax 15 cm) are placeholders. Replace them after field survey and calibration.
- Fault simulation tests K5: an invalid sensor, or a limit switch that does not confirm within 3 ticks. Faults latch until cleared.

## ESP32 integration (next step)

1. Keep the control rules on the ESP32 (proposal 1.5 C). The website only monitors.
2. Replace `nextReading()` in `simulator.js` with a source that returns `{ h1, h2, valid }`, for example by fetching JSON from the ESP32 over HTTP or subscribing to MQTT topics through a WebSocket broker.
3. Show the actual position from limit-switch data instead of the simulated value.
4. Never send actuator commands from the website.
5. Remove the DEMO MODE badge only when the data comes from hardware.
