from pathlib import Path
import re
import unicodedata
from collections import defaultdict
from typing import Optional, Dict, Any, List, Set, Tuple
import pandas as pd
import logging
from backend.app.config import settings

logger = logging.getLogger(__name__)

def normalize_text(val: Any) -> str:
    """Normalize text by collapsing whitespace, unicode decomposition, and lowercasing."""
    if val is None or pd.isna(val):
        return ""
    s = str(val).strip().lower()
    s = unicodedata.normalize('NFKD', s)
    return re.sub(r'\s+', ' ', s)

def normalize_type(val: Any) -> Optional[str]:
    """Map raw type to canonical 'Movie' or 'TV Show'."""
    s = normalize_text(val)
    if not s:
        return None
    if "mov" in s or "film" in s:
        return "Movie"
    if "tv" in s or "show" in s or "series" in s or "episode" in s:
        return "TV Show"
    return None

def normalize_platform(val: Any) -> Optional[str]:
    """Map raw platform string or alias to canonical 'Netflix', 'Amazon Prime Video', or 'JioHotstar'."""
    if val is None or pd.isna(val):
        return None
    s = str(val).strip().lower()
    if not s or s in ('nan', 'none', 'null', 'unknown', 'auto', 'all'):
        return None
    if 'prime' in s or 'amazon' in s:
        return 'Amazon Prime Video'
    if 'hotstar' in s or 'jio' in s:
        return 'JioHotstar'
    if 'netflix' in s:
        return 'Netflix'
    return ' '.join(w.capitalize() for w in s.split())

def parse_year(val: Any) -> Optional[int]:
    """Parse release year and validate against reasonable range."""
    if val is None or pd.isna(val):
        return None
    try:
        y = int(float(str(val).strip()))
        if 1850 <= y <= 2100:
            return y
    except (ValueError, TypeError):
        pass
    return None

def parse_countries(val: Any) -> Set[str]:
    """Parse comma-separated countries into normalized set of tokens."""
    s = normalize_text(val)
    if not s or s in ('unknown', 'unknown country', 'n/a', 'none'):
        return set()
    return {c.strip() for c in s.split(',') if c.strip() and c.strip() != 'unknown'}

class DuplicateIndex:
    """High-performance in-memory index for reliable O(1) duplicate detection."""
    def __init__(self, df: pd.DataFrame):
        self.id_index: Set[str] = set()
        self.title_index: Dict[Tuple[str, str, int], List[Set[str]]] = defaultdict(list)
        if df is not None and not df.empty:
            for _, row in df.iterrows():
                self.add(
                    show_id=row.get('show_id'),
                    title=row.get('title'),
                    content_type=row.get('type'),
                    release_year=row.get('release_year'),
                    country=row.get('country')
                )

    def add(self, show_id: Any, title: Any, content_type: Any, release_year: Any, country: Any):
        sid = normalize_text(show_id)
        if sid:
            self.id_index.add(sid)
        t = normalize_text(title)
        ct = normalize_type(content_type) or normalize_text(content_type)
        yr = parse_year(release_year)
        c_set = parse_countries(country)
        if t and yr:
            self.title_index[(t, ct, yr)].append(c_set)

    def is_duplicate(self, show_id: Any, title: Any, content_type: Any, release_year: Any, country: Any) -> bool:
        sid = normalize_text(show_id)
        if sid and sid in self.id_index:
            return True
        t = normalize_text(title)
        ct = normalize_type(content_type) or normalize_text(content_type)
        yr = parse_year(release_year)
        if not t or yr is None:
            return False

        key = (t, ct, yr)
        if key in self.title_index:
            inc_countries = parse_countries(country)
            # If either incoming or any existing record has no specified country, consider it a match
            if not inc_countries:
                return True
            for existing_countries in self.title_index[key]:
                if not existing_countries:
                    return True
                # If there is any overlap between country sets
                if inc_countries & existing_countries:
                    return True
        return False

class DataLoader:
    _instance = None
    _raw_df: pd.DataFrame = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = DataLoader()
        return cls._instance

    def __init__(self):
        self._raw_df = None
        self._csv_path = None

    def load_data(self, file_path: Path = None, force_reload: bool = False) -> pd.DataFrame:
        if self._raw_df is not None and not force_reload:
            return self._raw_df

        target_path = file_path or settings.DATA_PATH
        
        candidates = [
            target_path,
            Path("data/netflix_titles.csv"),
            Path("netflix_titles.csv"),
            Path("../data/netflix_titles.csv"),
            Path("../../data/netflix_titles.csv"),
            Path(__file__).resolve().parent.parent.parent.parent / "data" / "netflix_titles.csv"
        ]

        found_path = None
        for candidate in candidates:
            if candidate and candidate.exists():
                found_path = candidate
                break

        if not found_path:
            raise FileNotFoundError(
                f"Could not locate dataset CSV in any standard path. Searched: {[str(c) for c in candidates]}"
            )

        logger.info(f"Loading OTT catalog dataset from {found_path}")
        df = pd.read_csv(found_path)
        if 'platform' not in df.columns:
            df['platform'] = 'Netflix'
        else:
            df['platform'] = df['platform'].fillna('Netflix').astype(str).str.strip().replace('', 'Netflix')
        self._raw_df = df
        self._csv_path = found_path
        return self._raw_df

    def get_duplicate_index(self) -> DuplicateIndex:
        if self._raw_df is None:
            self.load_data()
        return DuplicateIndex(self._raw_df)

    def add_title(self, record_data: dict) -> dict:
        """Add a single title with duplicate verification."""
        if self._raw_df is None:
            self.load_data()

        dup_idx = self.get_duplicate_index()
        if dup_idx.is_duplicate(
            show_id=record_data.get('show_id'),
            title=record_data.get('title'),
            content_type=record_data.get('type'),
            release_year=record_data.get('release_year'),
            country=record_data.get('country')
        ):
            raise ValueError(f"Title '{record_data.get('title')}' ({record_data.get('release_year')}) already exists in the catalog.")

        # Generate new show_id: s{max_number + 1}
        existing_ids = self._raw_df['show_id'].dropna().tolist()
        max_num = 0
        for sid in existing_ids:
            if str(sid).startswith('s'):
                try:
                    num = int(str(sid)[1:])
                    if num > max_num:
                        max_num = num
                except ValueError:
                    pass

        new_show_id = f"s{max_num + 1}"
        record_data['show_id'] = new_show_id

        from datetime import datetime
        if not record_data.get('date_added'):
            record_data['date_added'] = datetime.now().strftime("%B %d, %Y")

        if not record_data.get('platform'):
            raw_title = record_data.get('title', '')
            tag_check = str(raw_title).upper()
            if "JIO-" in tag_check or "HOTSTAR" in tag_check:
                record_data['platform'] = "JioHotstar"
            elif "AMA-" in tag_check or "PRIME" in tag_check:
                record_data['platform'] = "Amazon Prime Video"
            else:
                record_data['platform'] = 'Netflix'
        else:
            record_data['platform'] = normalize_platform(record_data.get('platform')) or 'Netflix'

        cols = [
            'show_id', 'type', 'title', 'director', 'cast',
            'country', 'date_added', 'release_year', 'rating',
            'duration', 'listed_in', 'description', 'platform'
        ]
        new_row_df = pd.DataFrame([record_data])
        for c in cols:
            if c not in new_row_df.columns:
                new_row_df[c] = ""
        new_row_df = new_row_df[cols]

        self._raw_df = pd.concat([self._raw_df, new_row_df], ignore_index=True)

        target_path = getattr(self, '_csv_path', None) or settings.DATA_PATH
        if target_path and Path(target_path).exists():
            self._raw_df.to_csv(target_path, index=False)
            logger.info(f"Persisted new title {new_show_id} to {target_path}")

        from backend.app.services.data_cleaner import data_cleaner
        data_cleaner.clean_data(force_refresh=True)
        try:
            from backend.app.services.data_quality_service import data_quality_service
            data_quality_service.invalidate_cache()
        except Exception:
            pass

        return record_data

    def get_schema_info(self) -> dict:
        """Returns standard metadata and headers for data modeling."""
        cols = [
            {"key": "type", "label": "Type", "required": True, "description": "'Movie' or 'TV Show'"},
            {"key": "title", "label": "Title", "required": True, "description": "Title of the film or episodic series"},
            {"key": "director", "label": "Director", "required": False, "description": "Director name(s)"},
            {"key": "cast", "label": "Cast", "required": False, "description": "Key performers, comma-separated"},
            {"key": "country", "label": "Country", "required": False, "description": "Production country (e.g. United States, India)"},
            {"key": "date_added", "label": "Date Added", "required": False, "description": "Ingestion date (e.g. September 25, 2021)"},
            {"key": "release_year", "label": "Release Year", "required": True, "description": "4-digit premiere year (e.g. 2022)"},
            {"key": "rating", "label": "Rating", "required": False, "description": "Content classification (e.g. TV-MA, PG-13, R)"},
            {"key": "duration", "label": "Duration", "required": False, "description": "Runtime ('105 min' for movies, '2 Seasons' for TV)"},
            {"key": "listed_in", "label": "Genres", "required": False, "description": "Comma-separated genres (e.g. 'Action, Sci-Fi')"},
            {"key": "description", "label": "Synopsis", "required": False, "description": "Plot summary or narrative overview"},
            {"key": "platform", "label": "Platform", "required": False, "description": "OTT Platform (e.g. Netflix, Amazon Prime Video, JioHotstar)"}
        ]
        return {
            "columns": cols,
            "column_keys": [c["key"] for c in cols],
            "required_keys": [c["key"] for c in cols if c["required"]],
            "sample_rows": self._get_sample_rows()
        }

    def _get_sample_rows(self) -> list:
        return [
            {
                "type": "Movie",
                "title": "Quantum Horizon",
                "director": "Christopher Nolan",
                "cast": "John David, Elizabeth Debicki, Kenneth Branagh",
                "country": "United States",
                "date_added": "September 25, 2023",
                "release_year": 2023,
                "rating": "PG-13",
                "duration": "148 min",
                "listed_in": "Action & Adventure, Sci-Fi",
                "description": "An operative journeys through a twilight world of international espionage on a mission beyond real time.",
                "platform": "Netflix"
            },
            {
                "type": "TV Show",
                "title": "Streaming Chronicles",
                "director": "Global OTT Studios",
                "cast": "Lead Cast, Ensemble Cast",
                "country": "India",
                "date_added": "October 01, 2024",
                "release_year": 2024,
                "rating": "TV-MA",
                "duration": "2 Seasons",
                "listed_in": "TV Dramas, Sci-Fi & Fantasy",
                "description": "An inside look at engineering modern streaming telemetry and data architectures.",
                "platform": "Amazon Prime Video"
            }
        ]

    def generate_template(self, file_format: str = "csv") -> Tuple[bytes, str, str]:
        """Generate official 11-column pre-formatted template."""
        import io
        cols = [
            'type', 'title', 'director', 'cast', 'country',
            'date_added', 'release_year', 'rating', 'duration',
            'listed_in', 'description'
        ]
        sample_df = pd.DataFrame(self._get_sample_rows())[cols]

        if file_format.lower() in ("xlsx", "excel"):
            output = io.BytesIO()
            with pd.ExcelWriter(output, engine="openpyxl") as writer:
                sample_df.to_excel(writer, index=False, sheet_name="OTT Titles Template")
            output.seek(0)
            return (
                output.getvalue(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "ott_analytics_ingestion_template.xlsx"
            )
        else:
            csv_str = sample_df.to_csv(index=False)
            return (
                csv_str.encode("utf-8"),
                "text/csv; charset=utf-8",
                "ott_analytics_ingestion_template.csv"
            )

    def ingest_batch(self, file_bytes: bytes, filename: str, default_platform: Optional[str] = None) -> dict:
        """
        Parse, validate 11-column format, detect and skip duplicate records,
        handle invalid records safely, and append genuinely new records.
        """
        import io
        from datetime import datetime

        if self._raw_df is None:
            self.load_data()

        fn = filename.lower()
        file_plat_hint = normalize_platform(default_platform)
        if not file_plat_hint:
            if "amazon" in fn or "prime" in fn:
                file_plat_hint = "Amazon Prime Video"
            elif "hotstar" in fn or "jio" in fn:
                file_plat_hint = "JioHotstar"
            elif "netflix" in fn:
                file_plat_hint = "Netflix"
        try:
            if fn.endswith((".xlsx", ".xls")):
                df_upload = pd.read_excel(io.BytesIO(file_bytes), engine="openpyxl")
            else:
                try:
                    df_upload = pd.read_csv(io.BytesIO(file_bytes), encoding="utf-8")
                except UnicodeDecodeError:
                    try:
                        df_upload = pd.read_csv(io.BytesIO(file_bytes), encoding="latin-1")
                    except Exception:
                        df_upload = pd.read_csv(io.BytesIO(file_bytes), encoding="cp1252")
        except Exception as e:
            raise ValueError(f"Failed to read file: {str(e)}")

        if df_upload.empty:
            raise ValueError("The uploaded file contains no data rows.")

        total_rows = len(df_upload)

        # Header normalization map: normalized -> actual column name in upload
        upload_col_map: Dict[str, str] = {}
        for c in df_upload.columns:
            cleaned_header = normalize_text(c).replace(' ', '_')
            upload_col_map[cleaned_header] = c

        # Aliases for required and standard columns
        aliases = {
            'type': ['type', 'content_type', 'contenttype'],
            'title': ['title', 'name', 'title_name'],
            'release_year': ['release_year', 'releaseyear', 'year'],
            'director': ['director', 'directors'],
            'cast': ['cast', 'actors', 'stars'],
            'country': ['country', 'countries'],
            'date_added': ['date_added', 'dateadded', 'added_date'],
            'rating': ['rating', 'content_rating'],
            'duration': ['duration', 'runtime'],
            'listed_in': ['listed_in', 'listedin', 'genre', 'genres', 'category'],
            'description': ['description', 'synopsis', 'summary', 'plot'],
            'platform': ['platform', 'ott_platform', 'streaming_service'],
            'show_id': ['show_id', 'showid', 'id']
        }

        resolved_cols: Dict[str, str] = {}
        matched_headers: List[str] = []
        for std_col, alt_list in aliases.items():
            for alt in alt_list:
                if alt in upload_col_map:
                    resolved_cols[std_col] = upload_col_map[alt]
                    matched_headers.append(std_col)
                    break

        # Check required columns in header
        missing_required = []
        for req in ['type', 'title', 'release_year']:
            if req not in resolved_cols:
                missing_required.append(req)

        if missing_required:
            raise ValueError(
                f"Missing required column headers: {missing_required}. "
                f"The uploaded file must contain columns for 'type', 'title', and 'release_year'. "
                f"Found headers: {list(df_upload.columns)}"
            )

        # Build duplicate index
        dup_idx = self.get_duplicate_index()

        # Find existing max show_id
        existing_ids = self._raw_df['show_id'].dropna().tolist()
        max_num = 0
        for sid in existing_ids:
            if str(sid).startswith('s'):
                try:
                    num = int(str(sid)[1:])
                    if num > max_num:
                        max_num = num
                except ValueError:
                    pass

        curr_year = datetime.now().year
        today_str = datetime.now().strftime("%B %d, %Y")

        records_to_import: List[dict] = []
        duplicate_count = 0
        invalid_count = 0

        for idx, row in df_upload.iterrows():
            # 1. Title validation
            raw_title = row.get(resolved_cols['title'])
            if pd.isna(raw_title) or not str(raw_title).strip():
                invalid_count += 1
                continue
            title_clean = str(raw_title).strip()

            # 2. Type validation
            raw_type = row.get(resolved_cols['type'])
            norm_c_type = normalize_type(raw_type)
            if not norm_c_type:
                invalid_count += 1
                continue

            # 3. Release Year validation
            raw_year = row.get(resolved_cols['release_year'])
            parsed_y = parse_year(raw_year)
            if parsed_y is None:
                invalid_count += 1
                continue

            # Optional metadata
            dir_col = resolved_cols.get('director')
            raw_director = str(row[dir_col]).strip() if dir_col and pd.notna(row[dir_col]) else ""
            if raw_director.lower() in ('nan', 'none', 'null'):
                raw_director = ""

            cast_col = resolved_cols.get('cast')
            raw_cast = str(row[cast_col]).strip() if cast_col and pd.notna(row[cast_col]) else ""
            if raw_cast.lower() in ('nan', 'none', 'null'):
                raw_cast = ""

            country_col = resolved_cols.get('country')
            raw_country = str(row[country_col]).strip() if country_col and pd.notna(row[country_col]) else ""
            if raw_country.lower() in ('nan', 'none', 'null', 'unknown'):
                raw_country = ""

            date_col = resolved_cols.get('date_added')
            raw_date = str(row[date_col]).strip() if date_col and pd.notna(row[date_col]) else today_str
            if raw_date.lower() in ('nan', 'none', 'null'):
                raw_date = today_str

            rating_col = resolved_cols.get('rating')
            raw_rating = str(row[rating_col]).strip() if rating_col and pd.notna(row[rating_col]) else "TV-MA"
            if raw_rating.lower() in ('nan', 'none', 'null'):
                raw_rating = "TV-MA"

            dur_col = resolved_cols.get('duration')
            default_dur = "90 min" if norm_c_type == "Movie" else "1 Season"
            raw_duration = str(row[dur_col]).strip() if dur_col and pd.notna(row[dur_col]) else default_dur
            if raw_duration.lower() in ('nan', 'none', 'null'):
                raw_duration = default_dur

            list_col = resolved_cols.get('listed_in')
            raw_listed = str(row[list_col]).strip() if list_col and pd.notna(row[list_col]) else "General"
            if raw_listed.lower() in ('nan', 'none', 'null'):
                raw_listed = "General"

            desc_col = resolved_cols.get('description')
            raw_desc = str(row[desc_col]).strip() if desc_col and pd.notna(row[desc_col]) else ""
            if raw_desc.lower() in ('nan', 'none', 'null'):
                raw_desc = ""

            plat_col = resolved_cols.get('platform')
            row_plat_raw = str(row[plat_col]).strip() if plat_col and pd.notna(row[plat_col]) else ""
            norm_plat = normalize_platform(row_plat_raw)
            if norm_plat:
                raw_platform = norm_plat
            elif file_plat_hint:
                raw_platform = file_plat_hint
            else:
                tag_check = (title_clean + " " + str(row.get(resolved_cols.get('show_id', ''), ''))).upper()
                if "JIO-" in tag_check or "HOTSTAR" in tag_check:
                    raw_platform = "JioHotstar"
                elif "AMA-" in tag_check or "PRIME" in tag_check:
                    raw_platform = "Amazon Prime Video"
                elif "NF-" in tag_check or "NETFLIX" in tag_check:
                    raw_platform = "Netflix"
                else:
                    raw_platform = "Netflix"

            sid_col = resolved_cols.get('show_id')
            raw_sid = str(row[sid_col]).strip() if sid_col and pd.notna(row[sid_col]) else ""

            # 4. Duplicate Check
            if dup_idx.is_duplicate(
                show_id=raw_sid,
                title=title_clean,
                content_type=norm_c_type,
                release_year=parsed_y,
                country=raw_country
            ):
                duplicate_count += 1
                continue

            # Record is valid and unique!
            max_num += 1
            assigned_id = raw_sid if raw_sid else f"s{max_num}"

            record = {
                'show_id': assigned_id,
                'type': norm_c_type,
                'title': title_clean,
                'director': raw_director,
                'cast': raw_cast,
                'country': raw_country,
                'date_added': raw_date,
                'release_year': parsed_y,
                'rating': raw_rating,
                'duration': raw_duration,
                'listed_in': raw_listed,
                'description': raw_desc,
                'platform': raw_platform
            }
            records_to_import.append(record)

            # Register in duplicate index so subsequent within-batch duplicates are caught
            dup_idx.add(
                show_id=assigned_id,
                title=title_clean,
                content_type=norm_c_type,
                release_year=parsed_y,
                country=raw_country
            )

        # If any genuinely new records were found, commit them
        if records_to_import:
            cols = [
                'show_id', 'type', 'title', 'director', 'cast',
                'country', 'date_added', 'release_year', 'rating',
                'duration', 'listed_in', 'description', 'platform'
            ]
            new_batch_df = pd.DataFrame(records_to_import)[cols]

            # Append to in-memory DataFrame
            self._raw_df = pd.concat([self._raw_df, new_batch_df], ignore_index=True)

            # Persist clean updated DataFrame to disk
            target_path = getattr(self, '_csv_path', None) or settings.DATA_PATH
            if target_path and Path(target_path).exists():
                self._raw_df.to_csv(target_path, index=False)
                logger.info(f"Ingested {len(records_to_import)} new records into {target_path}")

            # Refresh caches
            from backend.app.services.data_cleaner import data_cleaner
            data_cleaner.clean_data(force_refresh=True)
            try:
                from backend.app.services.data_quality_service import data_quality_service
                data_quality_service.invalidate_cache()
            except Exception:
                pass

        final_total = len(self._raw_df)
        records_imported = len(records_to_import)

        # Construct meaningful message
        if records_imported > 0 and duplicate_count == 0 and invalid_count == 0:
            msg = f"Successfully imported {records_imported} new records. Catalog total: {final_total:,} titles."
        elif records_imported > 0:
            msg = (
                f"Successfully imported {records_imported} new records "
                f"({duplicate_count} duplicate records skipped, {invalid_count} invalid records skipped). "
                f"Catalog total: {final_total:,} titles."
            )
        else:
            msg = (
                f"Upload complete: 0 new records imported "
                f"({duplicate_count} duplicate records skipped, {invalid_count} invalid records skipped). "
                f"Catalog remains at {final_total:,} titles."
            )

        return {
            "status": "success",
            "message": msg,
            "total_rows": total_rows,
            "records_ingested": records_imported,
            "records_imported": records_imported,
            "duplicate_records_skipped": duplicate_count,
            "invalid_records_skipped": invalid_count,
            "final_total_records": final_total,
            "total_records": final_total,
            "matched_headers": matched_headers,
            "sample_titles": [r["title"] for r in records_to_import[:5]]
        }

    def delete_title(self, show_id: str) -> dict:
        """Delete a record by show_id from in-memory dataframe and CSV."""
        if self._raw_df is None:
            self.load_data()

        show_id_str = str(show_id).strip()
        matching_rows = self._raw_df[self._raw_df['show_id'].astype(str) == show_id_str]
        if matching_rows.empty:
            raise KeyError(f"Title with ID '{show_id}' was not found in dataset.")

        deleted_title = matching_rows.iloc[0]['title']

        self._raw_df = self._raw_df[self._raw_df['show_id'].astype(str) != show_id_str].reset_index(drop=True)

        target_path = getattr(self, '_csv_path', None) or settings.DATA_PATH
        if target_path and Path(target_path).exists():
            self._raw_df.to_csv(target_path, index=False)
            logger.info(f"Deleted title '{deleted_title}' ({show_id_str}) and updated {target_path}")

        from backend.app.services.data_cleaner import data_cleaner
        data_cleaner.clean_data(force_refresh=True)

        return {
            "status": "success",
            "message": f"Successfully deleted '{deleted_title}' ({show_id_str}) from the catalog.",
            "show_id": show_id_str,
            "deleted_title": deleted_title,
            "total_records": len(self._raw_df)
        }

    def reset_dataset(self) -> dict:
        """Reset dataset to clean 8,807 baseline records."""
        baseline_candidates = [
            Path("data/netflix_titles_baseline.csv"),
            Path("../data/netflix_titles_baseline.csv"),
            Path("../../data/netflix_titles_baseline.csv"),
            Path(__file__).resolve().parent.parent.parent.parent / "data" / "netflix_titles_baseline.csv"
        ]
        baseline_path = None
        for cand in baseline_candidates:
            if cand and cand.exists():
                baseline_path = cand
                break

        if not baseline_path:
            raise FileNotFoundError("Baseline dataset 'netflix_titles_baseline.csv' not found.")

        baseline_df = pd.read_csv(baseline_path)
        if 'platform' not in baseline_df.columns:
            baseline_df['platform'] = 'Netflix'
        self._raw_df = baseline_df.copy()

        target_path = getattr(self, '_csv_path', None) or settings.DATA_PATH
        if target_path and Path(target_path).exists():
            self._raw_df.to_csv(target_path, index=False)
            logger.info(f"Reset dataset to {len(self._raw_df)} baseline records in {target_path}")

        from backend.app.services.data_cleaner import data_cleaner
        data_cleaner.clean_data(force_refresh=True)

        return {
            "status": "success",
            "message": f"Dataset successfully reset to official {len(self._raw_df):,} baseline records.",
            "total_records": len(self._raw_df)
        }

data_loader = DataLoader.get_instance()
