# Omni Load Calc Engine — build spec (Rev A, 12/2/26)

Owner: Tom. Home: **omni-builds repo, Next.js app `apps/loadcalc` + `packages/loadcalc-core`** (real code, not Claude).
System picker call: rule 6 (heavy logic + scale beyond Power Automate) and rule 1 for the one judgment step (reading messy drawing sheets → Claude API call inside the app). It is also a public lead tool, which Claude artifacts can't be.
Reference to beat: **HeatWise** (app.heatwise-hvac.com). Not a dependency — no HeatWise API, no scraping. HeatWise stays read-only for legacy projects until parity passes.

---

## 1. Why build instead of keep renting

HeatWise is a 2024-founded web load calculator, $49/month commercial subscription, aimed at engineering firms, using the RTS method and positioned against HAP, CHVAC and Wrightsoft. It is fine at what it does. Omni's gaps against it are not price — $49/mo is nothing — they are **the three things it cannot do** and **three defects we've already logged**.

Cannot do (from the product's own feature set):
1. No address-only estimate. Every space, wall, roof, floor and door is hand-entered.
2. No plan takeoff. Nothing reads a drawing set.
3. No branded result file tied to a bid. Export is Excel.

Defects Omni already works around (logged 11/22/26 on Valence Warehouse, in `omni-heatwise-load-calc`):
4. **Number fields save on blur with a 2-second window** — roof R-value and slab perimeter both silently reverted once. A load calc that loses inputs is a load calc you can't trust.
5. **No indoor design-temperature field.** It runs 70°F heating / 75°F cooling, full stop. For a 50°F or 60°F warehouse Omni has to pull the component breakdown, divide envelope + infiltration by (70 − design) to get UA, rescale to target, re-add partitions at (target − buffer), then add 10%. That is a spreadsheet bolted onto a software product, done by hand, every time.
6. **No link to the bid.** Numbers get retyped onto the bid sheet.

So the build target is not "a load calculator." It is: *the same engineering core, reachable three ways, that writes a result file and drops straight into a bid.*

---

## 2. Three modes, one core

All three modes feed **one calculation core**. Mode only decides how the inputs are gathered and how much confidence the result carries.

| | Mode A — Address | Mode B — Room-by-room | Mode C — Plan takeoff |
|---|---|---|---|
| Input | Street address + 3–5 confirmations | Full manual entry, room level | PDF drawing set |
| Time | ~60 seconds | 30–90 min | 10–20 min + review |
| Use | ROM, first call, lead capture | Residential replacement, permit | Commercial bids, new construction |
| Label on PDF | **ESTIMATE** | Manual J (once licensed) / Omni Design Load | Omni Design Load, sheet-referenced |
| Lite version public? | Yes, stripped | No | No |

### 2.1 Procedure paths

Two, picked by building type — not one engine pretending to be both:

- **Residential** → ANSI/ACCA 2 Manual J-2016 (8th Ed., v2.5) procedure. Manual J explicitly does not cover all building types; the engine refuses to label a result "Manual J" outside its scope (single-family detached, small multi-unit, condos, townhouses, manufactured homes).
- **Commercial / non-residential** → ASHRAE radiant time series (RTS), same family as HeatWise and HAP. Heating by steady-state UA + infiltration + ventilation.

Both paths share: envelope UA assembly, infiltration, ventilation, internal gains, and the result/PDF layer.

### 2.2 Indoor design temperature — a first-class input

Fix #5 above at the data model, not in a spreadsheet. Every space carries `indoor_db_heating` and `indoor_db_cooling`, defaulting to 70/75 but settable per space. The Valence arithmetic becomes a code path, not a hand calc:

```
UA_envelope = Q_envelope_at_70 / (70 − T_design_outdoor)
Q_target    = (UA_envelope × (T_target − T_design_outdoor)
            +  UA_partition × (T_target − T_buffer)) × safety
```

Checked against the logged Valence numbers (11/22/26, 16,870 SF × 25', Seattle, 21°F design):
- 125,005 Btu/h at 70/21; envelope 118,641 ÷ 49 = 2,421 Btu/h·°F; partition 6,364 ÷ 40 = 159 Btu/h·°F
- 50°F → (2,421 × 29 + 159 × 20) × 1.1 = **80.7 MBH** ✓ matches the logged figure
- 60°F → (2,421 × 39 + 159 × 30) × 1.1 = **109 MBH** ✓ matches the logged figure

That pair is the first regression test in `packages/loadcalc-core`.

### 2.3 Modelling rules carried over from HeatWise practice

These are Omni's, learned on real jobs, and they go into the engine as defaults and warnings — not into a skill document that someone has to remember:

- Open warehouse: air-side heat heats the **whole volume**. No partition unless a real full-height wall separates the zones. A 12' prefab office inside a 25' bay does not separate anything. The engine warns when a user adds a partition whose height is less than the space height.
- Spot/radiant heat is the only thing sized to a sub-zone.
- Re-insulated older warehouses: assume **less than code** (walls R-11 to R-19, roof ~R-19), clerestory windows covered = wall. Engine flags these as assumptions needing estimator confirmation.
- Infiltration entered as ACH, 0.5 ACH floor for an old bay with big doors.
- Sanity guard: first-pass results that model only part of an open volume get a loud warning. (The Valence front-third first pass came out 81 MBH against a true 332,681 Btu/h at 70/21 — a 4× error, caught by hand.)

---

## 3. Mode A — address-only estimate

### 3.1 Pipeline

1. **Geocode** — US Census Geocoder. Free, no API key, no quota, batch up to 10,000 addresses, returns lat/lon plus census geography. This is the only no-key, no-quota geocoder covering every US address.
2. **Parcel attributes** — county assessor open data, one adapter per county behind a single interface. Wanted fields: year built, building square footage, stories, building/land-use type, unit count. King County publishes assessor tables (parcel polygons, residential unit types and sizes) through its open data portal and a weekly-refreshed Assessor data download, at least one dataset carrying a PDDL licence. Start: King, Pierce, Snohomish, Thurston, Kitsap.
3. **Footprint + height** — county GIS building footprints where published (preferred: usually public-domain or PDDL, no share-alike). Fallback: Overture Maps buildings, which conflates OSM, Esri Community Maps, Microsoft ML footprints and Google Open Buildings, with some heights derived from USGS 3DEP lidar. Overture's buildings theme is **ODbL** because it includes OpenStreetMap data; Microsoft's US Building Footprints are also ODbL. Gives footprint area, perimeter, and a storey/height estimate.
4. **Climate** — nearest ASHRAE station → heating 99.6% DB, cooling 0.4% DB/MCWB, elevation, daily range. Plus the county TMY3 EPW for any bin or energy work. (Licensing in §5.)
5. **Envelope inference** — `year_built × WA climate zone → assumed assemblies + ACH`. Every assumed value is **shown on screen and on the PDF, and is editable**. Built from Washington State Energy Code edition history plus NREL ResStock's Washington housing-stock characteristics (vintage, wall construction type, insulation). Each row in that table cites its source; none of it is invented. Omni's own default for Seattle-area heating bids is 21°F design (HeatWise's Seattle 99.6% default is 26.8°F) — the engine ships with Omni's number and shows both.
6. **Calculate** — block load through the core, residential or commercial path.
7. **Result file** — branded PDF (§6).

### 3.2 Honesty rule — non-negotiable

A Mode A result is an **estimate**, and the PDF says so in the header, not in a footnote. It is never the Manual J of record for a permit, a rebate, or equipment selection on a signed job. It exists to get to a conversation and to size a ROM. Any path that would let a Mode A number flow onto a bid sheet without an estimator confirming it is a bug.

This is also the better sales line: *the address gets you a number today; the site visit gets you the number we'll stand behind.*

---

## 4. Mode C — plan takeoff (the hard one)

Fully automatic takeoff from an arbitrary PDF is not realistic and the spec does not pretend otherwise — practitioners working this problem converge on **human-assisted, evidence-based takeoff**, and so does this design.

1. **Ingest and classify sheets** — A-series plans, elevations, schedules. Find title block.
2. **Scale calibration** — parse the scale note (`1/8" = 1'-0"`), cross-check against a dimension string or scale bar, then **require one human confirmation** against a known dimension before any geometry is trusted. Fallback: user picks two points and types the real dimension. (Note the format's own trap: PDF is capped at 200 × 200 inches, so construction sheets are always scaled, never 1:1.)
3. **Vector-first geometry** — parse paths, strokes, segments, arcs and transforms directly (PyMuPDF). Vector PDFs only on this path; if the text is selectable it is usually vector.
4. **Semantic classification** — separate true wall and opening geometry from dimension strings, hatch, and overlapping layers. This is the judgment step: Claude vision is called here, per system-picker rule 1, and only here.
5. **Quantities** — room polygons → area and perimeter; exterior wall segments with orientation from the north arrow; glazing from the window schedule (type, U, SHGC, size, count) rather than from symbol guessing where a schedule exists.
6. **Review overlay** — every extracted quantity shows **its sheet reference and a confidence score**, and the estimator confirms before the calc runs. Nothing silently becomes a load.
7. **Raster fallback** — scanned sheets go through OCR + CV and are flagged at lower confidence. Not the primary path.

This mirrors what `omni-plan-takeoff-and-quotes` already does by hand, so the output format should match that skill's sheet-referenced takeoff.

---

## 5. Data sources — free, legal, and what to buy

### 5.1 Free and clean

| Source | What for | Licence / cost |
|---|---|---|
| US Census Geocoder | address → lat/lon, census geography | Free, no key, no quota, batch 10k |
| County assessor / GIS open data (King, Pierce, Snohomish, Thurston, Kitsap) | year built, sq ft, stories, use type, footprints | Free; King publishes weekly-refreshed assessor tables, one set under PDDL |
| NREL TMY3 EPW per US county (ComStock/ResStock set) | hourly weather for bin/energy work | Free, public |
| EnergyPlus weather site / climate.onebuilding.org | EPW by station | Free |
| NREL developer APIs — Utility Rates v3, PVWatts v8 | $/kWh by location, solar yield | Free with a key |
| NREL ResStock / US Building Stock Characterization Study | vintage envelope defaults by state | Free, public |
| Overture Maps buildings / Microsoft US Building Footprints | footprint polygon, height | Free, **ODbL** — attribution required |

### 5.2 Worth buying

**ASHRAE Climatic Design Data License for Software Developers — $2,000, one-time, perpetual. Buy it.**
It is a one-time $2,000 fee, not a subscription, and licenses the raw climatic design data for use in your own software in perpetuity: flatfiles of all **12,424 stations × 588 design columns** in IP and SI, the `.WDV` files, per-station `.tbl` files, and sample Python code. Conditions: ASHRAE ownership noted in the software with disclaimers; the attribution *"Climatic Design Data © 2025 ASHRAE, www.ashrae.org. Used with permission."*; a reference to ASHRAE Research Project RP-1923; and no implication that ASHRAE endorses the product.

*Free alternative if Tom wants to defer:* compute 99.6% / 0.4% percentiles directly from NOAA ISD hourly observations. Legal and defensible, but it is real work, it won't match the published ASHRAE values exactly, and every reviewer who checks will compare against ASHRAE. For $2,000 once, buy the data.

**ACCA Manual J 8th Edition (ANSI/ACCA 2 Manual J-2016).** Required reading to implement the procedure, and the normative section plus tables are ACCA's copyright — the standard gets purchased, and **no ACCA table is reproduced in the software without a licence from ACCA.** This is the single biggest legal gate in the project.

**Parcel data, only if county adapters prove too brittle.** Nationwide is not worth it — Regrid's nationwide bulk starts at $25,000/yr and runs $50,000–$135,000 depending on schema and matched footprints. But **county-level licences are cheap**: Regrid's data store is roughly $300–$800 per county, and a competitor (landrecords.us) advertises $100–$350 per county and $300/month for a nationwide API tier. For Omni's five-county footprint that is low four figures a year as a fallback, not a day-one spend.

### 5.3 Two legal constraints the build has to respect

**(a) RCW 42.56.070(9) — Washington's "lists of individuals for commercial purposes" bar.**
Every WA county that publishes assessor data attaches this. The statute bars agencies from giving, selling or providing access to lists of individuals requested for commercial purposes; "commercial purposes" means contacting or in some way personally affecting the individuals identified on the list in order to facilitate commercial activity. The Washington AG has read it broadly — AGO 2019 No. 3 holds that an alphabetical listing of personal property owners is a list of individuals that must be denied if requested commercially, and that providing electronic records that can be internally queried or sorted into lists of individuals is tantamount to providing the lists themselves. The statute does **not** bar access to the underlying records, only to lists of individuals.

Design rules that follow, and they go in CI as tests, not in a policy document:
- **Never store owner names.** Drop the field at the adapter boundary.
- **Query per-address, on demand, for a property someone has actually asked about.** No bulk county pulls into Omni's database.
- **No export path that produces a list of properties or people for marketing.** Not a feature, not a hidden one.
- The lite public tool runs on an address the visitor typed in about their own building.

That keeps Omni on the right side of both the letter and the point of the statute: the data is being used to engineer a system for someone who asked, not to build a prospect list.

**(b) ODbL on building footprints.** ODbL separates a *Derivative Database* (share-alike applies) from a *Produced Work* — a report or map made from the data, where attribution is required but share-alike is not. **My read:** a load-calc PDF citing a footprint area is a Produced Work, so attribution covers it; Omni's internal joined database is not publicly conveyed, so share-alike is not triggered. That is my read, not legal advice — and it is cheap to remove the question entirely by **preferring county-published footprints (public domain / PDDL) and falling back to Overture only where a county publishes none.** Flag for a 30-minute attorney check before the lite tool goes public. Attribution line to carry regardless: *© OpenStreetMap contributors, Overture Maps Foundation.*

### 5.4 Incentives feed

**Do not build on NREL's `energy_incentives/v2/dsire` — it is deprecated and kept for archival purposes only.** The live route is DSIRE's own Programs API from NC Clean Energy Technology Center (subscriber access, zip-code association, filtering across 124 technologies), plus a small hand-maintained table of PSE / Seattle City Light / Tacoma Power program terms, which change faster than any national database tracks.

---

## 6. The result file

Every run writes an immutable result record and a branded PDF. Palette is Omni's in-use pair from the scorecard pipeline: **dark Kelly green `#1E5631`, neon green `#39FF14`, black, white.**

Sections, in order, both variants:
1. **Inputs** — address/job, building, every assumption with its value and whether it was measured, inferred, or confirmed.
2. **Method** — which procedure ran, which climate station and design conditions, required ASHRAE attribution, and the engine version.
3. **Results** — heating and cooling loads, component breakdown, per-room table (Mode B/C), suggested equipment size range.
4. **Next step** — "talk to Omni," with the right call to action for the variant.

**Lite** (public, Mode A only): short. Size range, savings range, incentives, next step. **No prices, no labor rates, no price-sheet data, ever.** Enforced by an automated test asserting no pricing field can reach a public response — not by reviewer discipline.

**Full** (internal): everything above plus the inputs that feed the bid sheet, and a link into the job.

---

## 7. Gates and risks

| # | Gate | Recommendation |
|---|---|---|
| 1 | ASHRAE data licence, $2,000 one-time | Buy. Cheapest defensibility in the project. |
| 2 | ACCA Manual J standard + "Powered by Manual J" recognition | Buy the standard now. **Defer recognition to end of Phase 2.** |
| 3 | Parcel data: free county adapters vs paid county licences | Start free. Buy per-county only where an adapter proves unreliable. |
| 4 | Attorney check: ODbL + RCW 42.56.070(9) before the lite tool goes public | 30 minutes, before D01s ships. |

**On gate 2 — the Manual J label.** ACCA vets third-party software against the MJ8 procedures and grants "Powered by Manual J" recognition; ACCA's position is that only software on its approved list is considered compliant where codes require Manual J. The review is substantial — one recent entrant describes a multi-month process, and ACCA reviews functionality, sensitivities, defaults and capabilities. Recognition matters because codes, inspectors and rebate programs ask for it.

So the sequence is: **build the engine, call its output "Omni Design Load," keep a licensed third-party Manual J tool for anything that must carry the label on a permit, and apply for recognition once the engine is proven against real jobs.** Claiming the label before recognition is the one failure mode that could cost Omni a permit or a rebate, and it is entirely avoidable.

**Other risks:** Mode C on scanned sheets will be the weakest link and should ship flagged, not hidden. County assessor schemas change without notice — adapters need a contract test per county. Mode A accuracy is bounded by the vintage table; it should be re-fit against Omni's own completed jobs once there are 20+ of them.

---

## 8. Cutover

Parity before replacement. Re-run the logged HeatWise jobs — Valence Warehouse, Pulse Warehouse, Velocity Pickleball, Encounter Church, Molly Moons — through the engine and document the variance. **Sign-off threshold ±10%** against the HeatWise result, with any larger gap explained before it is accepted. Only then does `omni-heatwise-load-calc` get replaced by `omni-loadcalc`, and HeatWise drops to read-only for legacy projects. Never delete a HeatWise project.

---

## Sources

- HeatWise product, pricing and positioning — heatwise-hvac.pages.dev, Product Hunt (launched 22 Sep 2025)
- Omni's HeatWise practice, Valence Warehouse figures, save-on-blur and indoor-temp workarounds — `omni-heatwise-load-calc` skill (built 11/22/26)
- ASHRAE Climatic Design Data License for Software Developers — ashrae.org Weather Data Center; store.accuristech.com product 2927776
- ACCA Manual J / approved software — acca.org/standards/technical-manuals/manual-j, acca.org/standards/approved-software; ACCA press release on Cool Calc; Amply help centre (multi-month review)
- Overture buildings licensing — docs.overturemaps.org/guides/buildings; overturemaps.org FAQ
- Microsoft US Building Footprints — github.com/microsoft/USBuildingFootprints (ODbL); Bing Maps blog
- US Census Geocoder — geocoding.geo.census.gov, census.gov geocoder documentation
- King County assessor data — info.kingcounty.gov/assessor/DataDownload, data.kingcounty.gov, catalog.data.gov
- RCW 42.56.070(9) — app.leg.wa.gov / law.justia.com; AGO 2019 No. 3 (atg.wa.gov); Whitman County and Kitsap County disclaimers
- NREL APIs — developer.nrel.gov (utility rates v3, PVWatts v8, energy incentives v2 **deprecated**)
- DSIRE API — dsireusa.org, docs.dsireusa.org, NC Clean Energy Technology Center
- TMY3 EPW per county — data.nrel.gov/submissions/156
- ResStock — resstock.nrel.gov, nrel.gov/buildings/resstock
- Regrid pricing — regrid.com/blog/2023-parcel-data-price-change, app.regrid.com/parcels, Esri Marketplace listings; landrecords.us for comparison
- Plan takeoff approach — PyMuPDF discussion #4883, OpenCV forum thread on elevation takeoff, Esri "Extract Floor Plan Features From PDF"
