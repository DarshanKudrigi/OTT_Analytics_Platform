from typing import List, Dict, Any, Optional
import pandas as pd
import numpy as np
import math
from backend.app.services.data_cleaner import data_cleaner
from backend.app.models.schemas import (
    SummaryKPIs,
    MovieStatsResponse,
    TVShowStatsResponse,
    CountryStatItem,
    GenreStatItem,
    RatingStatItem,
    TrendItem,
    TitleRecord,
    SearchResponse
)

class AnalyticsService:
    def __init__(self):
        pass

    def get_df(self) -> pd.DataFrame:
        return data_cleaner.clean_data()

    def get_summary(self) -> SummaryKPIs:
        df = self.get_df()
        total = len(df)
        movies_cnt = int((df['type'] == 'Movie').sum())
        tv_cnt = int((df['type'] == 'TV Show').sum())
        
        # Countries: split by comma to count distinct countries
        countries = set()
        for c in df['country'].dropna():
            for item in str(c).split(','):
                name = item.strip()
                if name and name != 'Unknown Country':
                    countries.add(name)

        # Directors
        directors = set()
        for d in df['director'].dropna():
            for item in str(d).split(','):
                name = item.strip()
                if name and name != 'Unknown Director':
                    directors.add(name)

        # Genres
        genres = set()
        for g in df['listed_in'].dropna():
            for item in str(g).split(','):
                name = item.strip()
                if name:
                    genres.add(name)

        ratings = int(df['rating'].nunique())
        min_yr = int(df['release_year'].min()) if total > 0 else 1925
        max_yr = int(df['release_year'].max()) if total > 0 else 2026

        latest_record = df.dropna(subset=['date_added_dt']).sort_values('date_added_dt', ascending=False).head(1)
        latest_str = latest_record['title'].iloc[0] if not latest_record.empty else "N/A"

        return SummaryKPIs(
            total_titles=total,
            total_movies=movies_cnt,
            total_tv_shows=tv_cnt,
            movies_percentage=round((movies_cnt / total) * 100, 2) if total else 0.0,
            tv_shows_percentage=round((tv_cnt / total) * 100, 2) if total else 0.0,
            total_countries=len(countries),
            total_directors=len(directors),
            total_genres=len(genres),
            total_ratings=ratings,
            min_release_year=min_yr,
            max_release_year=max_yr,
            latest_addition=latest_str
        )

    def get_movies_stats(self) -> MovieStatsResponse:
        df = self.get_df()
        movies = df[df['type'] == 'Movie'].copy()
        durations = movies['duration_num'].dropna().astype(int)

        avg_dur = float(durations.mean()) if not durations.empty else 0.0
        med_dur = float(durations.median()) if not durations.empty else 0.0
        min_dur = int(durations.min()) if not durations.empty else 0
        max_dur = int(durations.max()) if not durations.empty else 0

        # Duration histogram with 15 bins
        bins_data = []
        if not durations.empty:
            counts, bin_edges = np.histogram(durations, bins=15)
            for i in range(len(counts)):
                low = int(bin_edges[i])
                high = int(bin_edges[i+1])
                bins_data.append({
                    "bin_range": f"{low}-{high}m",
                    "min_val": low,
                    "max_val": high,
                    "count": int(counts[i])
                })

        # Top Genres
        movie_genres = (
            movies['listed_in']
            .str.split(', ')
            .explode()
            .str.strip()
            .value_counts()
            .head(10)
        )
        top_genres = [{"genre": g, "count": int(c)} for g, c in movie_genres.items()]

        # Top Directors
        directors = (
            movies[movies['director'] != 'Unknown Director']['director']
            .str.split(', ')
            .explode()
            .str.strip()
            .value_counts()
            .head(10)
        )
        top_directors = [{"director": d, "count": int(c)} for d, c in directors.items()]

        # Ratings
        ratings = movies['rating'].value_counts()
        rating_breakdown = [{"rating": r, "count": int(c)} for r, c in ratings.items()]

        return MovieStatsResponse(
            total_movies=len(movies),
            avg_duration_minutes=round(avg_dur, 1),
            median_duration_minutes=round(med_dur, 1),
            min_duration_minutes=min_dur,
            max_duration_minutes=max_dur,
            duration_distribution=bins_data,
            top_genres=top_genres,
            top_directors=top_directors,
            rating_breakdown=rating_breakdown
        )

    def get_tv_shows_stats(self) -> TVShowStatsResponse:
        df = self.get_df()
        tv = df[df['type'] == 'TV Show'].copy()

        # Seasons distribution
        seasons = tv['duration_num'].dropna().astype(int).value_counts().sort_index()
        season_dist = []
        for s, c in seasons.items():
            season_dist.append({
                "seasons": f"{s} Season{'s' if s > 1 else ''}",
                "count": int(c)
            })

        # Top Genres
        tv_genres = (
            tv['listed_in']
            .str.split(', ')
            .explode()
            .str.strip()
            .value_counts()
            .head(10)
        )
        top_genres = [{"genre": g, "count": int(c)} for g, c in tv_genres.items()]

        # Top Countries
        tv_countries = (
            tv[tv['country'] != 'Unknown Country']['country']
            .str.split(', ')
            .explode()
            .str.strip()
            .value_counts()
            .head(10)
        )
        top_countries = [{"country": k, "count": int(v)} for k, v in tv_countries.items()]

        # Ratings
        ratings = tv['rating'].value_counts()
        rating_breakdown = [{"rating": r, "count": int(c)} for r, c in ratings.items()]

        return TVShowStatsResponse(
            total_tv_shows=len(tv),
            season_distribution=season_dist[:10],
            top_genres=top_genres,
            top_countries=top_countries,
            rating_breakdown=rating_breakdown
        )

    def get_countries_stats(self, limit: int = 10) -> List[CountryStatItem]:
        df = self.get_df()
        valid = df[df['country'] != 'Unknown Country'].copy()

        exploded = valid.assign(
            single_country=valid['country'].str.split(', ')
        ).explode('single_country')
        exploded['single_country'] = exploded['single_country'].str.strip()

        counts = exploded['single_country'].value_counts().head(limit)
        total_valid = len(valid)

        results = []
        for country, total_c in counts.items():
            sub = exploded[exploded['single_country'] == country]
            movies = int((sub['type'] == 'Movie').sum())
            tv = int((sub['type'] == 'TV Show').sum())
            pct = round((total_c / total_valid) * 100, 2) if total_valid else 0.0

            results.append(CountryStatItem(
                country=country,
                total_shows=int(total_c),
                movies_count=movies,
                tv_shows_count=tv,
                percentage_of_total=pct
            ))
        return results

    def get_genres_stats(self, limit: int = 15) -> List[GenreStatItem]:
        df = self.get_df()
        exploded = df.assign(
            single_genre=df['listed_in'].str.split(', ')
        ).explode('single_genre')
        exploded['single_genre'] = exploded['single_genre'].str.strip()

        counts = exploded['single_genre'].value_counts().head(limit)

        results = []
        for g, count in counts.items():
            sub = exploded[exploded['single_genre'] == g]
            movies = int((sub['type'] == 'Movie').sum())
            tv = int((sub['type'] == 'TV Show').sum())
            results.append(GenreStatItem(
                genre=g,
                total_count=int(count),
                movies_count=movies,
                tv_shows_count=tv
            ))
        return results

    def get_ratings_stats(self) -> List[RatingStatItem]:
        df = self.get_df()
        counts = df['rating'].value_counts()
        total = len(df)

        results = []
        for r, c in counts.items():
            sub = df[df['rating'] == r]
            category = sub['audience_category'].iloc[0] if not sub.empty else 'General / Unrated'
            pct = round((c / total) * 100, 2) if total else 0.0
            results.append(RatingStatItem(
                rating=str(r),
                count=int(c),
                percentage=pct,
                target_audience=category
            ))
        return results

    def get_trends(self) -> List[TrendItem]:
        df = self.get_df()
        grouped = df.groupby(['release_year', 'type']).size().unstack(fill_value=0)
        
        if 'Movie' not in grouped.columns:
            grouped['Movie'] = 0
        if 'TV Show' not in grouped.columns:
            grouped['TV Show'] = 0

        grouped['total'] = grouped['Movie'] + grouped['TV Show']
        
        trends = []
        for year in sorted(grouped.index):
            if year > 1920:
                trends.append(TrendItem(
                    year=int(year),
                    total_shows=int(grouped.loc[year, 'total']),
                    movies=int(grouped.loc[year, 'Movie']),
                    tv_shows=int(grouped.loc[year, 'TV Show'])
                ))
        return trends

    def search_titles(
        self,
        query: Optional[str] = None,
        platform: Optional[str] = None,
        content_type: Optional[str] = None,
        country: Optional[str] = None,
        genre: Optional[str] = None,
        rating: Optional[str] = None,
        release_year: Optional[int] = None,
        release_year_min: Optional[int] = None,
        release_year_max: Optional[int] = None,
        duration: Optional[str] = None,
        sort_by: str = "release_year",
        sort_order: str = "desc",
        page: int = 1,
        page_size: int = 20
    ) -> SearchResponse:
        df = self.get_df()
        filtered = df.copy()

        def _str_val(v):
            if isinstance(v, str) and v.strip():
                return v.strip()
            return None

        def _int_val(v):
            if isinstance(v, int):
                return v
            try:
                if isinstance(v, str) and v.strip().isdigit():
                    return int(v.strip())
            except Exception:
                pass
            return None

        platform = _str_val(platform)
        content_type = _str_val(content_type)
        country = _str_val(country)
        genre = _str_val(genre)
        rating = _str_val(rating)
        release_year = _int_val(release_year)
        release_year_min = _int_val(release_year_min)
        release_year_max = _int_val(release_year_max)
        duration = _str_val(duration)
        query = _str_val(query)
        sort_by = _str_val(sort_by) or "release_year"
        sort_order = _str_val(sort_order) or "desc"
        page = _int_val(page) or 1
        page_size = _int_val(page_size) or 20

        # 1. Platform Filter
        if platform and platform.lower() != 'all':
            p_clean = platform.lower()
            filtered = filtered[filtered['platform'].astype(str).str.lower() == p_clean]

        # 2. Content Type Filter
        if content_type and content_type.lower() != 'all':
            c_clean = content_type.lower()
            filtered = filtered[filtered['type'].astype(str).str.lower() == c_clean]

        # 3. Country Filter
        if country and country.lower() != 'all':
            filtered = filtered[filtered['country'].astype(str).str.contains(country, case=False, na=False)]

        # 4. Genre Filter
        if genre and genre.lower() != 'all':
            filtered = filtered[filtered['listed_in'].astype(str).str.contains(genre, case=False, na=False)]

        # 5. Rating Filter
        if rating and rating.lower() != 'all':
            filtered = filtered[filtered['rating'].astype(str).str.lower() == rating.lower()]

        # 6. Specific Release Year Filter
        if release_year is not None:
            filtered = filtered[filtered['release_year'] == release_year]

        # 7. Release Year Range Filters
        if release_year_min is not None:
            filtered = filtered[filtered['release_year'] >= release_year_min]

        if release_year_max is not None:
            filtered = filtered[filtered['release_year'] <= release_year_max]

        # 8. Duration Filter
        if duration and duration.lower() != 'all':
            d_clean = duration.lower()
            if "< 60" in d_clean:
                filtered = filtered[(filtered['type'] == 'Movie') & (filtered['duration_num'] < 60)]
            elif "60-90" in d_clean:
                filtered = filtered[(filtered['type'] == 'Movie') & (filtered['duration_num'] >= 60) & (filtered['duration_num'] <= 90)]
            elif "90-120" in d_clean:
                filtered = filtered[(filtered['type'] == 'Movie') & (filtered['duration_num'] > 90) & (filtered['duration_num'] <= 120)]
            elif "> 120" in d_clean:
                filtered = filtered[(filtered['type'] == 'Movie') & (filtered['duration_num'] > 120)]
            elif "1 season" in d_clean:
                filtered = filtered[(filtered['type'] == 'TV Show') & (filtered['duration_num'] == 1)]
            elif "2+ season" in d_clean:
                filtered = filtered[(filtered['type'] == 'TV Show') & (filtered['duration_num'] >= 2)]
            elif "3+ season" in d_clean:
                filtered = filtered[(filtered['type'] == 'TV Show') & (filtered['duration_num'] >= 3)]

        # 9. Search Query Filter
        if query:
            q = query.lower()
            mask = (
                filtered['title'].astype(str).str.lower().str.contains(q, na=False) |
                filtered['director'].astype(str).str.lower().str.contains(q, na=False) |
                filtered['cast'].astype(str).str.lower().str.contains(q, na=False) |
                filtered['description'].astype(str).str.lower().str.contains(q, na=False) |
                filtered['listed_in'].astype(str).str.lower().str.contains(q, na=False) |
                filtered['country'].astype(str).str.lower().str.contains(q, na=False) |
                filtered['platform'].astype(str).str.lower().str.contains(q, na=False)
            )
            filtered = filtered[mask]

        total = len(filtered)
        total_pages = math.ceil(total / page_size) if total > 0 else 1

        # 10. Sorting
        ascending = (sort_order.lower() == 'asc')
        if sort_by == 'duration':
            filtered = filtered.sort_values(by='duration_num', ascending=ascending, na_position='last')
        elif sort_by in filtered.columns:
            filtered = filtered.sort_values(by=sort_by, ascending=ascending)
        else:
            filtered = filtered.sort_values(by='release_year', ascending=False)

        # 11. Pagination
        start_idx = (page - 1) * page_size
        end_idx = start_idx + page_size
        sliced = filtered.iloc[start_idx:end_idx]

        items = []
        for _, row in sliced.iterrows():
            items.append(TitleRecord(
                show_id=str(row['show_id']),
                platform=str(row['platform']) if 'platform' in row and pd.notna(row['platform']) else "Netflix",
                type=str(row['type']),
                title=str(row['title']),
                director=str(row['director']) if row['director'] != 'Unknown Director' else '',
                cast=str(row['cast']) if row['cast'] != 'Unknown Cast' else '',
                country=str(row['country']) if row['country'] != 'Unknown Country' else '',
                date_added=str(row['date_added']) if pd.notna(row['date_added']) else '',
                release_year=int(row['release_year']),
                rating=str(row['rating']),
                duration=str(row['duration']),
                listed_in=str(row['listed_in']),
                description=str(row['description'])
            ))

        # Dynamic available filters from entire underlying dataset
        all_platforms = sorted(list({
            str(p).strip() for p in df['platform'].dropna().unique() if str(p).strip()
        }))
        for default_p in ["Netflix", "Amazon Prime Video", "JioHotstar"]:
            if default_p not in all_platforms:
                all_platforms.append(default_p)
        all_platforms.sort()

        all_years = sorted([int(y) for y in df['release_year'].dropna().unique()], reverse=True)

        all_countries = sorted(list({
            c.strip() for c in df['country'].dropna().str.split(',').explode()
            if c.strip() and c.strip() != 'Unknown Country'
        }))

        all_genres = sorted(list({
            g.strip() for g in df['listed_in'].dropna().str.split(',').explode()
            if g.strip() and g.strip() != 'Uncategorized'
        }))

        all_ratings = sorted([str(r).strip() for r in df['rating'].dropna().unique() if str(r).strip() and str(r).strip() != 'Not Rated'])

        return SearchResponse(
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
            items=items,
            available_filters={
                "platforms": all_platforms,
                "types": ["Movie", "TV Show"],
                "years": all_years[:50],
                "countries": all_countries,
                "genres": all_genres,
                "ratings": all_ratings,
                "durations": ["< 60 min", "60-90 min", "90-120 min", "> 120 min", "1 Season", "2+ Seasons", "3+ Seasons"]
            }
        )

analytics_service = AnalyticsService()
