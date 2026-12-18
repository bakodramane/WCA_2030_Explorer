# Evaluation — current data

Data: `public\data` — 414 chunks, 1020 embedded vectors. Ranking: `chunk-raw`. Thresholds: semantic 0.52, Q&A 0.8, lexical floor 0.38. Recall = the expected paragraph, or a chunk within one printed page of the expected page (short queries: the answer chunk contains the term; an item card or curated row counts when its verbatim text holds the answer).

## Full cascade (as the UI runs it)

|  | n | answered | recall@1 | recall@5 | top citation correct (of answered) |
| --- | --- | --- | --- | --- | --- |
| all gold | 140 | 97.9 % | 69.3 % | 85.7 % | 70.1 % |
| reworded | 80 | 97.5 % | 61.3 % | 82.5 % | 61.5 % |
| new | 40 | 100.0 % | 75.0 % | 90.0 % | 75.0 % |
| short | 20 | 95.0 % | 90.0 % | 90.0 % | 94.7 % |

Tier that answered: verified 41, document 90, not-found 3, glossary 6.

## Document tier only (lookups and Q&A bypassed): ranking comparison (C0.1)

| ranking | n | answered | recall@1 | recall@5 | top citation correct (of answered) |
| --- | --- | --- | --- | --- | --- |
| `section` | 140 | 94.3 % | 53.6 % | 77.1 % | 56.1 % |
| `chunk` | 140 | 97.9 % | 55.7 % | 80.7 % | 56.9 % |
| `chunk-raw` | 140 | 97.9 % | 63.6 % | 87.1 % | 64.2 % |

## False answers (full cascade; lower is better)

| set | questions | answered (false) | rate |
| --- | --- | --- | --- |
| tuning (off-topic.json) | 60 | 0 | 0.0 % |
| held-out (off-topic-heldout.json) | 36 | 2 | 5.6 % |
| near-domain traps (subset of held-out) | 10 | 2 | 20.0 % |
| held-out 2 (off-topic-heldout2.json; written before the entity gate was measured) | 36 | 2 | 5.6 % |
| near-domain traps (subset of held-out 2) | 10 | 1 | 10.0 % |

Leaked (held-out): “Which country has the largest cattle herd?”; “Which fertilizer should I use on my tomato plants?”

Leaked (held-out 2): “Which ocean is the saltiest?”; “What pesticide kills aphids on beans?”

## Semantic threshold sweep (document tier, raw best-window cosine)

| value | gold answered | gold recall@5 | tuning false | held-out false | near-domain false |
| --- | --- | --- | --- | --- | --- |
| 0.30 | 100.0 % | 90.0 % | 7/60 | 7/36 | 4/10 |
| 0.32 | 100.0 % | 90.0 % | 6/60 | 6/36 | 4/10 |
| 0.34 | 100.0 % | 90.0 % | 5/60 | 6/36 | 4/10 |
| 0.36 | 100.0 % | 90.0 % | 2/60 | 5/36 | 3/10 |
| 0.38 | 100.0 % | 90.0 % | 1/60 | 5/36 | 3/10 |
| 0.40 | 100.0 % | 90.0 % | 1/60 | 4/36 | 3/10 |
| 0.42 | 99.3 % | 89.3 % | 1/60 | 3/36 | 3/10 |
| 0.44 | 98.6 % | 88.6 % | 1/60 | 3/36 | 3/10 |
| 0.46 | 98.6 % | 88.6 % | 1/60 | 3/36 | 3/10 |
| 0.48 | 98.6 % | 87.9 % | 1/60 | 2/36 | 2/10 |
| 0.50 | 98.6 % | 87.9 % | 1/60 | 2/36 | 2/10 |
| 0.52 | 97.9 % | 87.1 % | 0/60 | 2/36 | 2/10 |
| 0.54 | 96.4 % | 83.6 % | 0/60 | 1/36 | 1/10 |
| 0.56 | 95.7 % | 82.1 % | 0/60 | 1/36 | 1/10 |
| 0.58 | 95.7 % | 80.7 % | 0/60 | 1/36 | 1/10 |
| 0.60 | 95.0 % | 81.4 % | 0/60 | 0/36 | 0/10 |

Lowest threshold with 0 tuning false answers: **0.52** → 97.9 % / 87.1 % / 0/60 / 2/36 / 2/10 (answered / recall@5 / tuning / held-out / near-domain).

## Lexical-fallback floor sweep (semantic threshold at its current value)

| value | gold answered | gold recall@5 | tuning false | held-out false | near-domain false |
| --- | --- | --- | --- | --- | --- |
| 0.30 | 97.9 % | 87.1 % | 1/60 | 2/36 | 2/10 |
| 0.34 | 97.9 % | 87.1 % | 0/60 | 2/36 | 2/10 |
| 0.38 | 97.9 % | 87.1 % | 0/60 | 2/36 | 2/10 |
| 0.42 | 97.9 % | 87.1 % | 0/60 | 2/36 | 2/10 |
| 0.46 | 97.1 % | 86.4 % | 0/60 | 2/36 | 2/10 |
| lexical off | 95.0 % | 84.3 % | 0/60 | 2/36 | 2/10 |

A pure domain-vocabulary query (C0.2) keeps floor 0 in every row.

## Curated-Q&A threshold sweep (full cascade)

| Q&A threshold | gold recall@5 | reworded | new | short | answered by Q&A | tuning false | held-out false | near-domain false |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0.50 | 62.9 % | 66.3 % | 47.5 % | 80.0 % | 126 | 0/60 | 2/36 | 2/10 |
| 0.55 | 65.7 % | 67.5 % | 55.0 % | 80.0 % | 121 | 0/60 | 2/36 | 2/10 |
| 0.60 | 68.6 % | 67.5 % | 65.0 % | 80.0 % | 110 | 0/60 | 2/36 | 2/10 |
| 0.65 | 74.3 % | 70.0 % | 77.5 % | 85.0 % | 96 | 0/60 | 2/36 | 2/10 |
| 0.70 | 77.1 % | 72.5 % | 82.5 % | 85.0 % | 82 | 0/60 | 2/36 | 2/10 |
| 0.75 | 80.7 % | 73.8 % | 90.0 % | 90.0 % | 61 | 0/60 | 2/36 | 2/10 |
| 0.80 | 85.7 % | 82.5 % | 90.0 % | 90.0 % | 41 | 0/60 | 2/36 | 2/10 |
| 0.85 | 87.1 % | 83.8 % | 92.5 % | 90.0 % | 25 | 0/60 | 2/36 | 2/10 |
| 0.90 | 86.4 % | 83.8 % | 90.0 % | 90.0 % | 15 | 0/60 | 2/36 | 2/10 |
| 0.95 | 87.9 % | 85.0 % | 92.5 % | 90.0 % | 6 | 0/60 | 2/36 | 2/10 |
