import io
import pytest
import pandas as pd
from backend.app.main import health_check
from backend.app.api.summary import get_summary
from backend.app.api.movies import get_movies_stats
from backend.app.api.tvshows import get_tv_shows_stats
from backend.app.api.countries import get_countries
from backend.app.api.genres import get_genres
from backend.app.api.ratings import get_ratings
from backend.app.api.trends import get_trends
from backend.app.api.search import search_titles
from backend.app.api.export import export_csv
from backend.app.api.titles import create_title, delete_title
from backend.app.api.ingestion import get_schema, download_template, reset_dataset
from backend.app.services.data_loader import data_loader
from backend.app.models.schemas import CreateTitleRequest


def test_health_endpoint():
    data = health_check()
    assert data["status"] == "healthy"
    assert data["app"] == "OTT Analytics Platform"
    assert data["company"] == "OTT Analytics Platform"

def test_summary_endpoint():
    data = get_summary()
    assert data.total_titles >= 8807
    assert data.total_movies >= 6131
    assert data.total_tv_shows >= 2676

def test_movies_endpoint():
    data = get_movies_stats()
    assert data.total_movies >= 6131
    assert len(data.duration_distribution) > 0
    assert len(data.top_genres) > 0

def test_tvshows_endpoint():
    data = get_tv_shows_stats()
    assert data.total_tv_shows >= 2676
    assert len(data.season_distribution) > 0

def test_countries_endpoint():
    data = get_countries(limit=5)
    assert len(data) == 5
    assert data[0].country == "United States"

def test_genres_endpoint():
    data = get_genres(limit=5)
    assert len(data) == 5

def test_ratings_endpoint():
    data = get_ratings()
    assert len(data) > 0

def test_trends_endpoint():
    data = get_trends()
    assert len(data) > 0

def test_search_endpoint():
    data = search_titles(query="india", page=1, page_size=5)
    assert data.total > 0
    assert len(data.items) <= 5
    assert data.page == 1

def test_search_multi_filters():
    """Verify Data Explorer simultaneous multi-faceted filters without resetting."""
    data = search_titles(
        query="love",
        platform="Netflix",
        type="Movie",
        country="India",
        genre="International Movies",
        rating="TV-14",
        release_year_min=2015,
        release_year_max=2021,
        duration="> 120 min",
        page=1,
        page_size=10
    )
    assert data.total > 0
    assert len(data.items) <= 10
    for item in data.items:
        assert item.type == "Movie"
        assert item.platform == "Netflix"
        assert "India" in (item.country or "")
        assert item.rating == "TV-14"
        assert item.release_year >= 2015

def test_export_endpoint():
    response = export_csv(type="Movie")
    assert response.media_type == "text/csv"
    assert "ott_analytics_export.csv" in response.headers.get("content-disposition", "")
    assert b"title" in response.body

def test_create_and_delete_title_endpoint():
    payload = CreateTitleRequest(
        type="Movie",
        title="OTT Streaming Chronicles: Global Horizon",
        director="OTT Analytics Studios",
        cast="Lead Actor, Ensemble Cast",
        country="India",
        release_year=2026,
        rating="TV-14",
        duration="115 min",
        listed_in="Documentaries, International Movies",
        description="A multi-streaming documentary on engineering real-time analytics platforms.",
        platform="Amazon Prime Video"
    )
    created = create_title(payload)
    assert created.title == "OTT Streaming Chronicles: Global Horizon"
    assert created.type == "Movie"
    assert created.platform == "Amazon Prime Video"
    assert created.show_id.startswith("s")

    # Delete the created record
    del_res = delete_title(created.show_id)
    assert del_res["status"] == "success"
    assert del_res["show_id"] == created.show_id

def test_ingestion_schema_endpoint():
    data = get_schema()
    assert "columns" in data
    assert "column_keys" in data
    assert "title" in data["column_keys"]
    assert "type" in data["column_keys"]
    assert "release_year" in data["column_keys"]

def test_download_template_csv():
    response = download_template(format="csv")
    assert "ott_analytics_ingestion_template.csv" in response.headers.get("content-disposition", "")
    assert b"type,title" in response.body

def test_download_template_excel():
    response = download_template(format="excel")
    assert "ott_analytics_ingestion_template.xlsx" in response.headers.get("content-disposition", "")
    assert len(response.body) > 1000

def test_upload_scenario_a_duplicate_same_file():
    """Scenario A: Uploading the exact same file twice does not increase record count."""
    initial_count = len(data_loader.load_data())
    csv_bytes = b"type,title,release_year,country,rating,duration,listed_in,description,platform\nMovie,Duplicate Scenario Film A,2024,India,PG-13,110 min,Sci-Fi,Story 1,Netflix\nTV Show,Duplicate Scenario Series B,2025,United States,TV-MA,1 Season,Drama,Story 2,Amazon Prime Video\n"
    
    # 1. First upload -> 2 imported
    r1 = data_loader.ingest_batch(csv_bytes, "batch_a.csv")
    assert r1["records_imported"] == 2
    assert r1["duplicate_records_skipped"] == 0
    assert r1["final_total_records"] == initial_count + 2

    # 2. Second upload -> 0 imported, 2 duplicate skipped, total count unchanged
    r2 = data_loader.ingest_batch(csv_bytes, "batch_a.csv")
    assert r2["records_imported"] == 0
    assert r2["duplicate_records_skipped"] == 2
    assert r2["final_total_records"] == initial_count + 2

def test_upload_scenario_b_partial_overlap():
    """Scenario B: Uploading file with existing and new records imports only new records."""
    initial_count = len(data_loader.load_data())
    batch_1 = b"type,title,release_year,country\nMovie,Partial Overlap Base Film,2024,India\n"
    r1 = data_loader.ingest_batch(batch_1, "b1.csv")
    assert r1["records_imported"] == 1
    assert r1["final_total_records"] == initial_count + 1

    batch_2 = b"type,title,release_year,country\nMovie,Partial Overlap Base Film,2024,India\nMovie,Genuinely New Film Beta,2026,Canada\n"
    r2 = data_loader.ingest_batch(batch_2, "b2.csv")
    assert r2["records_imported"] == 1
    assert r2["duplicate_records_skipped"] == 1
    assert r2["final_total_records"] == initial_count + 2

def test_upload_scenario_c_new_and_invalid_records():
    """Scenario C: Completely new dataset imports all valid records and safely skips invalid ones."""
    initial_count = len(data_loader.load_data())
    csv_mixed = b"type,title,release_year,country\nMovie,Valid Clean Movie One,2024,United Kingdom\n,Missing Type Film,2024,India\nMovie,,2025,France\nMovie,Bad Year Film,not_a_year,Germany\nTV Show,Valid Clean Series Two,2025,Japan\n"
    r = data_loader.ingest_batch(csv_mixed, "mixed.csv")
    assert r["records_imported"] == 2
    assert r["invalid_records_skipped"] == 3
    assert r["duplicate_records_skipped"] == 0
    assert r["final_total_records"] == initial_count + 2

def test_upload_excel_format():
    """Verify Excel (.xlsx) file upload and duplicate detection consistency."""
    initial_count = len(data_loader.load_data())
    excel_df = pd.DataFrame([
        {
            "type": "Movie",
            "title": "Excel Multi-Platform Production",
            "release_year": 2025,
            "country": "India",
            "platform": "JioHotstar"
        }
    ])
    bio = io.BytesIO()
    with pd.ExcelWriter(bio, engine="openpyxl") as writer:
        excel_df.to_excel(writer, index=False)
    excel_bytes = bio.getvalue()

    # First upload
    r1 = data_loader.ingest_batch(excel_bytes, "test.xlsx")
    assert r1["records_imported"] == 1
    assert r1["final_total_records"] == initial_count + 1

    # Second upload of same excel
    r2 = data_loader.ingest_batch(excel_bytes, "test.xlsx")
    assert r2["records_imported"] == 0
    assert r2["duplicate_records_skipped"] == 1
    assert r2["final_total_records"] == initial_count + 1

def test_search_by_platform_filters():
    """Verify searching specifically by JioHotstar, Amazon Prime Video, and Netflix."""
    res_jio = search_titles(platform="JioHotstar")
    assert res_jio.total >= 1100
    for item in res_jio.items:
        assert item.platform == "JioHotstar"

    res_ama = search_titles(platform="Amazon Prime Video")
    assert res_ama.total >= 1200
    for item in res_ama.items:
        assert item.platform == "Amazon Prime Video"

    res_nf = search_titles(platform="Netflix")
    assert res_nf.total >= 8807
    for item in res_nf.items:
        assert item.platform == "Netflix"

def test_reset_dataset_endpoint():
    res = reset_dataset()
    assert res["status"] == "success"
    assert res["total_records"] == 8807

    # Restore multi-platform catalog so JioHotstar & Amazon titles are preserved
    from pathlib import Path
    import shutil
    multi_p = Path("data/netflix_titles_multi_platform.csv")
    if multi_p.exists():
        shutil.copy(multi_p, "data/netflix_titles.csv")
        shutil.copy(multi_p, "backend/data/netflix_titles.csv")
        data_loader.load_data(force_reload=True)
        from backend.app.services.data_cleaner import data_cleaner
        data_cleaner.clean_data(force_refresh=True)
