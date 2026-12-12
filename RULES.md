# RULES.md — Bangkok regulations research

## Plan in force

**Answer: the 2013 Bangkok Comprehensive Plan** (กฎกระทรวงให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. 2556) is legally in force today, 2026-12-11. The 4th revision is still a draft.

### Primary-sourced (verified)

| # | Claim | Source | Document date | Verified how |
|---|---|---|---|---|
| 1 | Town Planning Act B.E. 2562, **section 111, paragraph 1**: comprehensive plans made under the old 2518 Act stay in force until a new Interior Ministry notification or local ordinance applying a comprehensive plan to the same area takes effect. | Royal Gazette Vol. 136 Part 71 Kor, p.69: https://www.ratchakitcha.soc.go.th/DATA/PDF/2562/A/071/T_0027.PDF | Published 29 May 2019, in force 25 Nov 2019 | The user read the PDF with Claude in Chrome in a separate planning chat on 2026-12-11. The coding agent's fetch returned 403. |
| 2 | The 2013 plan was issued under the old Act (s.5 and s.26 para 1, B.E. 2518, as amended 2535). **Clause 1** gave it a 5-year life: "กฎกระทรวงนี้ให้ใช้บังคับได้มีกำหนดห้าปี". Row 1 keeps it in force past that 5 years. | Royal Gazette Vol. 130 Part 41 Kor, p.1. Read from a copy of the gazette PDF hosted by the Association of Siamese Architects: https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf (each page carries the header "เล่ม ๑๓๐ ตอนที่ ๔๑ ก … ๑๖ พฤษภาคม ๒๕๕๖") | **16 May 2013** | Coding agent downloaded the PDF and extracted its text on 2026-12-11. ratchakitcha.soc.go.th returned 403. Open item: confirm the same pages on ratchakitcha. |
| 3 | An Interior Ministry notification for another old-law plan (Chiang Mai) cites "มาตรา ๑๑๑ วรรคสอง". This is consistent with s.111 being the transition section. | https://www.ratchakitcha.soc.go.th/DATA/PDF/2564/E/191/T_0009.PDF | 2021 | Search-engine extract only. Supporting evidence, not relied on. |

### Draft 4th revision: status is SECONDARY-SOURCED
No primary source tells me the draft's current status. bmaplanning.bangkok.go.th returned **502** to the user's browser and **403** to the agent.

| Claim | Source | Date | Type |
|---|---|---|---|
| 90-day posting ran 10 Aug – 9 Nov 2026 | https://plan4bangkok.com/process/ (BMA City Planning Dept project site, built by consultant Chotichinda) | undated page | Project site, not a government domain |
| Step **10** of 18; expected in force 2027 | Thansettakij, PPTV, Matichon (user's planning chat) | Nov 2026 | Secondary (news) |
| Step **11** of 18; about 5,000 petitions; expected late 2027 or around Sept 2027 | https://www.nationthailand.com/business/property/40073336 | Nov 2026 | Secondary (news) |
| Earlier targets of 2025 and early 2026, both missed | https://www.posttoday.com/real-estate/697613 , https://www.thansettakij.com/real-estate/611647 | 2023–2025 | Secondary (news) |

**Conflict:** the news sources disagree on step 10 vs step 11. This does not change the answer, because neither says the plan has been enacted.

---

## High-density residential zones (brown, ย.8–ย.10): 2013 plan

Source for this whole section: the Royal Gazette, Vol. 130 Part 41 Kor, 16 May 2013, read from the ASA-hosted copy https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf (see row 2 above). I read the clause text myself. I did not take numbers from summary tables or blogs.

Note on naming: the 2013 plan has **no "zone A"**. Residential land is ย.1–ย.10. The brown high-density category ("ที่อยู่อาศัยหนาแน่นมาก") is ย.8–ย.10, defined in **clause 7(3)** on p.5.

| Zone | Clause (page) | Purpose (clause 7(3)) | Sub-areas | **FAR** max | **OSR** min | Condo allowed? |
|---|---|---|---|---|---|---|
| ย.8 | **cl.15** (p.30–32); FAR/OSR in cl.15 para "การใช้ประโยชน์ที่ดินประเภทนี้" (1)(2), p.32 | Inner city, with landscape and natural environment to be kept | ย.8-1 to ย.8-26 | **6 : 1** | **5 %** ("ร้อยละห้า") | Yes. See note A. |
| ย.9 | **cl.16** (p.33–35); FAR/OSR (1)(2), p.35 | Inner city, inside the mass-transit service area | ย.9-1 to ย.9-30 | **7 : 1** | **4.5 %** ("ร้อยละสี่จุดห้า") | Yes. See note A. |
| ย.10 | **cl.17** (p.35–37); FAR/OSR (1)(2), p.37 | Inner city, next to the central business district and inside the mass-transit service area | ย.10-1 to ย.10-13 | **8 : 1** | **4 %** ("ร้อยละสี่") | Yes. See note A. |

Wording common to all three zones, in (1) and (2):
- **FAR** = total floor area of all floors of all buildings ÷ the land area the buildings stand on (definition in **cl.4**).
- **OSR** = unbuilt, uncovered open land ÷ total floor area (cl.4). It may not be lower than the Building Control Act minimum. **At least 50 % of the open space must be permeable ground for planting** ("พื้นที่น้ำซึมผ่านได้เพื่อปลูกต้นไม้ไม่น้อยกว่าร้อยละห้าสิบของพื้นที่ว่าง").
- If a plot that has already been used is split or transferred, FAR and OSR apply to all the resulting plots combined.

**Note A: condo allowed.** Clauses 15–17 list what is *prohibited* in each zone. None of the three lists contains "อาคารอยู่อาศัยรวม" (apartment building) or "อาคารชุด" (condominium). I searched the text of cl.15–17. By contrast, lower zones cap them: the clause on p.14 bans อาคารอยู่อาศัยรวม over 1,000 m², the one on p.15 bans them over 2,000 m², and the one on p.43 bans them over 5,000 m². So in ย.8–ย.10 a condo of any floor area is allowed by the city plan. Road-frontage conditions still apply under building-control law (see Not yet researched).

**FAR bonuses (cl.51–57, p.77–78).** Clause 53 applies to ย.8–ย.10 (and พ.2–พ.5): if a *public building* provides public open space or a park, FAR may increase by up to **20 %**. The added floor area may not exceed 5× the public space provided. Other bonuses: cl.52 (low-income housing), cl.54 (public parking within 500 m of a station), cl.55–56. **cl.57 caps the total bonus.** I have not yet read cl.57's cap or decided which bonuses apply to a condo. Bonuses stay out of v1 until I do.

**Not set by the city plan.** Setbacks, height limits and road-width conditions for high-rise or large buildings are not in the 2013 plan. They come from the Building Control Act's ministerial regulations. **Not yet researched**, so no numbers here.

---

## Inputs to the tool (user decisions, 2026-12-11)
- **Zone:** a dropdown with ย.8, ย.9 and ย.10, which sets FAR and OSR from the table above. The tool cannot look the zone up because the BMA zoning map is down. It was unreachable to the agent, and the user confirmed it was down in Chrome.
- **Road width:** the user enters it as **เขตทาง** (right-of-way, property line to property line), with a measured default. It is never taken from OSM, which has no `width` tags on these roads (checked 340 ways) and would describe the carriageway anyway.

### Example plot
| Field | Value | Source |
|---|---|---|
| Location | Soi Ratchadaphisek 19, about 150 m from MRT Ratchadaphisek | User |
| Area | about 872 sq wah = **about 3,488 m²** (1 sq wah = 4 m²) | User, from a land listing |
| Zone | **ย.9**, FAR 7:1. **LISTING-SOURCED, not verified on the BMA map.** The FAR in the listing matches cl.16. | Land listing (user) |
| Frontage road | Soi Ratchadaphisek 19. **Right-of-way: TBD, to be measured** | Not measured yet |

What the numbers imply: FAR 7 × 3,488 = **about 24,416 m²** maximum floor area. That is above 10,000 m², so a design that uses the full FAR is an "extra-large building" and **needs a ≥10 m right-of-way road** (MR33 cl.2, below). If the soi's right-of-way is < 10 m, a building on this plot is capped at **< 10,000 m² and < 23 m**, which is about FAR 2.87. That makes the soi's measured width the single most important input for this plot.

---

## Road width vs building size

**The 2013 plan has no such clause for residential buildings in ย.8–ย.10.** I searched the gazette text of the 2013 plan: "๒๓ เมตร" appears 0 times. The "๑๐,๐๐๐ ตารางเมตร" thresholds in cl.15–17 apply to *commercial* floor area and *offices*, each paired with a 12/16/30 m road. **cl.36** has a 10 m road rule, but only for uses that clauses 8–33 *exempt*, on roads named in the map annex. It does not apply to a condo in a brown zone.

The news claim ("> 10,000 m² **and** > 23 m need a 10 m road") is close but wrong in two ways. The rule is **"or"**, not "and", and it comes from **Ministerial Regulation No. 33**, not from the city plan.

Source: Ministerial Regulation No. 33 (B.E. 2535) under the Building Control Act B.E. 2522, as amended by MR No. 42 (2537) and No. 50 (2540). Read from the Association of Siamese Architects' consolidated text, https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf, which footnotes each amendment. Gazette originals not read (ratchakitcha returns 403).

Definitions (**MR33 cl.1**):
- **High-rise (อาคารสูง):** height **≥ 23.00 m**, measured from ground level to the roof deck, or to the top of the highest-floor wall for gable or hip roofs.
- **Extra-large building (อาคารขนาดใหญ่พิเศษ):** **≥ 10,000 m²**, counting either the total of all floors *or* any single floor.

Rules for a building that is high-rise **OR** extra-large:

| Rule | Formula / condition | Clause |
|---|---|---|
| Road access, GFA ≤ 30,000 m² | Plot has one side **≥ 12 m** on a public road with right-of-way **≥ 10 m**, continuing to another public road with right-of-way ≥ 10 m | MR33 cl.2 para 1 (amended by MR50 cl.5) |
| Road access, GFA > 30,000 m² | Same, with right-of-way **≥ 18 m** | MR33 cl.2 para 2 |
| Access strip | The frontage land is **≥ 12 m wide** all the way to the building and kept clear for fire trucks | MR33 cl.2 para 3 |
| Fire lane | A **≥ 6 m** clear traffic lane all around the building | MR33 cl.3 (amended by MR50 cl.6) |
| Setback | The outermost part of the building, above or below ground (foundations excluded), is **≥ 6 m** from neighbours' boundaries and from the public road | MR33 cl.4 |
| FAR | ≤ 10 : 1. The city plan's 6, 7 or 8 is stricter, so this never binds here | MR33 cl.5 |
| Open space (residential) | Open space **≥ 30 % of the land area** | MR33 cl.6(1) |

**For the tool:** `isHighRiseOrXL = height ≥ 23 || totalFloorArea ≥ 10000 || maxFloorPlate ≥ 10000`. If true, require `roadROW ≥ (totalFloorArea > 30000 ? 18 : 10)` and `frontage ≥ 12`. Otherwise the design **fails**.

---

## Setbacks and height (Ministerial Regulation No. 55)

Source: MR No. 55 (B.E. 2543) under the Building Control Act, as amended by MR 58 (2546), 61 (2550), 66 (2559) and 68 (2563). Read from the ASA consolidated text, https://download.asa.or.th/03media/04law/cba/mr/mr43-55-upd68.pdf. Gazette originals not read.

Notation: W = right-of-way width of the public road (m); H = building height (m); s = horizontal distance of a point from the plot's road boundary.

| Rule | Formula | Clause |
|---|---|---|
| **Road setback, buildings > 2 storeys or > 8 m** (every condo here) | W < 10 (**one band**, covers < 6 m too): building line ≥ **6 m from road centreline** ⇒ ≥ (6 − W/2) from the road boundary. 10 ≤ W ≤ 20: ≥ **W/10** from the road boundary. W > 20: ≥ **2 m** from the road boundary | MR55 cl.41 para 2 (1)–(3) |
| Road setback, road < 6 m wide (**any** building, incl. low-rise) | ≥ 3 m from centreline. For a > 2-storey or > 8 m building this is always looser than 6 m from centreline, so it never binds for a condo. Low-rise on a 6–10 m road: no cl.41 setback at all | MR55 cl.41 para 1 |
| **Height plane** | At every point: **H(p) ≤ 2 × (horizontal distance from p, at right angles, to the far boundary of the nearest public road)**. For a plot whose road boundary is on the road line: **H ≤ 2 × (W + s)**. Measured from road or ground level to the highest part. Rooftop structures are excluded (para 3, added by MR68) | MR55 cl.44 |
| Two roads of unequal width on either side | If the roads are ≤ 60 m apart and the building is ≤ 60 m wide along the wider road: H ≤ 2 × distance to the far boundary of the **wider** road | MR55 cl.45 |
| Corner of two unequal roads | H ≤ 2 × distance to the far boundary of the wider road. Building length along the narrower road ≤ 60 m | MR55 cl.46 |
| **Side and rear setback, walls with openings or balconies** | H ≤ 9 m: ≥ **2 m** from the boundary. 9 < H < 23 m: ≥ **3 m**. Blank walls may be closer (≥ 0.5 m, or on the boundary up to 15 m high with the neighbour's written consent) | MR55 cl.50 |
| Side and rear setback, H ≥ 23 m | Covered by MR33 cl.4: **6 m** on all sides | MR33 cl.4 |
| Open space (non-high-rise residential) | ≥ **30 % of the largest floor plate** | MR55 cl.33(1) |

### Combined envelope for a condo in ย.8–ย.10 (what v1 will compute)
1. **Buildable footprint** = plot polygon, inset by:
   - the road setback: cl.41 for H < 23 m; for H ≥ 23 m, the larger of cl.41 and MR33 cl.4's 6 m;
   - the side and rear setbacks: the larger of MR55 cl.50 / BCO cl.54 (2 m up to 9 m, 3 m above 9 m, for walls with openings) and BCO cl.55 (1 m up to 15 m, 2 m above 15 m); 6 m (MR33 cl.4) for H ≥ 23 m;
   - the front yard: BCO cl.52(6), a 12 m strip for > 3 storeys, or the cl.53 alternative.
2. **Height cap at each point** = min(cl.44 plane, and 23 m if the road-access test of MR33 cl.2 fails).
3. **Floor area cap** = FAR(zone) × plot area (cl.15–17).
4. **Open space** = max(O1, O2, O3, O4). See "Open space: the tool applies all rules and uses the strictest" below. Plus permeable ≥ 0.5 × O1.
5. A design **passes** only if every row above is met. Each row becomes one line of the checklist.

### Not yet covered (known gaps)
- BMA Building Control Ordinance 2544: checked; see the section below.
- Parking (MR No. 7 and No. 41), EIA thresholds (condos with ≥ 80 units or ≥ 4,000 m² need an EIA), and the airport height zones are all out of scope for v1.
- FAR bonuses (2013 plan cl.51–57): **out of scope** (user decision 2026-12-11), not modelled.
- Gazette originals of MR33 and MR55: only the ASA consolidated copies have been read.

---

## Re-check: MR55 cl.41 bands below 10 m (2026-12-11)
The user asked whether there are separate < 6 m and 6–10 m bands. **There are two paragraphs, not two bands for the same building:**
- **Para 1** (any building, road < 6 m): ≥ 3 m from the road **centreline**.
- **Para 2** (buildings > 2 storeys or > 8 m, row houses, shophouses, commercial, factories, public buildings, signs, warehouses): (1) road **< 10 m** → ≥ **6 m from centreline**; (2) 10–20 m → ≥ W/10 from the **road boundary**; (3) > 20 m → ≥ 2 m from the **road boundary**.
- So for a condo the bands are < 10 / 10–20 / > 20. A separate 6–10 m band exists only implicitly, for *low* buildings, which have no cl.41 setback there.
- Text re-read from the ASA consolidated MR55, lines for cl.41. No amendment footnote on cl.41. BMA ordinance cl.50 repeats the same bands (below).
- Note: cl.41 says "ความกว้างของถนนสาธารณะ" (width of the public road). Para 2 (2) and (3) measure from "เขตถนนสาธารณะ" (road boundary). The tool takes W as เขตทาง (right-of-way) throughout.

---

## Bangkok Building Control Ordinance B.E. 2544 (checked, 30-min timebox)

Source: ข้อบัญญัติกรุงเทพมหานคร เรื่อง ควบคุมอาคาร พ.ศ. 2544, ASA text https://download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf. The BMA's own copy is https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf, but webportal returns 403 to the agent. Issued under s.9 and s.10 of the Building Control Act. **Not checked:** later amendments to the ordinance, and the exact legal precedence between it and MR55. The tool sidesteps the precedence question by applying the **strictest** rule (user decision).

| Rule | Ordinance | vs MR55/MR33 | Clause |
|---|---|---|---|
| **Open space, residential** | ≥ **30 % of the LAND area** (any residential building, not only high-rise) | **Stricter** than MR55 cl.33 (30 % of the largest *floor*) for most condos. Same base as MR33 cl.6 | BCO cl.52(1) |
| **Front open space** | Buildings > 2 storeys or > 8 m: ≥ **6 m** wide in front; **> 3 storeys: ≥ 12 m** wide. It must run continuously for ≥ **1/6 of the building's outer perimeter** (side open space joined to the front may count) and connect to an internal road ≥ 6 m wide out to a public road (≥ 5 m clear if it passes under the building) | **New, not in MR55** | BCO cl.52(6) |
| Alternative to 52(6) | A building *on* a public road that does not provide the 52(6) space must: have its road-facing building line **longer than 1/8 of its outer perimeter**, and be **≤ 20 m** from the public road | New | BCO cl.53 |
| Side openings | ≤ 2 storeys or ≤ 9 m: ≥ **2 m** from the boundary; **≥ 3 storeys or > 9 m: ≥ 3 m** (no upper height band) | Same numbers as MR55 cl.50. Above 23 m, MR33 cl.4's 6 m governs | BCO cl.54 |
| Clearance all round | H ≤ 15 m: ≥ **1 m** all round; **H > 15 m: ≥ 2 m** all round. May not be shared with another building's space, except a high-rise or extra-large one | New. Never binds above 23 m (6 m) or with windows (3 m), but binds blank walls | BCO cl.55 |
| Road setback | Same bands as MR55 cl.41. Also applies to "large buildings". Exempt: residential ≤ 3 storeys or ≤ 10 m **and** ≤ 1,000 m² | Same | BCO cl.50 |
| Height plane | H ≤ 2 × distance to the far line of the nearest public road. **Exception:** a building on, or within 100 m of, a road ≥ 80 m wide, with an access ≥ 12 m wide, uses the widest road | Same, plus the exception (irrelevant for the example soi) | BCO cl.49 |

**Effect for the tool:** cl.52(1) makes **30 % of land** the open-space floor for *every* condo, and cl.52(6)/53 add a **front-yard rule**. v1 models cl.52(6) as: ≥ 12 m deep open strip along the road edge for buildings > 3 storeys, **or** the cl.53 alternative (building ≤ 20 m from the road, road-facing side > 1/8 of the perimeter). The checklist shows which route the design uses. The 1/6-perimeter continuity condition is checked approximately (strip length along the road ≥ perimeter/6).

---

## Open space: the tool applies all rules and uses the strictest

Notation: A = plot (land) area. GFA = total floor area, all floors of all buildings. Fmax = the largest single floor area of a building.

| # | Rule | Required open space | Base, stated precisely | Applies when |
|---|---|---|---|---|
| O1 | City plan OSR (cl.15/16/17 (2); OSR defined in cl.4) | **OSR × GFA**, with OSR = 5 % (ย.8), 4.5 % (ย.9), 4 % (ย.10) | Unbuilt, **uncovered** ground of the plot (ที่ว่างอันปราศจากสิ่งปกคลุม) ÷ **total floor area of all floors of all buildings** | Always |
| O1b | City plan permeable share (same clauses) | ≥ **50 % of the O1 open space** must be permeable ground for planting | The open space required by O1 | Always |
| O2 | MR33 cl.6(1) | **0.30 × A** | **Land area** used as the building site | High-rise (≥ 23 m) or extra-large (≥ 10,000 m²) |
| O3 | MR55 cl.33(1) | **0.30 × Fmax**, per building | The **largest single floor** of that building | Always (residential) |
| O4 | BMA BCO 2544 cl.52(1) | **0.30 × A** | **Land area** | Always (residential) |

**Required open space = max(O1, O2, O3, O4).** Permeable ground required = 0.5 × O1.
- MR33 and MR55 count pools, outdoor parking and structures ≤ 1.20 m high with no cover as ที่ว่าง. The city plan's base is uncovered ground. v1 counts open space conservatively as **plot area − ground-floor building footprint**, and the user can mark part of it as hardscape (the permeable check).
- Worked check, ย.9, A = 3,488 m², full FAR 7 (GFA 24,416 m²): O1 = 1,099 m²; O2 = O4 = 1,046 m²; O3 = 0.3 × Fmax. With a 1,500 m² floor plate, O3 = 450 m². **O1 governs (1,099 m²)** → max footprint about 2,389 m² (68 %). At lower FAR, O4 (30 % of land) governs. That is why all of them must be computed and the maximum taken.

---

## Building types: office and hotel limits in the brown zones (read 2026-12-12)

Source: the 2013 plan gazette text (ASA copy, see row 2 at the top), cl.15–17, prohibited-use lists. Read from the PDF text (PyMuPDF extraction), not from summaries. "พื้นที่ประกอบการ" (operating area) is approximated in the tool by total floor area, which is conservative.

| Zone | Hotels | Offices | Clause |
|---|---|---|---|
| ย.8 | > **50 rooms** prohibited unless on a road with right-of-way ≥ **16 m** or within **500 m** of a mass-transit station | > 1,000 m² prohibited, except: ≤ 2,000 m² if ROW ≥ 12 m or station ≤ 500 m; ≤ 5,000 m² if ROW ≥ 16 m or station; ≤ 10,000 m² if ROW ≥ 30 m or station. **> 10,000 m² always prohibited** | cl.15 (8), (12) |
| ย.9 | > **80 rooms** prohibited unless ROW ≥ **12 m** or station ≤ 500 m | > **10,000 m²** prohibited unless ROW ≥ **16 m** or station ≤ 500 m | cl.16 (8), (10) |
| ย.10 | > **80 rooms** prohibited unless ROW ≥ **12 m** or station ≤ 500 m | > **10,000 m²** prohibited unless ROW ≥ **12 m** or station ≤ 500 m | cl.17 (8), (10) |

Commercial use (cl.15 (11), cl.16 (9), cl.17 (9)) has its own 5,000 / 10,000 m² tiers; not modelled (no "retail" type in v1).

Station distance: the clause says "ภายในระยะ 500 เมตร จากบริเวณโดยรอบสถานีรถไฟฟ้าขนส่งมวลชน". The tool measures from the OSM station node to the nearest point of the plot boundary. MRT Ratchadaphisek (OSM node 13.7990048, 100.5745559) is ~76 m from the illustrative example plot, so the exceptions apply there.

## Open space for non-residential buildings (read 2026-12-12)

| Rule | Residential | Non-residential (office, hotel: commercial / public / other) | Source |
|---|---|---|---|
| MR33 cl.6 (high-rise / XL) | (1) 30 % of land | (2) **10 % of land**; 30 % if part is residential | ASA consolidated MR33 |
| MR55 cl.33 | (1) 30 % of largest floor | (2) **10 % of largest floor** | ASA consolidated MR55 |
| BCO 2544 cl.52 | (1) 30 % of land | (2) **10 % of land** | ASA copy of the ordinance |

~~Hotel classified as non-residential~~ **Corrected 2026-12-12 evening: hotels now use the 30 % rules** (see below).

## Re-check 2026-12-12 evening: exact Thai text of the station exemption and the 10 % open space

Quoted from the PyMuPDF extraction of the ASA copies. The MR33/MR55/BCO PDFs have a broken font map (e.g. "4" for ่, "3" for ้, "+" for ี่); those characters are restored by hand below, the words and numbers are unchanged.

**(a) 500 m station exemption: 2013 plan, ย.9 = cl.16 (ข้อ ๑๖), items (8) and (10):**
> (๘) โรงแรมตามกฎหมายว่าด้วยโรงแรมที่มีจํานวนห้องพักเกิน ๘๐ ห้อง เว้นแต่ที่ตั้งอยู่ริมถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๑๒ เมตร หรือตั้งอยู่ภายในระยะ ๕๐๐ เมตร จากบริเวณโดยรอบสถานีรถไฟฟ้าขนส่งมวลชน
> (๑๐) สํานักงานที่มีพื้นที่ประกอบการเกิน ๑๐,๐๐๐ ตารางเมตร เว้นแต่ที่ตั้งอยู่ริมถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๑๖ เมตร หรือตั้งอยู่ภายในระยะ ๕๐๐ เมตร จากบริเวณโดยรอบสถานีรถไฟฟ้าขนส่งมวลชน

ย.8 = cl.15 (8) hotels > 50 rooms (ROW ≥ 16 m or 500 m), (12)(ก)(ข)(ค) offices 1,000–2,000 / 2,000–5,000 / 5,000–10,000 m² (ROW ≥ 12 / 16 / 30 m or 500 m); nothing over 10,000 m² is excepted. ย.10 = cl.17 (8) hotels > 80 rooms (ROW ≥ 12 m or 500 m), (10) offices > 10,000 m² (ROW ≥ 12 m or 500 m).

**What it exempts:** only the item in the prohibited-use list ("ห้ามใช้ประโยชน์ที่ดินเพื่อกิจการ… เว้นแต่…"). It does **not** change FAR, OSR, setbacks, the height plane, or the MR33 cl.2 road-width test for high-rise / extra-large buildings (a different law). The engine already applied it only to the use cap (`landUse()` in rules.ts) — confirmed, no change. Separate station-related FAR bonuses (cl.54: +20 % for public buildings within 500 m that add public parking) exist and are not modelled.

**(b) 10 % open space for non-residential buildings:**
> MR33 ข้อ 6 อาคารสูงหรืออาคารขนาดใหญ่พิเศษต้องมีที่ว่างไม่น้อยกว่าอัตราส่วนดังต่อไปนี้ (1) อาคารที่อยู่อาศัยต้องมีที่ว่างไม่น้อยกว่าร้อยละ 30 ของพื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร (2) อาคารพาณิชย์ โรงงาน อาคารสาธารณะ และอาคารอื่นที่ไม่ได้ใช้เป็นที่อยู่อาศัยต้องมีที่ว่างไม่น้อยกว่าร้อยละ 10 ของพื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร **แต่ถ้าอาคารนั้นใช้เป็นที่อยู่อาศัยรวมอยู่ด้วยต้องมีที่ว่างตาม (1)**

> MR55 ข้อ 33 (2) ห้องแถว ตึกแถว อาคารพาณิชย์ โรงงาน อาคารสาธารณะ และอาคารอื่นซึ่งไม่ได้ใช้เป็นที่อยู่อาศัย ต้องมีที่ว่างไม่น้อยกว่า 10 ใน 100 ส่วน ของพื้นที่ชั้นใดชั้นหนึ่งที่มากที่สุดของอาคาร **แต่ถ้าอาคารดังกล่าวใช้เป็นที่อยู่อาศัยด้วยต้องมีที่ว่างตาม (1)**

> BCO 2544 ข้อ 52 (2) ห้องแถว ตึกแถว อาคารพาณิชย์ โรงงาน อาคารสาธารณะและอาคารอื่น ซึ่งไม่ได้ใช้เป็นที่อยู่อาศัย ต้องมีที่ว่างไม่น้อยกว่า 10 ใน 100 ส่วนของพื้นที่ที่ดิน **แต่ถ้าอาคารนั้นใช้เป็นที่อยู่อาศัยด้วยต้องมีที่ว่างตาม (1)**

Definitions (MR55 cl.1, BCO cl.4(109), (112)): "อาคารสาธารณะ … เช่น โรงมหรสพ หอประชุม **โรงแรม** โรงพยาบาล …"; "อาคารอยู่อาศัย หมายความว่า อาคารซึ่งโดยปกติบุคคลใช้อยู่อาศัยได้ทั้งกลางวันและกลางคืน **ไม่ว่าจะเป็นการอยู่อาศัยอย่างถาวรหรือชั่วคราว**".

**Verdict:** 10 % is solid for **offices**. For **hotels** it is weaker than I said: a hotel is listed as a public building, but guests stay day and night, and the "also used for dwelling → item (1)" proviso can put it at 30 %. **Engine changed: hotels now use 30 %** (conservative); offices keep 10 %. Test: designs.test.ts "hotels keep the 30 % residential open space".

## Front open space: BCO 2544 cl.52(6) and cl.53 (modelled 2026-12-12 evening)

> ข้อ 52 (6) อาคารพาณิชย์ โรงงานอุตสาหกรรม คลังสินค้า อาคารสาธารณะ อาคารสูงเกิน 2 ชั้นหรือสูงเกิน 8 เมตร ยกเว้นอาคารอยู่อาศัยสูงไม่เกิน 3 ชั้น ที่ไม่อยู่ริมทางสาธารณะ ให้มีที่ว่างด้านหน้ากว้างไม่น้อยกว่า 6 เมตร อาคารตามวรรคหนึ่งถ้าสูงเกิน 3 ชั้น ให้มีที่ว่างกว้างไม่น้อยกว่า 12 เมตร ที่ว่างตามวรรคหนึ่งและวรรคสอง ต้องมีพื้นที่ต่อเนื่องกันยาวไม่น้อยกว่า 1 ใน 6 ของความยาวเส้นรอบรูปภายนอกอาคาร … และที่ว่างนี้ต้องต่อเชื่อมกับถนนภายในกว้างไม่น้อยกว่า 6 เมตรออกสู่ทางสาธารณะได้ …
> ข้อ 53 อาคารอยู่ริมทางสาธารณะที่ไม่ต้องมีที่ว่างตามข้อ 52(3) และ 52(6) ต้องมีลักษณะ ดังนี้ แนวอาคารด้านที่ประชิดติดริมทางสาธารณะ ต้องมีความยาวมากกว่า 1 ใน 8 ส่วนของความยาวเส้นรอบรูปภายนอกของอาคาร ทั้งนี้ แนวอาคารด้านที่ประชิดติดทางสาธารณะต้องห่างทางสาธารณะไม่เกิน 20 เมตร

How the checker applies it (check.ts, "Front open space" row), for designs > 2 storeys or > 8 m with a road edge:
- **cl.53 route:** sum the ground-floor outer walls that face the road (roughly parallel to it, nothing of the building between them and the road) and lie ≤ 20 m from the road line; pass if > 1/8 of the ground floor's outer perimeter.
- **cl.52(6) route** (if cl.53 fails): the building's minimum distance from the road ≥ 12 m (> 3 storeys) or 6 m, and the road frontage ≥ 1/6 of the perimeter.
- Not checked: the "connected to a ≥ 6 m internal road" requirement, and side spaces counted toward the 1/6 length.
- All three generated designs pass by cl.53 on the example plot (front walls 2–6 m from the soi). A test builds a flag lot with a block 25 m back that fails both routes.

