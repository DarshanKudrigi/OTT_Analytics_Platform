# 🎬 OTT Analytics Platform

> **Modern Multi-Streaming OTT Analytics & Data Exploration Platform**  
> A high-performance, enterprise-grade data science and web platform delivering interactive intelligence across major streaming services including **Netflix**, **Amazon Prime Video**, and **JioHotstar**. Built with **FastAPI**, **Next.js 14**, **TypeScript**, **Tailwind CSS**, and **Recharts**.

---

## 1. Project Overview

The **OTT Analytics Platform** is a decoupled, multi-streaming analytics solution designed to ingest, clean, explore, and visualize streaming titles.

Originally an exploratory data analysis (EDA) pipeline, the platform is architected into a modular, production-ready system featuring:
- **FastAPI REST API**: High-throughput statistical microservices with full OpenAPI/Swagger documentation, dynamic multi-attribute query engines, and streaming exports.
- **Modern Next.js Frontend**: Responsive web UI with light and dark themes, interactive charts, dynamic filter controls, active tag dismissals, and detailed title inspection.
- **Robust Dataset Modeling & Ingestion**: Batch upload support for CSV and Excel files in standard 11-column format with O(1) duplicate detection, metadata normalization, and upload summaries.
- **Reproducible Python Pipeline**: Standalone CLI analysis script and reproducible Jupyter notebook.
- **Automated Test Suite**: Unit and API tests covering analytics, ingestion, cleaning, and platform filtering.
- **No External Services Required**: Operates 100% locally with no paid APIs, cloud services, or external databases required.

---

## 2. Key Features

### 📊 Executive KPI Dashboard
- Instant visibility into primary catalog metrics: Total Titles (8,807+), Movies (6,131), TV Shows (2,676), Producing Nations (122), Directors (4,993), Genres (42), and Timeline Span.
- Real-time updates: Dashboard counts immediately reflect dataset uploads or deletions.

### 🔍 Catalog Data Explorer
- **Live Full-Text Search**: Instant search matching across title names, directors, cast members, synopses, genres, and countries.
- **Simultaneous Multi-Faceted Filters**:
  - **OTT Platform**: Netflix, Amazon Prime Video, JioHotstar, All Platforms.
  - **Content Type**: Movies or TV Shows.
  - **Release Year**: Specific release year or dynamic year ranges.
  - **Country**: Dynamic dropdown of content-producing nations.
  - **Genre**: Multi-category genres (Dramas, Comedies, Documentaries, Sci-Fi, etc.).
  - **Content Rating**: Maturity classifications (TV-MA, PG-13, R, TV-14, etc.).
  - **Duration**: Runtime brackets (< 60m, 60–90m, 90–120m, > 120m, 1 Season, 2+ Seasons, 3+ Seasons).
- **Active Filter Badges**: Visual tags showing all applied filters with one-click dismiss and "Clear All" functionality.
- **Dynamic Sorting & Pagination**: Configurable sort field, ascending/descending order, page sizes, and live record counts.
- **Direct Data Export**: Download filtered results instantly as CSV.
- **Title Detail Modal**: Deep inspection of director, cast, synopsis, runtime, and platform metadata.

### 📥 Dataset Ingestion & Deduplication
- **Multi-Format Ingestion**: Supports `.csv` and `.xlsx` files. Convert legacy `.xls` files to `.xlsx` or CSV before uploading; the current Excel reader uses `openpyxl`.
- **Standard 11-Column Format**:
  `type, title, director, cast, country, date_added, release_year, rating, duration, listed_in, description`
  *(Required: `type`, `title`, `release_year`; all other fields optional with defaults). An optional `platform` column identifies the streaming service.*
- **Reliable Duplicate Detection**: Deduplication using normalized title, content type, release year, and country overlap (does not rely solely on `show_id`).
- **Comprehensive Upload Summary**: Displays total rows in file, records imported, duplicates skipped, invalid rows skipped, and final total records.
- **Official Ingestion Templates**: One-click download of pre-formatted CSV and Excel templates.
- **One-Click Dataset Reset**: Replace the active catalog with the 8,807-record baseline. This discards uploaded titles and other catalog changes; export any records you want to keep first.

### 📈 Deep Visual Analytics
- **Content Type Ratio**: Donut chart with category breakdown.
- **Historical Release Trajectory**: Area gradient visualization of yearly catalog growth.
- **Top Content Hubs**: Horizontal stacked bar chart of top producing nations.
- **Genre Portfolio**: Multi-category distribution split by Movies and TV Shows.
- **Movie Duration Histogram**: Runtime frequency analysis isolating the 90–110m sweet spot.
- **Maturity Ratings Breakdown**: Demographic skew analysis across content classifications.

### Data Quality API
- `GET /api/quality` reports column and row completeness, missing-value heatmap data, duplicate titles and rows, and invalid-data issues.
- Inspect the response schema and try the endpoint in [Swagger UI](http://127.0.0.1:8000/docs).

---

## 3. Dataset Information

- **Active Dataset**: `data/netflix_titles.csv` (initially 8,807 records; uploads, additions, deletions, and resets persist here)
- **Baseline Backup**: `data/netflix_titles_baseline.csv` (8,807 rows and 12 columns; missing `platform` values default to Netflix)
- **Additional Dataset**: `data/netflix_titles_multi_platform.csv` (11,107 records; not automatically loaded)
- **Supported Platforms**: Multi-platform catalog support including Netflix, Amazon Prime Video, and JioHotstar.
- **Attributes**: `show_id`, `type`, `title`, `director`, `cast`, `country`, `date_added`, `release_year`, `rating`, `duration`, `listed_in`, `description`, `platform`.

---

## 4. Project Structure

```
Netflix-Analytics/
├── backend/
│   ├── app/
│   │   ├── api/                 # REST Route handlers (/api/*)
│   │   │   ├── countries.py     # Top content-producing countries
│   │   │   ├── export.py        # Filtered CSV export endpoint
│   │   │   ├── genres.py        # Genre distribution
│   │   │   ├── ingestion.py     # Schema, templates, batch upload, reset
│   │   │   ├── movies.py        # Movie analytics & runtime histograms
│   │   │   ├── quality.py       # Data completeness, duplicates, and anomalies
│   │   │   ├── ratings.py       # Maturity ratings distribution
│   │   │   ├── search.py        # Multi-attribute search & dynamic filters
│   │   │   ├── summary.py       # Executive KPI metrics
│   │   │   ├── titles.py        # Title creation & deletion
│   │   │   ├── trends.py        # Historical release output
│   │   │   └── tvshows.py       # TV show metrics & season breakdowns
│   │   ├── models/              # Pydantic schemas (schemas.py)
│   │   ├── services/            # Core business logic
│   │   │   ├── analytics_service.py # Aggregations, bins, multi-filter search
│   │   │   ├── data_cleaner.py      # Preprocessing & duration parsing
│   │   │   ├── data_quality_service.py # Data quality reporting
│   │   │   └── data_loader.py       # Ingestion, DuplicateIndex, templates
│   │   ├── config.py            # Global settings & paths
│   │   └── main.py              # FastAPI app & CORS middleware
│   ├── requirements.txt         # Backend Python dependencies
│   └── run_backend.py           # Backend startup runner
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js App Router
│   │   │   ├── analytics/       # Visual Analytics page
│   │   │   ├── dashboard/       # Executive KPI Dashboard page
│   │   │   ├── explorer/        # Data Explorer page with multi-filter
│   │   │   ├── layout.tsx       # Root layout & platform metadata
│   │   │   └── page.tsx         # Modern landing page
│   │   ├── components/          # UI widgets, modals, charts, navbar, footer
│   │   └── lib/                 # Typed API client (api.ts)
│   ├── package.json             # Frontend dependencies
│   ├── tailwind.config.ts       # Tailwind CSS styling configuration
│   └── tsconfig.json            # TypeScript configuration
├── data/
│   ├── netflix_titles.csv       # Active OTT catalog dataset
│   └── netflix_titles_baseline.csv # Baseline reference dataset (8,807 rows)
├── notebooks/
│   └── netflix_data_analysis.ipynb # Reproducible Jupyter EDA notebook
├── outputs/                     # Generated PNG chart visualizations
├── tests/                       # Pytest automated test suite
├── docs/
│   ├── API_DOCUMENTATION.md     # Full REST API specifications & schemas
│   └── ARCHITECTURE.md          # System architecture breakdown
├── DEPLOYMENT_GUIDE.md          # Production cloud & Docker deployment guide
├── requirements.txt             # Root Python dependencies
├── run_analysis.py              # Standalone CLI analysis script
└── README.md                    # Platform documentation
```

---

## 5. System Requirements

- **Python**: 3.10 to 3.14 (tested and verified on Python 3.14.0)
- **Node.js**: 18.x or 20.x (tested and verified on Node v20.x)
- **Package Managers**: `pip` and `npm`
- **Operating System**: Windows, macOS, or Linux

---

## 6. Installation & Setup

### Step 1: Clone and Navigate to the Repository
```bash
git clone <repository-url>
cd Netflix-Analytics
```

### Step 2: Set Up Python Virtual Environment
```powershell
# Windows PowerShell
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Linux / macOS
python3 -m venv .venv
source .venv/bin/activate
```

### Step 3: Install Python Dependencies
```bash
pip install -r requirements.txt
```

### Step 4: Install Frontend Dependencies
```bash
cd frontend
npm install
cd ..
```

### Optional: Configure the API URL

The frontend defaults to `http://127.0.0.1:8000/api`. If your backend uses another address or port, create `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://127.0.0.1:8001/api
```

Keep the `/api` suffix. Restart the frontend development server after changes; for production, set this value before `npm run build`.

See the [deployment guide](DEPLOYMENT_GUIDE.md), [API documentation](docs/API_DOCUMENTATION.md), and [architecture notes](docs/ARCHITECTURE.md) for more details.

---

## 7. Commands to Run the Application

### Option A: Run Both Servers Simultaneously (Recommended)

Open **two separate terminal windows**:

#### Terminal 1 — Start the FastAPI Backend:
```powershell
# Windows PowerShell
.\.venv\Scripts\python.exe backend/run_backend.py

# Linux / macOS
python backend/run_backend.py
```
- **Backend URL**: `http://127.0.0.1:8000`
- **API Base URL**: `http://127.0.0.1:8000/api`
- **Interactive Swagger Docs**: `http://127.0.0.1:8000/docs`
- **ReDoc Specification**: `http://127.0.0.1:8000/redoc`

#### Terminal 2 — Start the Next.js Frontend:
```bash
cd frontend
npm run dev
```
- **Web Interface**: `http://localhost:3000`
- Open [http://localhost:3000](http://localhost:3000) in your browser.

---

### Option B: Run with Docker Compose
If you prefer running the full stack containerized:
```bash
docker compose up -d --build
```
- Backend runs on `http://localhost:8000`
- Frontend runs on `http://localhost:3000`

---

## 8. Running Automated Tests

Run the full automated test suite covering API endpoints, data ingestion, deduplication, transformations, and multi-filter search:

```powershell
# Windows PowerShell
.\.venv\Scripts\python.exe -m pytest tests/ -v

# Linux / macOS
pytest tests/ -v
```

The suite currently defines 32 tests, including platform filtering. Use the pytest output to confirm results in your environment.

**Dataset note:** Some API tests modify and reset the active CSV. Back up `data/netflix_titles.csv` before running the suite if you need to retain catalog changes.

---

## 9. Running CLI Analysis & Visualization Pipeline

To regenerate all static visual charts and view statistical summary in the terminal without starting the web server:

```powershell
# Windows PowerShell
.\.venv\Scripts\python.exe run_analysis.py

# Linux / macOS
python run_analysis.py
```

Generated high-resolution charts are saved to `outputs/`:
- `outputs/movies_vs_tv.png`
- `outputs/content_rating_pie.png`
- `outputs/movie_dur_hist.png`
- `outputs/top10_countries.png`
- `outputs/release_year_vs_show.png`
- `outputs/movies_tv_shows_comp.png`
- `outputs/genre_distribution.png`

---

## 10. Running the Jupyter Notebook

Launch Jupyter Notebook:
```powershell
.\.venv\Scripts\jupyter.exe notebook notebooks/netflix_data_analysis.ipynb
```
Or execute the notebook headlessly in-place via CLI:
```powershell
.\.venv\Scripts\jupyter.exe nbconvert --to notebook --execute --inplace notebooks/netflix_data_analysis.ipynb
```

---

## 11. Troubleshooting

| Issue | Cause | Solution |
|---|---|---|
| `FileNotFoundError: netflix_titles.csv` | Executed from non-standard directory | `DataLoader` has automated relative path resolution. Verify `data/netflix_titles.csv` exists. |
| Port 8000 or 3000 already in use | Conflicting local process | Start with custom port: `python -m uvicorn backend.app.main:app --port 8001` from the repository root or `npm run dev -- -p 3001` from `frontend/`. Update `NEXT_PUBLIC_API_URL` if the backend port changes. |
| Uploaded titles not showing | Active filters or stale page data | Check the upload summary, clear explorer filters, and refresh the page. Reset Dataset removes uploaded records. |
| Duplicate records skipped | Record matches existing catalog title/year/country | Expected behavior: deduplication prevents inflated metrics. Check upload summary modal for skipped counts. |

---

## 12. License & Attribution

Developed and maintained as an independent multi-streaming analytics platform by **OTT Analytics Platform**.  
**Built with ❤️ for modern data-driven streaming intelligence.**
