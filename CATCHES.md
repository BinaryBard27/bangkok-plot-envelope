# CATCHES.md — where a guess (mine or the AI's) was wrong, and how it was caught

## 2026-12-11 — Which Bangkok plan is in force
- **The guess (mine):** the 2025–26 revision is in force, because a 2013 plan would be 13 years old and city plans usually get replaced on a fixed cycle.
- **Actually:** the 2013 plan is still in force. Its own clause 1 gave it 5 years, but section 111 para 1 of the Town Planning Act B.E. 2562 keeps old-law plans in force until a replacement takes effect. The 4th revision is still a draft: its 90-day posting ended 9 Nov 2026, it is at step 10 or 11 of 18 per Nov 2026 news, and it is expected in 2027.
- **Why the guess was wrong:** I assumed a fixed replacement cycle. The 2019 Act turned the 5-year expiry into "in force until replaced", so a plan's age says nothing about whether it applies.
- **How it was verified:** the coding agent could not open the Royal Gazette (403). I opened the 2019 Act PDF on ratchakitcha.soc.go.th with Claude in Chrome in my planning chat and read section 111 on Vol. 136 Part 71 Kor p.69. The agent then read clause 1 of the 2013 plan from the gazette PDF (Vol. 130 Part 41 Kor, 16 May 2013). The draft's status is secondary-sourced only (news), because bmaplanning.bangkok.go.th returned 502.

## 2026-12-11 — News: "> 10,000 m² and > 23 m need a 10 m road" (from the 2013 plan)
- **Actually:** it is not in the 2013 plan. The plan's text has no "23 m" and no residential road-width rule for ย.8–ย.10. It is MR33 cl.2: high-rise (≥ 23 m) **or** extra-large (≥ 10,000 m²) needs ≥ 12 m frontage on a road with a right-of-way of ≥ 10 m. Above 30,000 m² the road must be ≥ 18 m.
- **How it was caught:** the agent searched the full extracted text of the 2013 gazette for "๒๓ เมตร" and the road-width clauses, then read MR33's definitions and cl.2 directly.
