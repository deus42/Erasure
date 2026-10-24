# Linear: Block 1 current copy map

Сверка 2026-10-23. D0 `bd4791a5` и регистрация ключей `cc2308b4` уже доставлены; повторно создавать тикеты не нужно. Текущая матрица фактов — README, журнал сверки — `progress/GET-217.md`. Обновлять существующие тикеты через Linear MCP, полным текстом из источника; затем читать описание и статус обратно. Сохранять поля/связи вне текущей сверки. Только автоматическая нормализация Markdown и issue links может отличаться.

| Alias | Key | Current state | Complete description source |
| --- | --- | --- | --- |
| B1 | GET-217 | In Progress | Full README, then full F0, separated by a horizontal rule |
| B1-V1 | GET-218 | In Review | Implementation plan §7, up to (excluding) §8 |
| B1-V2a | GET-219 | In Review | V2 «Общие правила», then full V2a |
| B1-V2b | GET-220 | In Review | V2 «Общие правила», then full V2b |
| B1-V2c | GET-221 | In Review | V2 «Общие правила», then full V2c |
| B1-V3 | GET-222 | In Review | Full V3 |
| B1-W1 | GET-223 | In Review | Full W1 |
| B1-Y1 | GET-224 | In Review | Full Y1 |
| B1-V4 | GET-225 | In Progress | Full V4 (V4a/V4b committed; V4c unwired) |
| B1-C1 | GET-226 | Todo | C1 wrapper below, then full C0 |
| B1-W2 | GET-227 | In Progress | Full W2 (unpublished preview) |
| B1-W3 | GET-228 | Todo | Full W3 |
| B1-V5 | GET-229 | In Review | Full V5/endings, with its ownership split |
| B1-E1 | GET-230 | In Review | Full V5/endings, with its ownership split |
| B1-W4 | GET-231 | Todo → In Progress after docs gate | Full W4-h3-world-graphics.md; W1/W2 baseline, W3 parked 2026-10-24; reference attached |

V2 common rules include the accepted 2026-10-19 dock/Paranoia/safehouse amendment. For V2a/b, stop at the next `## V2…` heading; V2c extends to EOF. Preserve recorded historical/cancelled sections as labelled in the source. All per-package sources are in this directory; V1 source is `docs/superpowers/plans/2026-10-18-block-1-implementation-plan.md`.

Y2 is approved/spec-only, C2 is draft and A1 is deferred last/spec absent. None has a registered key; this synchronization does not create any. C0 is an approved design deliverable under the parent, not a separate unstarted runtime ticket. I1 whole-slice acceptance remains open. No Done: acceptance of a shown candidate does not prove requester verification of a committed build.

## C1 description wrapper

Copy the following wrapper verbatim, then `C0-cast.md` in full:

<!-- C1-COPY-START -->
# B1-C1 — Portrait concepts for the eight approved people

Scope from Deus's approved handoff (2026-10-21): 2–3 portrait concepts each for Lira, Naila, Ban, gate guard, patrol officer, office worker, elderly woman, salaryman. Astra prepares the concepts; Deus chooses the faces. Follow C0 §1–2 wardrobe/badge rules. Do not replace live portraits or produce C2 sprites in this package. Ask Claude about missing values; do not invent them.

Canonical portrait rule from `memory-bank/01 MVP/48 Actors & Portraits.md` §9:

* Named-actor portrait presentation, where required by authored dialogue or debrief, uses the same stable identity and graphic-noir treatment as the world actor. Each identity portrait is a `256×256` PNG with one identity, no text, face/shoulders inside the central 80% safe area, registered provenance/hash/byte metrics, and a neutral diagnostic fallback.

Source: approved C0 commit `43457c7a`. Full cast specification follows.
<!-- C1-COPY-END -->

## Historical D0 handoff — already performed

The original D0 handoff created GET-217–GET-223 and re-copied GET-139, GET-201, GET-203, GET-204, GET-206, GET-209, GET-210, GET-216, GET-179, GET-213 and GET-214 from `15 Linear Implementation Program.md`; GET-205/GET-206 received scope comments. Later C0 handoff and GET-224–GET-230 registration/readbacks are recorded in that program. These are historical records, not instructions to create duplicates, repeat comments or commit this audit.
