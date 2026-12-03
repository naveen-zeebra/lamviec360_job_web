"use client";

import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Toast, { useToast } from "../../../components/ds/Toast";
import { useLang } from "../../../utils/lang";
import { Header, Footer } from "../../../components/container";
import JobLedger from "../../../components/home/editorial/JobLedger";
import ResumeRecommendations from "../../../components/home/editorial/ResumeRecommendations";
import {
  EDITORIAL_COPY,
  MAJOR_CITIES,
  fillTemplate,
  getLangCode,
  isVietnamese,
  numericSalaryHint,
  parseJobSalaryRange,
} from "../../../components/home/editorial/copy";
import { FILTER_VI } from "../../../lib/data";
import {
  isSaved,
  toggleSavedJob,
  isLoggedIn,
  hasAppliedToJob,
} from "../../../lib/seekerStore";
import { fetchPublicJobs } from "../../../lib/api/publicApi";
import { useMasterData, DEFAULT_MASTER_DATA } from "../../../lib/masterData";

const TYPES = DEFAULT_MASTER_DATA.jobTypes;
const MODES = [
  ["Remote", "Từ xa"],
  ["Hybrid", "Kết hợp"],
  ["On-site", "Tại văn phòng"],
];
const PER = 8;

const SALARY_PRESETS = [
  { id: "all", label: "All Salaries", labelVi: "Tất cả mức lương", min: 0, max: Infinity },
  { id: "under-15m", label: "Under 15M VND", labelVi: "Dưới 15 triệu", min: 0, max: 15_000_000 },
  { id: "15m-30m", label: "15M – 30M VND", labelVi: "15 – 30 triệu", min: 15_000_000, max: 30_000_000 },
  { id: "30m-50m", label: "30M – 50M VND", labelVi: "30 – 50 triệu", min: 30_000_000, max: 50_000_000 },
  { id: "over-50m", label: "50M+ VND", labelVi: "Trên 50 triệu", min: 50_000_000, max: Infinity },
  { id: "negotiable", label: "Negotiable", labelVi: "Thỏa thuận", isNegotiable: true },
];

const EXP_PRESETS = [
  { id: "all", label: "All (0–30y)", labelVi: "Tất cả", min: 0, max: 30 },
  { id: "fresher", label: "Fresher (0y)", labelVi: "Fresher (0n)", min: 0, max: 0 },
  { id: "0-1", label: "0 – 1 yr", labelVi: "0 – 1 năm", min: 0, max: 1 },
  { id: "1-3", label: "1 – 3 yrs", labelVi: "1 – 3 năm", min: 1, max: 3 },
  { id: "3-5", label: "3 – 5 yrs", labelVi: "3 – 5 năm", min: 3, max: 5 },
  { id: "5-10", label: "5 – 10 yrs", labelVi: "5 – 10 năm", min: 5, max: 10 },
  { id: "10-30", label: "10+ yrs", labelVi: "10+ năm", min: 10, max: 30 },
];

function parseJobExperience(j) {
  const expRaw = j.experience || j.experience_level || "";
  const s = String(expRaw).trim().toLowerCase();
  if (!s) return { min: 0, max: 30 };
  if (s === "0" || s === "fresher" || s.includes("thực tập") || s.includes("intern")) {
    return { min: 0, max: 0 };
  }
  if (s === "0-1" || s.includes("entry")) return { min: 0, max: 1 };
  if (s === "1-3" || s === "junior") return { min: 1, max: 3 };
  if (s === "3-5" || s.includes("mid")) return { min: 3, max: 5 };
  if (s === "5-10" || s === "senior") return { min: 5, max: 10 };
  if (s === "10+" || s.includes("lead") || s.includes("director") || s.includes("expert")) {
    return { min: 10, max: 30 };
  }
  const rangeMatch = s.match(/(\d+)\s*[-–to]\s*(\d+)/);
  if (rangeMatch) {
    return { min: parseInt(rangeMatch[1], 10), max: parseInt(rangeMatch[2], 10) };
  }
  const numMatch = s.match(/\d+/);
  if (numMatch) {
    const val = parseInt(numMatch[0], 10);
    return s.includes("+")
      ? { min: val, max: 30 }
      : { min: Math.max(0, val - 1), max: val };
  }
  return { min: 0, max: 30 };
}

export default function JobsClient() {
  const [lang, setLang] = useLang();
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];

  const { jobTypes, industries, locations } = useMasterData();
  const employmentTypes =
    jobTypes && jobTypes.length > 0 ? jobTypes : TYPES;
  const availableIndustries =
    industries && industries.length > 0
      ? industries
      : DEFAULT_MASTER_DATA.industries;
  const availableLocations =
    locations && locations.length > 0
      ? locations
      : DEFAULT_MASTER_DATA.locations;

  const cities = availableLocations.filter((item) => MAJOR_CITIES.has(item));
  const provinces = availableLocations.filter((item) => !MAJOR_CITIES.has(item));

  const params = useSearchParams();
  const initialSalary = params.get("salary");

  const [q, setQ] = useState(params.get("q") || params.get("keyword") || "");
  const [titleQuery, setTitleQuery] = useState(params.get("title") || "");
  const [loc, setLoc] = useState(params.get("loc") || params.get("location") || "");
  const [types, setTypes] = useState(
    params.get("type") ? params.getAll("type") : []
  );
  const [modes, setModes] = useState([]);
  const [expId, setExpId] = useState("all");
  const [salaryPreset, setSalaryPreset] = useState(
    SALARY_PRESETS.some((p) => p.id === initialSalary) ? initialSalary : "all"
  );
  const [salaryFrom, setSalaryFrom] = useState(params.get("salaryFrom") || "");
  const [salaryTo, setSalaryTo] = useState(params.get("salaryTo") || "");
  const [selectedIndustry, setSelectedIndustry] = useState(
    params.get("industry") || ""
  );
  const [company, setCompany] = useState(params.get("company") || "");
  const [sort, setSort] = useState(params.get("sort") || "recent");
  const [page, setPage] = useState(1);

  const [saved, setSaved] = useState({});
  const [appliedMap, setAppliedMap] = useState({});
  const [loggedIn, setLoggedIn] = useState(false);
  const [jobList, setJobList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useToast();

  useEffect(() => {
    let mounted = true;
    async function loadBackendJobs() {
      setLoading(true);
      try {
        const data = await fetchPublicJobs();
        if (mounted && Array.isArray(data)) {
          setJobList(data);
        }
      } catch (err) {
        console.warn("Could not load backend public jobs:", err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadBackendJobs();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const updateStoreState = () => {
      setLoggedIn(isLoggedIn());
      const savedMap = {};
      const applied = {};
      jobList.forEach((j) => {
        savedMap[j.id] = isSaved(j.id);
        applied[j.id] = hasAppliedToJob(j.id);
      });
      setSaved(savedMap);
      setAppliedMap(applied);
    };

    updateStoreState();
    window.addEventListener("lv360-store", updateStoreState);
    return () => window.removeEventListener("lv360-store", updateStoreState);
  }, [jobList]);

  const toggleType = (value) => {
    setTypes((prev) =>
      prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]
    );
    setPage(1);
  };

  const toggleMode = (value) => {
    setModes((prev) =>
      prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]
    );
    setPage(1);
  };

  const liveJobList = useMemo(() => {
    const now = Date.now();
    return jobList.filter((j) => {
      if (!j) return false;
      if (j.isLive === false || j.isExpired === true || j.isNoLongerAvailable === true) {
        return false;
      }
      if (j.expires_at || j.deadline) {
        const exp = new Date(j.expires_at || j.deadline).getTime();
        if (!Number.isNaN(exp) && exp < now) return false;
      }
      const status = String(j.status || "published").toLowerCase();
      if (status !== "published" && status !== "active" && status !== "open") {
        return false;
      }
      if (j.is_closed || j.is_deleted) return false;
      if (j.moderation_status && j.moderation_status.toLowerCase() !== "approved") {
        return false;
      }
      return true;
    });
  }, [jobList]);

  const jobs = useMemo(() => {
    const expPreset = EXP_PRESETS.find((p) => p.id === expId) || EXP_PRESETS[0];
    const minFromInput = salaryFrom !== "" ? Number(salaryFrom) : null;
    const maxToInput = salaryTo !== "" ? Number(salaryTo) : null;

    const filtered = liveJobList.filter((j) => {
      const skillsText = Array.isArray(j.skills) ? j.skills.join(" ") : j.skills || "";
      const hay = `${j.title || ""} ${j.titleVi || ""} ${j.company || ""} ${skillsText}`.toLowerCase();

      if (q && !hay.includes(q.toLowerCase())) return false;
      if (titleQuery) {
        const titleHay = `${j.title || ""} ${j.titleVi || ""}`.toLowerCase();
        if (!titleHay.includes(titleQuery.toLowerCase())) return false;
      }
      if (
        loc &&
        !`${j.location || ""} ${j.locationVi || ""} ${j.city || ""}`
          .toLowerCase()
          .includes(loc.toLowerCase())
      ) {
        return false;
      }
      if (company && j.company !== company) return false;
      if (types.length && !types.includes(j.type || j.job_type)) return false;
      if (modes.length && !modes.includes(j.mode || j.workplace_type)) return false;

      if (expPreset.min > 0 || expPreset.max < 30) {
        const jExp = parseJobExperience(j);
        if (jExp.max < expPreset.min || jExp.min > expPreset.max) return false;
      }

      if (salaryPreset !== "all") {
        const jSal = parseJobSalaryRange(j);
        if (salaryPreset === "negotiable") {
          if (!jSal.isNegotiable && (jSal.min !== null || jSal.max !== null)) {
            return false;
          }
        } else {
          const preset = SALARY_PRESETS.find((p) => p.id === salaryPreset);
          if (preset) {
            if (jSal.isNegotiable && jSal.min === null && jSal.max === null) {
              return false;
            }
            const jMin = jSal.min !== null ? jSal.min : 0;
            const jMax =
              jSal.max !== null
                ? jSal.max
                : jSal.min !== null
                ? jSal.min
                : Infinity;
            if (jMax < preset.min || jMin > preset.max) return false;
          }
        }
      }

      if (
        (minFromInput !== null && !Number.isNaN(minFromInput)) ||
        (maxToInput !== null && !Number.isNaN(maxToInput))
      ) {
        const jSal = parseJobSalaryRange(j);
        if (jSal.isNegotiable && jSal.min === null && jSal.max === null) {
          return false;
        }
        const jMin = jSal.min !== null ? jSal.min : 0;
        const jMax =
          jSal.max !== null ? jSal.max : jSal.min !== null ? jSal.min : Infinity;
        if (minFromInput !== null && !Number.isNaN(minFromInput) && jMax < minFromInput) {
          return false;
        }
        if (maxToInput !== null && !Number.isNaN(maxToInput) && jMin > maxToInput) {
          return false;
        }
      }

      if (selectedIndustry) {
        const jInd = `${j.industry || ""} ${j.department || ""}`.toLowerCase();
        const target = selectedIndustry.toLowerCase();
        if (!jInd.includes(target) && !target.includes(jInd)) return false;
      }

      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const aFeatured = a.is_featured || a.companyObj?.is_featured ? 1 : 0;
      const bFeatured = b.is_featured || b.companyObj?.is_featured ? 1 : 0;
      if (bFeatured !== aFeatured) return bFeatured - aFeatured;

      if (sort === "salary") {
        return numericSalaryHint(b) - numericSalaryHint(a);
      }
      if (sort === "title") {
        const aTitle = isVi ? a.titleVi || a.title : a.title;
        const bTitle = isVi ? b.titleVi || b.title : b.title;
        return String(aTitle || "").localeCompare(String(bTitle || ""));
      }
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bTime - aTime;
    });

    return sorted;
  }, [
    liveJobList,
    q,
    titleQuery,
    loc,
    company,
    types,
    modes,
    expId,
    salaryPreset,
    salaryFrom,
    salaryTo,
    selectedIndustry,
    sort,
    isVi,
  ]);

  const pages = Math.max(1, Math.ceil(jobs.length / PER));
  const currentPage = Math.min(Math.max(1, page), pages);
  const shown = jobs.slice((currentPage - 1) * PER, currentPage * PER);
  const from = jobs.length === 0 ? 0 : (currentPage - 1) * PER + 1;
  const to = Math.min(jobs.length, currentPage * PER);

  const clearAll = () => {
    setQ("");
    setTitleQuery("");
    setLoc("");
    setTypes([]);
    setModes([]);
    setExpId("all");
    setSalaryPreset("all");
    setSalaryFrom("");
    setSalaryTo("");
    setSelectedIndustry("");
    setCompany("");
    setPage(1);
  };

  const handleToggleSave = (job) => {
    if (!loggedIn) {
      setToast(copy.loginToSave);
      return;
    }
    toggleSavedJob(job.id, job);
    const nowSaved = !saved[job.id];
    setSaved((prev) => ({ ...prev, [job.id]: nowSaved }));
    setToast(nowSaved ? copy.jobSaved : copy.jobUnsaved);
  };

  const hasMoreFilters = Boolean(
    modes.length > 0 || expId !== "all" || salaryPreset !== "all" || company
  );
  const companyOptions = Array.from(
    new Set(liveJobList.map((j) => j.company).filter(Boolean))
  );
  const unmatchedLoc =
    loc && !availableLocations.some((item) => item.toLowerCase() === loc.toLowerCase());

  return (
    <>
      <Header lang={lang} setLang={setLang} app="seeker" />
      <main id="main" className="public-content search-page lv-editorial-page">
        <div className="search-page__head">
          <div className="container">
            <h1 className="page-title search-page__title">{copy.resultsTitle}</h1>
            <p className="search-page__count" aria-live="polite">
              {loading && liveJobList.length === 0
                ? "..."
                : fillTemplate(copy.resultsCount, {
                    from,
                    to,
                    total: jobs.length,
                  })}
            </p>

            <form
              className="search-bar"
              aria-label={copy.filters}
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
              }}
            >
              <div className="search-bar__row">
                <div className="search-bar__field field">
                  <label htmlFor="filter-keyword">{copy.keywordLabel}</label>
                  <input
                    id="filter-keyword"
                    name="keyword"
                    type="text"
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setPage(1);
                    }}
                    placeholder={copy.keywordPlaceholder}
                  />
                </div>

                <div className="search-bar__field field">
                  <label htmlFor="filter-title">{copy.titleLabel}</label>
                  <input
                    id="filter-title"
                    name="title"
                    type="text"
                    value={titleQuery}
                    onChange={(e) => {
                      setTitleQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder={copy.titlePlaceholder}
                  />
                </div>

                <div className="search-bar__field field">
                  <label htmlFor="filter-location">{copy.locationLabel}</label>
                  <select
                    id="filter-location"
                    name="location"
                    value={loc}
                    onChange={(e) => {
                      setLoc(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">{copy.locationPlaceholder}</option>
                    {cities.length > 0 && (
                      <optgroup label={copy.locationCities}>
                        {cities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {provinces.length > 0 && (
                      <optgroup label={copy.locationProvinces}>
                        {provinces.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {unmatchedLoc ? <option value={loc}>{loc}</option> : null}
                  </select>
                </div>

                <button type="submit" className="button search-bar__submit">
                  {copy.applyFilters}
                </button>
              </div>

              <div className="search-bar__row search-bar__row--filters">
                <div className="search-bar__field search-bar__field--compact field">
                  <label htmlFor="filter-industry">{copy.industryLabel}</label>
                  <select
                    id="filter-industry"
                    name="industry"
                    value={selectedIndustry}
                    onChange={(e) => {
                      setSelectedIndustry(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">{copy.industryAll}</option>
                    {availableIndustries.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="search-bar__field search-bar__field--compact field">
                  <label htmlFor="filter-from">{copy.salaryFromLabel}</label>
                  <input
                    id="filter-from"
                    name="salaryFrom"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1000000}
                    value={salaryFrom}
                    onChange={(e) => {
                      setSalaryFrom(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>

                <div className="search-bar__field search-bar__field--compact field">
                  <label htmlFor="filter-to">{copy.salaryToLabel}</label>
                  <input
                    id="filter-to"
                    name="salaryTo"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1000000}
                    value={salaryTo}
                    onChange={(e) => {
                      setSalaryTo(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>

                <fieldset className="filters__types">
                  <legend>
                    {copy.typeLabel}
                    {types.length > 0 ? ` (${types.length})` : ""}
                  </legend>
                  {employmentTypes.map((typeItem) => (
                    <label key={typeItem} className="filters__check">
                      <input
                        type="checkbox"
                        name="type"
                        value={typeItem}
                        checked={types.includes(typeItem)}
                        onChange={() => toggleType(typeItem)}
                      />
                      {isVi ? FILTER_VI[typeItem] || typeItem : typeItem}
                    </label>
                  ))}
                </fieldset>

                <button
                  type="button"
                  className="text-link search-bar__clear"
                  onClick={clearAll}
                >
                  {copy.clearFilters}
                </button>
              </div>

              <details className="search-bar__more" open={hasMoreFilters}>
                <summary>{copy.moreFilters}</summary>
                <div className="search-bar__more-fields">
                  <div className="search-bar__field search-bar__field--compact field">
                    <label htmlFor="filter-salary-band">{copy.salaryLabel}</label>
                    <select
                      id="filter-salary-band"
                      value={salaryPreset}
                      onChange={(e) => {
                        setSalaryPreset(e.target.value);
                        setPage(1);
                      }}
                    >
                      {SALARY_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {isVi ? p.labelVi : p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="search-bar__field search-bar__field--compact field">
                    <label htmlFor="filter-exp">{copy.experienceLabel}</label>
                    <select
                      id="filter-exp"
                      value={expId}
                      onChange={(e) => {
                        setExpId(e.target.value);
                        setPage(1);
                      }}
                    >
                      {EXP_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {isVi ? p.labelVi : p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="search-bar__field search-bar__field--compact field">
                    <label htmlFor="filter-company">{copy.companyLabel}</label>
                    <select
                      id="filter-company"
                      value={company}
                      onChange={(e) => {
                        setCompany(e.target.value);
                        setPage(1);
                      }}
                    >
                      <option value="">{copy.companyAll}</option>
                      {companyOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <fieldset className="filters__types">
                    <legend>{copy.workModeLabel}</legend>
                    {MODES.map(([enLabel, viLabel]) => (
                      <label key={enLabel} className="filters__check">
                        <input
                          type="checkbox"
                          checked={modes.includes(enLabel)}
                          onChange={() => toggleMode(enLabel)}
                        />
                        {isVi ? viLabel : enLabel}
                      </label>
                    ))}
                  </fieldset>
                </div>
              </details>
            </form>
          </div>
        </div>

        <div className="container search-page__body">
          <ResumeRecommendations lang={lang} jobs={liveJobList} />

          <section className="results" aria-label={copy.resultsTitle}>
            <div className="results__bar">
              <p className="demo-tag">{copy.featuredFirst}</p>
              <div className="sort-control">
                <label htmlFor="jobs-sort-select">{copy.sortHomeLabel}</label>
                <select
                  id="jobs-sort-select"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  {copy.sortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {shown.length === 0 ? (
              <div className="card results__empty">
                <p>{loading ? "..." : copy.resultsEmpty}</p>
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={clearAll}
                >
                  {copy.clearFilters}
                </button>
              </div>
            ) : (
              <JobLedger
                jobs={shown}
                lang={lang}
                showSaveAction
                savedMap={saved}
                appliedMap={appliedMap}
                onToggleSave={handleToggleSave}
              />
            )}

            {pages > 1 ? (
              <nav className="pagination" aria-label={copy.pagination}>
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={currentPage <= 1}
                  onClick={() => {
                    setPage(Math.max(1, currentPage - 1));
                    window.scrollTo({ top: 200, behavior: "smooth" });
                  }}
                >
                  ← {copy.previousPage}
                </button>
                <span>
                  {fillTemplate(copy.pageOf, { page: currentPage, pages })}
                </span>
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={currentPage >= pages}
                  onClick={() => {
                    setPage(Math.min(pages, currentPage + 1));
                    window.scrollTo({ top: 200, behavior: "smooth" });
                  }}
                >
                  {copy.nextPage} →
                </button>
              </nav>
            ) : null}

            <p className="results__note">{copy.resultsCap}</p>
          </section>
        </div>
      </main>
      <Footer lang={lang} setLang={setLang} app="seeker" />
      <Toast msg={toast} />
    </>
  );
}
