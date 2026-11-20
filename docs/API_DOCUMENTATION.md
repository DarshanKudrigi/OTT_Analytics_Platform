# OTT Analytics Platform — REST API Specification

The backend is built with **FastAPI** providing high-throughput, async REST endpoints serving structured statistical aggregations across multi-streaming catalogs (Netflix, Amazon Prime Video, JioHotstar), full-text search with dynamic multi-attribute filtering, batch dataset ingestion with duplicate detection, and streaming CSV data export.

**Base URL**: `http://127.0.0.1:8000/api`  
**Swagger UI Interactive Documentation**: `http://127.0.0.1:8000/docs`  
**ReDoc Specification**: `http://127.0.0.1:8000/redoc`

---

## 1. Endpoints Overview

| Method | Endpoint | Description | Query Parameters / Payload |
|---|---|---|---|
| `GET` | `/api/health` | Service health status & platform metadata | None |
| `GET` | `/api/summary` | Top-level KPI counts & catalog boundaries | None |
| `GET` | `/api/movies` | Movie statistics, duration histogram & top directors | None |
| `GET` | `/api/tvshows` | TV Show metrics & season breakdown | None |
| `GET` | `/api/countries` | Top content-producing nations | `limit` (default: 15) |
| `GET` | `/api/genres` | Top catalog genres with movie/TV split | `limit` (default: 15) |
| `GET` | `/api/ratings` | Content maturity ratings & audience classifications | None |
| `GET` | `/api/trends` | Historical release output by year | None |
| `GET` | `/api/search` | Full-text search with dynamic multi-faceted filters & pagination | `query`, `platform`, `type`, `country`, `genre`, `rating`, `release_year`, `duration`, `sort_by`, `sort_order`, `page`, `page_size` |
| `POST` | `/api/titles` | Add a new title (Movie / TV Show) with duplicate verification | Request body (`CreateTitleRequest`) |
| `DELETE` | `/api/titles/{show_id}` | Delete a title by show_id and recalculate analytics | Path parameter `show_id` |
| `GET` | `/api/export/csv` | Download matching filtered catalog as CSV | `query`, `platform`, `type`, `country`, `genre`, `rating`, `release_year`, `duration` |
| `GET` | `/api/ingestion/schema` | Standard 11-column data dictionary, headers, data types, and sample rows | None |
| `GET` | `/api/ingestion/template` | Download official pre-formatted ingestion template (`csv` or `excel`) | `format` (`csv` or `excel`) |
| `POST` | `/api/ingestion/upload` | Upload CSV or Excel file with duplicate detection & summary | Multipart form file (`.csv`, `.xlsx`, `.xls`) |
| `POST` | `/api/ingestion/reset` | Restore dataset back to baseline 8,807 records | None |

---

## 2. Ingestion & Duplicate Detection

### Standard 11-Column Format
`type, title, director, cast, country, date_added, release_year, rating, duration, listed_in, description`

- **Required Fields**: `type`, `title`, `release_year`
- **Optional Fields**: `director`, `cast`, `country`, `date_added`, `rating`, `duration`, `listed_in`, `description`, `platform`

### Duplicate Checking Strategy
- Normalized title (case-insensitive, whitespace-collapsed, unicode-normalized).
- Content type (`Movie` or `TV Show`).
- Release year.
- Production country overlap.
- Show ID matching (when present).

### Upload Summary Response
```json
{
  "status": "success",
  "message": "Successfully imported 120 new records (15 duplicate records skipped, 2 invalid records skipped). Catalog total: 8,927 titles.",
  "total_rows": 137,
  "records_ingested": 120,
  "records_imported": 120,
  "duplicate_records_skipped": 15,
  "invalid_records_skipped": 2,
  "final_total_records": 8927,
  "total_records": 8927,
  "matched_headers": ["type", "title", "release_year", "director", "country", "rating", "duration", "listed_in"],
  "sample_titles": ["Example Title 1", "Example Title 2"]
}
```
