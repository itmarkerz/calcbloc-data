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
  reference.json                    measure types, geographical areas with their members, legal acts (legislation.gov.uk or EUR-Lex
                                    links), tariff-rate quota definitions
  agreements.json                   agreement records (parties, title, signing date where an official title states it,
                                    rules of origin, sources) and the tariff scheme each one maps to
```

Every row carries `source` (the document it was read from: the UK Trade Tariff API document, or the TARIC extraction
file on CIRCABC) and `page` (the public tariff page for the code).

### India specifics

- One row per 8-digit tariff item; `mfn` is the printed standard rate of basic customs duty (measure type `BCD`, all
  origins) and `BCP` the printed preferential-area rate where there is one. Only the plain printed forms are parsed
  ("10%", "Free", "Rs. 30 per kg", "20% or Rs. 45 per piece, whichever is higher"); every other rate is text.
- Items whose rate could not be read from the PDF keep their code and description with a text duty that says so
  (`counts.rates_not_read`); nothing is estimated. The manifest records the vintage of each chapter file (CBIC reuses
  chapter files from earlier compilations where a chapter did not change).

### EU (TARIC) specifics

- One row per code declarable on the reference date, with the measures attached to the code and to every ancestor
  (TARIC applies a measure to all codes below the one it is attached to). Measures ending before the reference date
  are left out; later-dated measures are kept with their dates.
- TARIC holds no VAT or excise: those are national. The CalcBloc API adds the member state's standard VAT rate from the
  Commission's Taxes in Europe Database.
- `sid` is built from the measure's TARIC key (code it is attached to / measure type / geographical area / additional
  code / order number / start date): the extractions carry no measure ids.
- Duties set by documents (an exporter's own anti-dumping rate with invoice D008, the residual rate otherwise) keep
  every branch in `conditions`, each with its parsed `expression`.
- `other_charge` measures (type 107 flat duty on low-value consignments, 800 Union handling fee) apply to particular
  consignments only.

## Tariffs

| Folder | Destination | Source | Licence |
|---|---|---|---|
| `uk/2026-11-22` | United Kingdom (gb) | [UK Trade Tariff](https://www.trade-tariff.service.gov.uk/) API, HM Revenue & Customs and the Department for Business and Trade | [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) |
| `eu/2026-11-01` | European Union (eu): the common customs tariff of the 27 member states | [TARIC](https://ec.europa.eu/taxation_customs/dds2/taric/taric_consultation.jsp?Lang=en) monthly database extractions (reference date 2026-11-01) published by the European Commission, Directorate-General for Taxation and Customs Union, on CIRCABC (interest group "TARIC and Quota data and information"); quota volumes from the weekly report on tariff quota imports; legal act titles from the Publications Office (EUR-Lex) | © European Union. Reuse authorised provided the source is acknowledged ([Commission Decision 2011/833/EU](https://eur-lex.europa.eu/eli/dec/2011/833/oj); Commission content under [CC BY 4.0](https://commission.europa.eu/legal-notice_en)). TARIC is not legally binding: the Official Journal of the European Union is |
| `in/2025-06-30` | India (in): the First Schedule to the Customs Tariff Act, 1975 (import tariff), basic customs duty only | The Central Board of Indirect Taxes and Customs' compiled [Customs Tariff "Tariff (as on 30.06.2025)"](https://www.cbic.gov.in/entities/cbic-content-mst/MTcyNDYy), one PDF per chapter, read chapter by chapter: standard and preferential-area rates as printed. Not included: effective rates under exemption notifications, the Social Welfare Surcharge, AIDC, IGST, compensation cess and FTA notifications. Chapter 4's file on cbic.gov.in is an index of exemptions, not the chapter, so chapter 4 is missing | Public law (an Act of Parliament) in an official CBIC compilation; no reuse licence is stated on cbic.gov.in (the owner checks CBIC's terms). The Act as amended and the Gazette notifications are authoritative |

Contains public sector information licensed under the Open Government Licence v3.0 (UK) and data from the European
Commission's TARIC database (© European Union, reused under Commission Decision 2011/833/EU, source acknowledged). The compilation is offered under
CC BY 4.0 like the rest of this repository, subject to the source's own terms. Figures are as the tariff stated them on
the folder's date; they are not a customs ruling.

Check a folder with `npm test` (test/trade.test.mjs verifies every hash and row count).
