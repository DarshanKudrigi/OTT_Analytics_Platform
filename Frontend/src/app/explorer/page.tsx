"use client";

import Image from "next/image";
import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Download,
  ExternalLink,
  Film,
  Tv,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Eye,
  PlusCircle,
  Sparkles,
  FileSpreadsheet,
  Trash2,
  X,
  AlertCircle
} from "lucide-react";
import { searchTitles, TitleRecord, getExportUrl, deleteTitle, AvailableFilters } from "@/lib/api";
import { TitleDetailModal } from "@/components/TitleDetailModal";
import { AddTitleModal } from "@/components/AddTitleModal";
import { UploadDatasetModal } from "@/components/UploadDatasetModal";

const streamingSites = [
  {
    name: "Netflix",
    url: "https://www.netflix.com/",
    logo: "/platforms/netflix.svg",
    colors: "border-red-200 bg-red-50 text-red-800 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200 dark:hover:bg-red-950/80",
  },
  {
    name: "Amazon Prime Video",
    url: "https://www.primevideo.com/",
    logo: "/platforms/prime-video.png",
    colors: "border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-950/80",
  },
  {
    name: "JioHotstar",
    url: "https://www.jiohotstar.com/",
    logo: "/platforms/jiohotstar.png",
    colors: "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/80",
  },
];

export default function ExplorerPage() {
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("all");
  const [contentType, setContentType] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedCountry, setSelectedCountry] = useState("all");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [selectedRating, setSelectedRating] = useState("all");
  const [selectedDuration, setSelectedDuration] = useState("all");
  const [sortBy, setSortBy] = useState("release_year");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [titles, setTitles] = useState<TitleRecord[]>([]);
  const [availableFilters, setAvailableFilters] = useState<AvailableFilters>({
    platforms: ["Netflix", "Amazon Prime Video", "JioHotstar"],
    types: ["Movie", "TV Show"],
    years: [],
    countries: [],
    genres: [],
    ratings: [],
    durations: ["< 60 min", "60-90 min", "90-120 min", "> 120 min", "1 Season", "2+ Seasons", "3+ Seasons"]
  });

  const [selectedTitle, setSelectedTitle] = useState<TitleRecord | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const parsedYear = selectedYear !== "all" && !isNaN(Number(selectedYear)) ? Number(selectedYear) : undefined;
      const res = await searchTitles({
        query: query.trim() || undefined,
        platform: platform !== "all" ? platform : undefined,
        type: contentType !== "all" ? contentType : undefined,
        country: selectedCountry !== "all" ? selectedCountry : undefined,
        genre: selectedGenre !== "all" ? selectedGenre : undefined,
        rating: selectedRating !== "all" ? selectedRating : undefined,
        release_year: parsedYear,
        duration: selectedDuration !== "all" ? selectedDuration : undefined,
        page,
        pageSize,
        sortBy,
        sortOrder,
      });

      setTitles(res.items);
      setTotalRecords(res.total);
      setTotalPages(res.total_pages || 1);
      if (res.available_filters) {
        setAvailableFilters((prev) => ({
          platforms: res.available_filters.platforms?.length ? res.available_filters.platforms : prev.platforms,
          types: res.available_filters.types?.length ? res.available_filters.types : prev.types,
          years: res.available_filters.years?.length ? res.available_filters.years : prev.years,
          countries: res.available_filters.countries?.length ? res.available_filters.countries : prev.countries,
          genres: res.available_filters.genres?.length ? res.available_filters.genres : prev.genres,
          ratings: res.available_filters.ratings?.length ? res.available_filters.ratings : prev.ratings,
          durations: res.available_filters.durations?.length ? res.available_filters.durations : prev.durations,
        }));
      }
    } catch (e: any) {
      console.error("Failed to load catalog data:", e);
      setFetchError(e?.message || "Failed to communicate with OTT backend. Please verify server status.");
    } finally {
      setLoading(false);
    }
  }, [
    query,
    platform,
    contentType,
    selectedYear,
    selectedCountry,
    selectedGenre,
    selectedRating,
    selectedDuration,
    page,
    sortBy,
    sortOrder,
    pageSize
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleResetFilters = () => {
    setQuery("");
    setPlatform("all");
    setContentType("all");
    setSelectedYear("all");
    setSelectedCountry("all");
    setSelectedGenre("all");
    setSelectedRating("all");
    setSelectedDuration("all");
    setSortBy("release_year");
    setSortOrder("desc");
    setPage(1);
  };

  const parsedYearForExport = selectedYear !== "all" && !isNaN(Number(selectedYear)) ? Number(selectedYear) : undefined;
  const exportUrl = getExportUrl({
    query: query.trim() || undefined,
    platform: platform !== "all" ? platform : undefined,
    type: contentType !== "all" ? contentType : undefined,
    country: selectedCountry !== "all" ? selectedCountry : undefined,
    genre: selectedGenre !== "all" ? selectedGenre : undefined,
    rating: selectedRating !== "all" ? selectedRating : undefined,
    release_year: parsedYearForExport,
    duration: selectedDuration !== "all" ? selectedDuration : undefined,
  });

  const hasActiveFilters =
    query.trim() !== "" ||
    platform !== "all" ||
    contentType !== "all" ||
    selectedYear !== "all" ||
    selectedCountry !== "all" ||
    selectedGenre !== "all" ||
    selectedRating !== "all" ||
    selectedDuration !== "all";

  // Platform badge helper
  const getPlatformBadge = (plat?: string) => {
    const p = (plat || "Netflix").toLowerCase();
    if (p.includes("prime") || p.includes("amazon")) {
      return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/40";
    }
    if (p.includes("hotstar") || p.includes("jio")) {
      return "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-400 dark:border-teal-900/40";
    }
    return "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/40";
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 pb-6 transition-colors duration-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 dark:bg-red-950/60 dark:text-red-400 dark:border-red-900/40 uppercase tracking-wider">
              Data Explorer
            </span>
            <span className="text-xs text-slate-500">Live Multi-Platform Catalog Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            OTT Titles Catalog Explorer
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Search, filter, sort, inspect metadata, upload Excel/CSV batches, and export multi-platform streaming titles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold transition-all shadow-md shadow-red-950/20 hover:scale-105"
            title="Upload dataset in Excel (.xlsx) or CSV (.csv) format"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Upload Dataset (Excel/CSV)</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold transition-all shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Single Title</span>
          </button>

          <a
            href={exportUrl}
            download="ott_analytics_export.csv"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold transition-all shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      {/* Success Notification Banner */}
      {successBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 dark:bg-emerald-950/70 dark:border-emerald-800 dark:text-emerald-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button
            onClick={() => setSuccessBanner(null)}
            className="text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Banner */}
      {fetchError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 dark:bg-red-950/70 dark:border-red-800 dark:text-red-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            onClick={loadData}
            className="px-2.5 py-1 rounded bg-red-600 text-white font-medium text-[11px] hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      <nav aria-label="Streaming websites" className="flex flex-wrap gap-1.5 min-[320px]:flex-nowrap sm:gap-2">
        {streamingSites.map(({ name, url, logo, colors }) => (
          <a
            key={name}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-2 py-1.5 text-xs font-semibold shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:gap-2 sm:px-3 ${colors}`}
          >
            <Image src={logo} alt="" width={16} height={16} className="h-4 w-4 shrink-0 rounded-sm object-contain" />
            <span>
              {name}
              <span className="sr-only"> (opens in a new tab)</span>
            </span>
            <ExternalLink aria-hidden="true" className="hidden h-3 w-3 shrink-0 sm:block" />
          </a>
        ))}
      </nav>

      {/* Filter Controls Panel */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/50 backdrop-blur-md space-y-4 transition-colors duration-200">
        {/* Quick Platform Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800/60">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-semibold mr-1">Filter by Platform:</span>
            {[
              { id: "all", label: "All Platforms", color: "slate" },
              { id: "Netflix", label: "Netflix", color: "red" },
              { id: "Amazon Prime Video", label: "Amazon Prime Video", color: "blue" },
              { id: "JioHotstar", label: "JioHotstar", color: "teal" },
            ].map((p) => {
              const isActive = platform === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setPlatform(p.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    isActive
                      ? p.color === "red"
                        ? "bg-red-600 text-white shadow-sm shadow-red-950/20 ring-2 ring-red-500/20"
                        : p.color === "blue"
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-950/20 ring-2 ring-blue-500/20"
                        : p.color === "teal"
                        ? "bg-teal-600 text-white shadow-sm shadow-teal-950/20 ring-2 ring-teal-500/20"
                        : "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  {p.color === "red" && <span className="w-2 h-2 rounded-full bg-red-400" />}
                  {p.color === "blue" && <span className="w-2 h-2 rounded-full bg-blue-400" />}
                  {p.color === "teal" && <span className="w-2 h-2 rounded-full bg-teal-400" />}
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear All Filters</span>
            </button>
          )}
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, director, cast members, synopsis keywords, country, or platform..."
            className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 dark:bg-slate-950 dark:border-slate-700/80 dark:text-white dark:placeholder-slate-500 text-sm focus:outline-none focus:border-red-500 transition-colors"
          />
          {query && (
            <button
              onClick={() => {
                setQuery("");
                setPage(1);
              }}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Dropdown Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
          {/* OTT Platform Filter */}
          <div>
            <label className="block text-slate-800 dark:text-slate-300 mb-1 font-semibold">Platform</label>
            <select
              value={platform}
              onChange={(e) => {
                setPlatform(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 focus:outline-none focus:border-red-500 font-medium"
            >
              <option value="all">All Platforms</option>
              {availableFilters.platforms?.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Content Type Filter */}
          <div>
            <label className="block text-slate-800 dark:text-slate-300 mb-1 font-semibold">Type</label>
            <select
              value={contentType}
              onChange={(e) => {
                setContentType(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 focus:outline-none focus:border-red-500 font-medium"
            >
              <option value="all">All Types</option>
              <option value="Movie">Movie</option>
              <option value="TV Show">TV Show</option>
            </select>
          </div>

          {/* Release Year Filter */}
          <div>
            <label className="block text-slate-800 dark:text-slate-300 mb-1 font-semibold">Release Year</label>
            <select
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 focus:outline-none focus:border-red-500 font-medium"
            >
              <option value="all">All Years</option>
              {availableFilters.years?.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Country Filter */}
          <div>
            <label className="block text-slate-800 dark:text-slate-300 mb-1 font-semibold">Country</label>
            <select
              value={selectedCountry}
              onChange={(e) => {
                setSelectedCountry(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 focus:outline-none focus:border-red-500 font-medium"
            >
              <option value="all">All Countries</option>
              {availableFilters.countries?.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Genre Filter */}
          <div>
            <label className="block text-slate-800 dark:text-slate-300 mb-1 font-semibold">Genre</label>
            <select
              value={selectedGenre}
              onChange={(e) => {
                setSelectedGenre(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 focus:outline-none focus:border-red-500 font-medium"
            >
              <option value="all">All Genres</option>
              {availableFilters.genres?.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Rating Filter */}
          <div>
            <label className="block text-slate-800 dark:text-slate-300 mb-1 font-semibold">Rating</label>
            <select
              value={selectedRating}
              onChange={(e) => {
                setSelectedRating(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 focus:outline-none focus:border-red-500 font-medium"
            >
              <option value="all">All Ratings</option>
              {availableFilters.ratings?.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Duration Filter */}
          <div>
            <label className="block text-slate-800 dark:text-slate-300 mb-1 font-semibold">Duration</label>
            <select
              value={selectedDuration}
              onChange={(e) => {
                setSelectedDuration(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 focus:outline-none focus:border-red-500 font-medium"
            >
              <option value="all">All Durations</option>
              {availableFilters.durations?.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By & Reset */}
          <div>
            <label className="block text-slate-800 dark:text-slate-300 mb-1 font-semibold">Sort Field</label>
            <div className="flex gap-1.5">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="flex-1 px-2 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 focus:outline-none focus:border-red-500 font-medium"
              >
                <option value="release_year">Year</option>
                <option value="title">Title</option>
                <option value="type">Type</option>
                <option value="duration">Duration</option>
                <option value="country">Country</option>
                <option value="rating">Rating</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === "desc" ? "asc" : "desc")}
                className="px-2 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-800 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200 font-semibold text-xs hover:border-slate-400"
                title={`Sort order: ${sortOrder === "desc" ? "Descending" : "Ascending"}`}
              >
                {sortOrder === "desc" ? "↓" : "↑"}
              </button>
              <button
                onClick={handleResetFilters}
                className="p-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-600 hover:text-red-600 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-400 dark:hover:text-red-400"
                title="Reset all filters"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Active Filters Pill Bar */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/60 text-xs">
            <span className="text-slate-400 font-medium">Active Filters:</span>
            {query.trim() && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                Query: &quot;{query}&quot;
                <button onClick={() => setQuery("")} className="hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {platform !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                Platform: {platform}
                <button onClick={() => setPlatform("all")} className="hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {contentType !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                Type: {contentType}
                <button onClick={() => setContentType("all")} className="hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {selectedYear !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                Year: {selectedYear}
                <button onClick={() => setSelectedYear("all")} className="hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {selectedCountry !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                Country: {selectedCountry}
                <button onClick={() => setSelectedCountry("all")} className="hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {selectedGenre !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                Genre: {selectedGenre}
                <button onClick={() => setSelectedGenre("all")} className="hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {selectedRating !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                Rating: {selectedRating}
                <button onClick={() => setSelectedRating("all")} className="hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            {selectedDuration !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                Duration: {selectedDuration}
                <button onClick={() => setSelectedDuration("all")} className="hover:text-red-500"><X className="w-3 h-3" /></button>
              </span>
            )}
            <button
              onClick={handleResetFilters}
              className="text-red-600 dark:text-red-400 font-semibold hover:underline ml-1"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Results Meta */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
        <span>
          Showing{" "}
          <strong className="text-slate-900 dark:text-white font-mono font-semibold">
            {totalRecords > 0 ? (page - 1) * pageSize + 1 : 0}
          </strong>{" "}
          to{" "}
          <strong className="text-slate-900 dark:text-white font-mono font-semibold">
            {Math.min(page * pageSize, totalRecords)}
          </strong>{" "}
          of <strong className="text-slate-900 dark:text-white font-mono font-semibold">{totalRecords.toLocaleString()}</strong> titles
        </span>
        <span>
          Page {page} of {totalPages}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/40 dark:shadow-xl transition-colors duration-200">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100/90 text-slate-800 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-300 uppercase tracking-wider font-bold">
              <th className="py-3 px-4">Title & Director</th>
              <th className="py-3 px-4">Platform</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Release</th>
              <th className="py-3 px-4">Rating</th>
              <th className="py-3 px-4">Duration</th>
              <th className="py-3 px-4">Country</th>
              <th className="py-3 px-4">Genres</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
            {loading ? (
              <tr>
                <td colSpan={9} className="py-16 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <span className="w-5 h-5 rounded-full border-2 border-red-500 border-t-transparent animate-spin" />
                    <span>Loading catalog records from backend...</span>
                  </div>
                </td>
              </tr>
            ) : titles.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-16 text-center text-slate-500">
                  <div className="max-w-md mx-auto space-y-3">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      No catalog records found matching your filters.
                    </p>
                    <p className="text-xs text-slate-500">
                      Try adjusting or clearing your active search keyword and filters.
                    </p>
                    <button
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Filters</span>
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              titles.map((item) => (
                <tr
                  key={item.show_id}
                  onClick={() => setSelectedTitle(item)}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors group"
                >
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                      {item.title}
                    </div>
                    {item.director && (
                      <span className="text-[11px] text-slate-600 dark:text-slate-400 block truncate max-w-[200px] font-medium">
                        Dir: {item.director}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getPlatformBadge(item.platform)}`}>
                      {item.platform || "Netflix"}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        item.type === "Movie"
                          ? "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/40"
                          : "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/40"
                      }`}
                    >
                      {item.type === "Movie" ? (
                        <Film className="w-3 h-3" />
                      ) : (
                        <Tv className="w-3 h-3" />
                      )}
                      {item.type}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">{item.release_year}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 text-[10px] font-mono">
                      {item.rating || "N/A"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap font-mono">
                    {item.duration || "N/A"}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-[140px] truncate" title={item.country}>
                    {item.country || "Unknown"}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-[200px] truncate" title={item.listed_in}>
                    {item.listed_in}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTitle(item);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Inspect full details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          if (window.confirm(`Are you sure you want to delete "${item.title}" (${item.show_id}) from the catalog?`)) {
                            try {
                              await deleteTitle(item.show_id);
                              setSuccessBanner(`Deleted "${item.title}" (${item.show_id}) from the catalog.`);
                              loadData();
                            } catch (err: any) {
                              alert(err?.message || "Failed to delete title");
                            }
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        title="Delete this title from catalog"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1 || loading}
          className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-all shadow-sm"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>

        <span className="text-xs text-slate-500 dark:text-slate-400">
          Page <strong className="text-slate-900 dark:text-white font-mono font-semibold">{page}</strong> of{" "}
          <strong className="text-slate-900 dark:text-white font-mono font-semibold">{totalPages}</strong>
        </span>

        <button
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || loading}
          className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-all shadow-sm"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Detail Modal */}
      <TitleDetailModal
        title={selectedTitle}
        onClose={() => setSelectedTitle(null)}
        onDelete={(deletedId) => {
          setSuccessBanner(`Successfully deleted title (${deletedId}) from the catalog.`);
          loadData();
        }}
      />

      {/* Add New Title Modal */}
      <AddTitleModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={(newTitle) => {
          setSuccessBanner(`Successfully added "${newTitle.title}" (ID: ${newTitle.show_id}) to the catalog!`);
          loadData();
        }}
      />

      {/* Upload Dataset (Excel/CSV) Modal */}
      <UploadDatasetModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={(res) => {
          setSuccessBanner(res.message);
          loadData();
        }}
      />
    </div>
  );
}
