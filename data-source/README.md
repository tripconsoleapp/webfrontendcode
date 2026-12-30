# Plan data — CSV source files

Edit these in Google Sheets (or any spreadsheet), export as CSV back into
this folder with the same filenames, then run:

```
npm run plan:import
```

This validates every row and, if there are no errors, rewrites the JSON
files under `lib/plan/data/` that the app actually reads. If there are
errors, nothing is written — fix the CSV and re-run.

A `|` inside a cell separates multiple values (e.g. `themes`, `placeIds`).
A `verified` column is `true` or `false` — leave it `false` until someone
has actually confirmed the number/date/rate against a real source.

Two files are **not** part of this import: `destinations.json` (core
fields — name, region, bestMonths, typicalDays) and `activities.json` are
hand-maintained directly in `lib/plan/data/`, since this prompt's CSV set
doesn't include a destinations.csv or activities.csv. `rush.csv` is the
exception — it only replaces `destinations.json`'s `rushPeriods` field,
nothing else on that record.

## places.csv

One row per visitable place (a temple, a beach, a museum — the things that
make up a destination).

| Column | Type | Notes |
|---|---|---|
| id | text | Unique. Used as a foreign key everywhere else. |
| name | text | |
| nameMl | text | Malayalam name. |
| destinationId | text | Must match an id in `lib/plan/data/destinations.json`. |
| themes | list | e.g. `heritage\|cultural` |
| lat, lng | number | Required — a missing coordinate fails the import. |
| visitHours | number | Typical hours to spend here. |
| bestMonths | list of numbers | 1–12. |
| closedDays | list | e.g. `monday` |
| timings | text | Free text, optional. |
| entryFee | number | Optional (leave blank if unknown). Negative fails the import. |
| studentFriendly | true/false | |
| notes | text | Optional. |
| verified | true/false | |

## stays.csv

One row per hotel/homestay/resort/budget lodge.

| Column | Type | Notes |
|---|---|---|
| id | text | Unique. |
| name | text | |
| destinationId | text | Must match `destinations.json`. |
| type | text | `budget`, `hotel`, `homestay`, `resort`, or `kerala-tourism-style`. |
| partnerId | text | Optional — must match an id in `partners.csv`/`partners.json` if set. Leave blank until a real partner is onboarded. |
| rateDouble, rateTriple, rateQuad | number | Per-room rates. Negative fails the import. |
| extraBedRate | number | |
| maxExtraBedsPerRoom | number | |
| checkInTime, checkOutTime | text | e.g. `12:00` |
| studentFriendly | true/false | |
| verified | true/false | |
| fieldNote | text | Optional, free text. |

## vehicles.csv

One row per vehicle type available for hire.

| Column | Type | Notes |
|---|---|---|
| id | text | Unique. |
| name | text | |
| seats | number | |
| ratePerKm | number | Negative fails the import. |
| minKmPerDay | number | |
| driverBattaPerDay | number | Negative fails the import. |
| nightHaltCharge | number | Negative fails the import. |
| tollPer100Km | number | Negative fails the import. |
| largeBusRestricted | true/false | Flags vehicles often restricted on narrow ghat/hill roads. |
| partnerId | text | Optional — must match `partners.csv`/`partners.json` if set. |
| verified | true/false | |
| fieldNote | text | Optional. |

## routes.csv

One row per ready-made, curated route shown on the "Ready routes" tab.

| Column | Type | Notes |
|---|---|---|
| id | text | Unique. |
| title | text | |
| titleMl | text | Malayalam title. |
| themes | list | e.g. `hill\|nature` |
| tripTypes | list | e.g. `school\|college\|family\|corporate\|pilgrimage` |
| days | number | |
| placeIds | list | In visit order. Every id must exist in `places.csv`. |
| notes | text | Optional, shown to the traveller. |

## rush.csv

One row per named crowded period for a destination. A destination can have
zero, one, or several rows. Re-running the import replaces a destination's
entire rush-period list with whatever rows reference its id here — delete
a row to remove that period.

| Column | Type | Notes |
|---|---|---|
| destinationId | text | Must match `destinations.json`. |
| label | text | e.g. `Thrissur Pooram festival` |
| startMonth, startDay | number | 1–12 / 1–31. |
| endMonth, endDay | number | Can wrap past December into January. |
| verified | true/false | |

## partners.csv

One row per revenue-share partner. Internal only — never shown to the
traveller.

| Column | Type | Notes |
|---|---|---|
| id | text | Unique. |
| name | text | |
| type | text | `ktdc`, `private_stay`, `ksrtc`, `private_operator`, or `restaurant`. |
| commissionRate | number | Percent. Always `0` for `ksrtc` — see profitShareRate instead. Negative fails the import. |
| profitShareRate | number | Percent. Only meaningful for `ksrtc`; leave blank for every other type. |
| revenueShareNote | text | |
| gstNote | text | e.g. `confirm with CA` |
| verified | true/false | |
