# OTT Analytics Platform — System Architecture

## Architecture Overview

```
+-----------------------------------------------------------------------------------+
|                        OTT Analytics Platform Client                              |
|        (Next.js 14, TypeScript, Tailwind CSS, Recharts, Framer Motion)           |
+-----------------------------------------------------------------------------------+
       | (HTTP / REST)                                        | (Static fallback)
       v                                                      v
+--------------------------------------------------+   +-----------------------------+
|               FastAPI Application                |   | Cached Statistical Profiles |
| (Async Endpoints, Pydantic Models, CORS Filter)  |   | (Zero-Downtime Reliability) |
+--------------------------------------------------+   +-----------------------------+
       |
       v
+--------------------------------------------------+
|           OTT Core Analytics Services            |
|  - DataLoader (Resilient CSV & Excel Ingestion)  |
|  - DuplicateIndex (O(1) Deduplication Engine)    |
|  - DataCleaner (Standardized Transformations)    |
|  - AnalyticsService (Multi-Filter & Aggregations)|
+--------------------------------------------------+
       |
       v
+--------------------------------------------------+
|                 Data Storage                     |
|           data/netflix_titles.csv                |
|           (8,807 Rows, 12 Standard Columns)      |
+--------------------------------------------------+
```

## Architectural Highlights

1. **Decoupled Backend & Frontend**:
   - The FastAPI backend handles high-speed pandas computation, data-cleaning pipelines, multi-attribute faceted search querying, CSV/Excel batch ingestion with duplicate detection, and CSV export.
   - The Next.js frontend delivers responsive, accessible interfaces with a clean light theme, Recharts visualizations, interactive multi-attribute filtering, active filter tags, and catalog management modals.

2. **Zero External Dependency Risk**:
   - Runs 100% locally on standard Python and Node.js without requiring third-party cloud services, paid APIs, or database servers.

3. **Data Integrity & Backward Compatibility**:
   - Original EDA results, calculations, and visual styles from the source notebook are preserved, enhanced, and verified across both Jupyter and web interfaces.
