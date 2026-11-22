# Trade data: national tariffs as NDJSON shards

Tariff lines, preferential rates, extra duties, import VAT and excise per destination country, in the
[CalcBloc data schema v2](https://calcbloc.com/developers) shard layout. The CalcBloc API (`/api/v1/tariffs`,
`/api/v1/trade-agreements`, `/api/v1/import-duty`) serves exactly these files: the main CalcBloc repository pins each
set by the SHA-256 of its `manifest.json` and refuses a set that does not match.

## Layout

```
trade/<tariff>/<YYYY-MM-DD>/        one folder per tariff and the date its measures were read as of
  manifest.json                     every file with its row count, size and SHA-256; source, licence, counts
  tariff-ch<NN>.ndjson.gz           one JSON object per line: a 10-digit commodity code of HS chapter NN with all
                                    its measures (third-country duty, preferences, quotas, suspensions, extra duties,
                                    VAT, excise), each duty as a structured expression and in the tariff's own wording
  reference.json                    measure types, geographical areas with their members, legal acts (legislation.gov.uk
                                    links), tariff-rate quota definitions
  agreements.json                   agreement records (parties, title, signing date where an official title states it,
                                    rules of origin, sources) and the tariff scheme each one maps to
```

Every row carries `source` (the API document it was read from) and `page` (the public tariff page for the code).

## Tariffs

| Folder | Destination | Source | Licence |
|---|---|---|---|
| `uk/2026-11-22` | United Kingdom (gb) | [UK Trade Tariff](https://www.trade-tariff.service.gov.uk/) API, HM Revenue & Customs and the Department for Business and Trade | [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) |

Contains public sector information licensed under the Open Government Licence v3.0. The compilation is offered under
CC BY 4.0 like the rest of this repository, subject to the source's own terms. Figures are as the tariff stated them on
the folder's date; they are not a customs ruling.

Check a folder with `npm test` (test/trade.test.mjs verifies every hash and row count).
