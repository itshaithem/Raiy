<div align="center">

# 🌴 Raiy · ري

### Every drop, every palm. · كل قطرة، لكل نخلة

**From space to every single palm: smart irrigation and salinity care for the date palm farms of Al Dhafra, UAE.**

### [▶ Try the live demo](https://raiy-rho.vercel.app) · [🎬 Watch the video](https://youtu.be/91blfpu9BQs) · [📝 Give feedback](https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=cZy7HL-RREGXm_cfKqXvk1maaxrNWf9Lupl9TPF-xIZUNTlPMDJXRkZQVU8yMDEySEtRSENaMUFSSi4u)

[![Watch the Raiy video](https://img.youtube.com/vi/91blfpu9BQs/maxresdefault.jpg)](https://youtu.be/91blfpu9BQs)

`Satellite palm detection` · `3D digital twin` · `A valve at every palm` · `AI watering planner` · `English + العربية`

</div>

---

## 💧 The problem

Date palms are the heart of Al Dhafra, but they grow on **scarce groundwater** and **salty soil**. Most farms still water by a fixed timer: every palm gets the same water at the same time, whatever the weather, the soil or the salt. Water is wasted, salt builds up around the roots, and leaks go unnoticed until the morning.

<div align="center">

| 💧 Water | 🚿 Over-watering | ⚡ Electricity | 🧂 Salt |
|:---:|:---:|:---:|:---:|
| **72%** | **2.5×** | **89%** | **up to 70%** |
| of the world's fresh water is taken by farming | the water FAO advises, given by some UAE date farms | of irrigation energy goes to pumping groundwater | of a crop can be lost to salty soil in the worst-hit areas |

</div>

<sub>Sources: [FAO AQUASTAT 2024](https://www.fao.org/newsroom/detail/renewable-water-availability-per-person-plunges-7-percent-in-a-decade-as-global-scarcity-deepens--fao-data-shows/en) · Environment Agency Abu Dhabi study, preliminary results (2014) · [Nature Communications 2024](https://www.nature.com/articles/s41467-024-47383-5) · [FAO Global Status of Salt-Affected Soils 2024](https://sfcs.fao.org/newsroom/detail/fao-launches-first-major-global-assessment-of-salt-affected-soils-in-50-years/en)</sub>

## ✨ The idea

**Raiy sees the whole farm, palm by palm, and waters each one exactly as it needs.**

It starts from space, finds the real farm on satellite imagery, counts every palm automatically, builds a living 3D twin of the farm, and gives the farmer control down to **one valve per palm**. Every night, Raiy's AI plans the watering for each zone from the weather, the soil and the salt.

<div align="center">

| 🌍 | 🛰️ | 🌴 | 🧠 | 📊 |
|:---:|:---:|:---:|:---:|:---:|
| **Find the farm** | **Detect every palm** | **Live 3D twin** | **AI plans the water** | **See the savings** |
| From the globe down to one farm in Liwa | 528 palms found in seconds | Every palm, line and valve, live | Weather + soil + salt + pump | 31% less water, leaks caught |

</div>

---

## 🔁 How it works

![How Raiy works](docs/system/workflow.png)

**Water** flows from the well through the pump, filter and sensors, into six irrigation lines, then through a **small valve at every palm** into each basin.
**Sensors** (flow, water salinity, soil probes in every zone) report to a solar-powered field controller.
**Raiy** reads everything live, plans the night and sends the commands back, down to a single palm.

---

## 🌍 1 · From space to your farm

Raiy opens on a glowing globe with the **United Arab Emirates** lit up. One tap on **Find my farm** and the camera dives through **real satellite imagery**: across Arabia, over the UAE coast, past Abu Dhabi, into the dunes of the **Al Dhafra Region**, down to **Liwa Oasis** and finally a real date-palm farm. Place names appear and fade as you fall.

## 🛰️ 2 · Every palm, detected

Press **Scan farm** and Raiy reads the satellite image itself. A scan line sweeps the farm and **each palm lights up the moment it is found**: 528 palms counted in real time. Only then does Raiy draw the farm boundary around them (**3.4 ha, 210 × 161 m**), followed by the irrigation lines, valves and zones.

**The AI builds the farm from the scan.** Press **Build my 3D farm** and Raiy shows its thinking live, with a progress ring and each step of its reasoning: it reads the scan (528 palms, 3.38 ha), measures the palm spacing, maps the rows into irrigation lines, reads the health layer, places every valve, works out each palm's water and fits the runs to the pump. Tonight's plan lands on the schedule as the 3D twin opens.

Switch on the **satellite health layer** to see which palms are healthy, stressed or at salt risk.

**Your farm, your way.** Before building anything, switch on **Edit palms**: drag any palm to a new spot, double-click to plant a new one, or select one and press Delete to remove it. The boundary, lines, 3D twin, valves and AI plan all follow your layout, and it's remembered for next time. One tap on **Reset to detected** brings back what the satellite found.

![The real farm, palm by palm](docs/system/farm-map.png)

## 🌴 3 · A living 3D twin

The farm becomes a **3D digital twin**: every palm stands **exactly where the satellite found it**, on the real ground of the farm, fronds swaying in the wind. Open a valve and **glowing water** runs from the pump down the line, and the basins fill palm by palm.

Day or night, orbit, zoom, hover a palm for its readings, or click it to fly in.

**Move palms in 3D.** Press **✥ Move palms**, pick up any palm and drop it somewhere new: its irrigation line, valve and drip tube re-route to follow, and the change is saved with the farm.

## 🚰 4 · A valve at every palm

Raiy doesn't stop at the line. **Every palm has its own small valve.** Water one tree, skip another, flush a salty patch, all from the app.

Click **any valve** and see its water at a glance:

- **Line valves V1–V6**: a glowing ring of litres today against target, live flow and pressure, how many palm valves are open, a **24-hour flow chart**, litres for every palm on the line, the next run, and **Run for 15 / 30 / 60 min** with an automatic close.
- **Each palm**: its litres today against its own target, soil moisture, salinity and health score, its valve and drip rate, a **7-day water history**, and when it was last and will next be watered.

## 🧠 5 · Smart mode: the AI watering planner

Turn on **Smart mode** and open **tonight's AI plan**. Raiy decides how much water every zone needs tonight, and when:

| Raiy looks at… | …and decides |
| --- | --- |
| ☀️ **Tomorrow's heat** (44°C, evaporation) | How much a palm needs today |
| 🌱 **Soil moisture** in each zone | More for dry soil, less for wet soil |
| 🧂 **Salt in the root zone** | Extra water to wash salt below the roots |
| 🌴 **Palm health** | A little more for stressed palms |
| 🚰 **Palm valves** | Skips palms that are switched off |
| ⚙️ **Pump capacity** | Packs the runs into the cool night without overloading the pump |

Every decision is explained in plain words (*"Soil dry 21% +20%"*, *"Salt: leaching 6.8 dS/m +24%"*). Pick a goal (**Save water**, **Balanced** or **Best yield**) and press **Apply plan**: tonight's runs land on the schedule.

> **Result on the demo farm: about 30% less water than the manual schedule, every zone done by 02:00.**

## 📊 6 · Insights and alerts

- **31% less water** in the smart week, **48,600 litres saved**
- Root-zone salinity by zone, against the safe band
- **Leak caught on Line 2 at 01:42**: one tap flies the 3D camera to the leak
- *If 100 Liwa farms used Raiy:* **253 million litres of groundwater saved every year**

---

## 🌱 The impact

On the demo farm (528 palms, 3.38 ha), Raiy's plan for a 44 °C night uses **19,982 L**, about **30% less** than the old timer (about 28,500 L).

<div align="center">

| 💧 Water | ⚡ Electricity | 🧂 Soil | ⏱️ Time |
|:---:|:---:|:---:|:---:|
| **≈ 8,500 L saved every night** | **≈ 30% less pumping** | **Salt caught early** | **No more guessing** |
| about **3 million litres a year** on one farm | the pump runs less, so the bill drops by roughly the same | a short flush washes it below the roots before palms suffer | the plan is ready by itself, in Arabic or English, on the phone |

</div>

Leaks are found the moment flow looks wrong and shown on the 3D farm, instead of the next morning. The first system will be installed on our family's date palm farm, and the farm will then appear live in Raiy.

<sub>Figures come from the app's planner for the demo farm. The yearly figure assumes watering every night; real savings depend on the farm, the season and the water.</sub>

## 🧪 Tested by real people

We shared the live demo with date palm farmers, our family and university friends, then asked them to fill in a short feedback form.

<div align="center">

| 👥 Testers | 🌴 Date palm farmers | 👨‍👩‍👦 Family on the farm | 🎓 Students |
|:---:|:---:|:---:|:---:|
| **6** | **2** | **2** | **2** |

</div>

**What they tried in the app:**

| Feature | Testers |
|---|:---:|
| 🛰️ Scan the farm and see the palms | 2 |
| 🚰 Water system (valves and flow) | 2 |
| 🚨 Leak detection and AI call | 2 |
| 🧠 Smart mode / AI plan | 0 |

**What we learned:** people went straight to the scan, the valves and the leak alert. Nobody picked smart mode, so the AI plan was not easy enough to find. To make it impossible to miss, the AI now plans the farm right when you press **Build my 3D farm** and shows its reasoning step by step, so every tester sees it.

<div align="center">

![Feedback form responses](docs/testing/form-responses.png)

**[📝 Tried Raiy? Tell us what you think](https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=cZy7HL-RREGXm_cfKqXvk1maaxrNWf9Lupl9TPF-xIZUNTlPMDJXRkZQVU8yMDEySEtRSENaMUFSSi4u)**

</div>

## 🛠️ The hardware

**See every device in 3D.** Open **Hardware** and turn each device, flip it over, and press **Take apart**: the parts fly out with their names. Pick up any part and move it, or click it to learn what it does: the ESP32 brain, the relays, the valve diaphragm and spring, the pump impeller, the flow meter turbine (spinning), the soil sensors at 30, 60 and 90 cm.

![The field hardware](docs/hardware/all-hardware.png)

| | Device | What it does | On this farm |
| :---: | --- | --- | :---: |
| 🧠 | **Field controller** | Solar-powered ESP32 brain: reads every sensor, runs the schedule, opens and closes valves | 1 |
| 🚰 | **Line valve** | Lets water into one irrigation line | 6 |
| 🌴 | **Palm valve** | A tiny valve at every palm: water, skip or flush each tree | 528 |
| 📡 | **Line node** | Drives every palm valve on a line, one link per line | 6 |
| ⚙️ | **Pump + speed drive** | Pumps groundwater at steady pressure | 1 |
| 💧 | **Flow meter** | Counts every litre; flow after a valve closes = leak | 1 |
| 🧂 | **Water salinity sensor** | Checks the well water before it reaches the palms | 1 |
| 🌱 | **Soil probe** | Moisture and salinity at 30, 60 and 90 cm | 4 |

---

## 🌐 Built for Al Dhafra

- **Bilingual:** English and **العربية**, with a full right-to-left layout
- **Works offline at the venue:** imagery and fonts ship with the app
- **Cinematic and smooth:** 60 fps on a laptop, and calm for anyone who prefers reduced motion
- **Accessible:** real switches, keyboard focus, clear status words next to every colour
- **Desert Night design:** sand, Khalas gold and glowing oasis water

---

## 🚀 Run it

```bash
npm install
npm run dev        # → http://localhost:5173
npm run build      # production build
```

Press **▶ Play demo** for the full story (about 80 seconds): from space to the farm, the 3D twin, valves, smart mode, the AI reading the scan and planning step by step, and the hardware taken apart in 3D.

## 🔌 Connect a real farm

Raiy runs on demo data until it's connected to the field controller. Set the controller's address in `.env` (see `.env.example`), over **WebSocket** or **MQTT**, and the badge in the top bar switches from **Demo data** to **Live data**.

The controller sends readings like this:

```json
{
  "valves": [{ "id": 1, "open": true, "flowLpm": 6.1 }],
  "palms":  [{ "id": 52, "open": false }],
  "zones":  [{ "id": 1, "soilMoisturePct": 31, "soilEC_dSm": 3.1, "litresToday": 4620 }],
  "farm":   { "mainFlowLpm": 12.3, "waterEC_dSm": 2.9, "pumpRunning": true }
}
```

Raiy sends commands back:

```json
{ "cmd": "valve", "id": 1, "open": true }
{ "cmd": "palmValve", "id": 52, "open": false }
```

Every switch waits for the controller to confirm (*Opening… / Closing…*) and warns the farmer if it doesn't.

## 🧱 Built with

React · TypeScript · Vite · three.js / react-three-fiber · zustand · MQTT · deployed on Vercel

---

<div align="center">

**Raiy · ري**
*Every drop, every palm.*

Satellite imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community

<sub>This project grew from the Raiy hackathon handoff: the original prototype, design system and build brief live in this repo.</sub>

</div>
