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
- `in/2026-11-26` is built on `in/2025-06-30` (scripts/trade-in-effective.ts in the main repository): the Finance Act,
  2026 amendments of the First Schedule (rates, split and inserted tariff items); `BCE` measures, the effective rates of
  Notification No. 45/2025-Customs as amended (one per serial number and tariff item; without `conditions` only when
  the entry covers all goods of the item); `IGT` IGST at the rate of Notification No. 9/2025-Integrated Tax (Rate) or a
  text duty listing the candidate entries; `SWS` (role `surcharge`, 10% of the customs duties in `surchargeOn`) and
  `AID` (AIDC) where no SWS or AIDC notification names the item, otherwise a text duty; `HCS`, `RIC` and `NCD` flag
  levies that are not loaded. A row read from a 2024 chapter file has a "Tariff baseline" note: the Finance (No. 2) Act,
  2024 and the Finance Act, 2025 are not applied to it.

### US (HTSUS) specifics

- One row per declarable line of chapters 1 to 98: the 10-digit statistical reporting number (or the 8-digit subheading
  where none exists), with the rates of its 8-digit rate line. `GEN` is the General (column 1) rate for all countries
  except the column 2 countries of General Note 3(b) (Belarus, Cuba, North Korea, the Russian Federation), `CL2` the
  column 2 rate for those, and one preference measure per program symbol of the Special column: `SPI` programs are
  applied with proof of origin (FTAs, USMCA, CAFTA-DR, CBERA, CBTPA, AGOA until 31 December 2026), `SPC` are shown but
  depend on conditions (B, C, K, L, E*, P+, S+), `SPX` are not in effect (GSP, which Congress has not renewed; the
  Nepal program, terminated on 1 January 2026). Program countries are checked against the General Notes text at build.
- Section 301 duties on products of China (`301`) are linked only where U.S. notes 20 and 31 to subchapter III of
  chapter 99 enumerate the subheading or statistical number (Lists 1, 2, 3 and 4A; the four-year review headings
  9903.91.01 to 9903.91.11 with their dates). Exclusions (9903.88.69, 9903.88.70) are a condition, not applied.
- Section 232 duties of U.S. note 16 (`232`, headings 9903.82.02-9903.82.26 that name the lists of note 16(c):
  aluminum, steel, copper and derivatives) are linked to the listed provisions with a text duty and the heading's
  wording as a condition (origin, 15% metal weight outside chapters 72-76, base-rate tests); they are never summed.
- Not linked to goods lines: other Section 232 programs and chapter 99 duties whose notes define the goods by
  description, content or origin. Chapter 99 headings are rows of `tariff-ch99` with the heading's wording; headings 9903.01 and
  9903.02 carry a note quoting Executive Order 14389 (91 FR 9437), which ended the IEEPA duties, and 9903.03.01 to
  9903.03.11 the HTS compiler's note that the Section 122 surcharge expired at the close of July 23, 2026. Subchapter II
  (9902) is left out: its effective period ended on 31 December 2020.
- `footnotes` keeps the line's HTS footnotes; rates other than the plain forms (Free, %, ¢ or $ per unit, sums of
  those) stay text.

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
| `us/2026-11-10` | United States (us): the Harmonized Tariff Schedule of the United States, 2026 HTS Revision 23 (in effect from 2026-11-10) | The U.S. International Trade Commission's [HTS](https://hts.usitc.gov/) REST export (one JSON file per chapter), with the General Notes and the chapter 99 PDF of the release (program symbols and countries; U.S. notes 20 and 31) | Works of the U.S. Government are not subject to copyright in the United States (17 U.S.C. 105). U.S. Customs and Border Protection makes the final determination of classification and duty |
| `in/2026-11-26` | India (in): the tariff in force on 2026-11-26 (`in/2025-06-30` with the Finance Act, 2026, the effective rates of Notification No. 45/2025-Customs as amended, IGST, SWS and AIDC) | [CBIC's tax information portal](https://taxinformation.cbic.gov.in/) (Customs and IGST rate notifications) and the [Gazette of India](https://egazette.gov.in/WriteReadData/2026/269757.pdf) (Finance Act, 2026) | Public law; no reuse licence is stated on either site (the owner checks). The Gazette is authoritative |
| `in/2025-06-30` | India (in): the First Schedule to the Customs Tariff Act, 1975 (import tariff), basic customs duty only | The Central Board of Indirect Taxes and Customs' compiled [Customs Tariff "Tariff (as on 30.06.2025)"](https://www.cbic.gov.in/entities/cbic-content-mst/MTcyNDYy), one PDF per chapter, read chapter by chapter: standard and preferential-area rates as printed. Not included: effective rates under exemption notifications, the Social Welfare Surcharge, AIDC, IGST, compensation cess and FTA notifications. Chapter 4's file on cbic.gov.in is an index of exemptions, not the chapter, so chapter 4 is missing | Public law (an Act of Parliament) in an official CBIC compilation; no reuse licence is stated on cbic.gov.in (the owner checks CBIC's terms). The Act as amended and the Gazette notifications are authoritative |

Contains public sector information licensed under the Open Government Licence v3.0 (UK) and data from the European
Commission's TARIC database (© European Union, reused under Commission Decision 2011/833/EU, source acknowledged), and the Harmonized
Tariff Schedule of the United States published by the USITC (a work of the U.S. Government). The compilation is offered under
CC BY 4.0 like the rest of this repository, subject to the source's own terms. Figures are as the tariff stated them on
the folder's date; they are not a customs ruling.

Check a folder with `npm test` (test/trade.test.mjs verifies every hash and row count).
