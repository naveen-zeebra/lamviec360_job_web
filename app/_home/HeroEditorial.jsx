"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMasterData, DEFAULT_MASTER_DATA } from "../../lib/masterData";
import { FILTER_VI } from "../../lib/data";
import {
  EDITORIAL_COPY,
  EDITORIAL_SALARY_BANDS,
  MAJOR_CITIES,
  getLangCode,
  isVietnamese,
} from "../../components/editorial/copy";
import { SearchIcon } from "../../components/editorial/EditorialIcons";
import { cmsImageUrl, pickLang, pickLangList } from "../../lib/api/cmsApi";

export default function HeroEditorial({ lang = "EN", month, banner = null }) {
  const router = useRouter();
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  const { jobTypes, industries, locations } = useMasterData();

  const availableLocations = Array.from(
    new Set(locations && locations.length > 0 ? locations : DEFAULT_MASTER_DATA.locations)
  );
  const availableIndustries = Array.from(
    new Set(industries && industries.length > 0 ? industries : DEFAULT_MASTER_DATA.industries)
  );
  const availableTypes = Array.from(
    new Set(jobTypes && jobTypes.length > 0 ? jobTypes : DEFAULT_MASTER_DATA.jobTypes)
  );

  const cities = availableLocations.filter((loc) => MAJOR_CITIES.has(loc));
  const provinces = availableLocations.filter((loc) => !MAJOR_CITIES.has(loc));

  const [q, setQ] = useState("");
  const [loc, setLoc] = useState("");
  const [industry, setIndustry] = useState("");
  const [salary, setSalary] = useState("");
  const [jobType, setJobType] = useState("");
  const [wide, setWide] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const now = new Date();
  const displayYear = month?.year || now.getFullYear();
  const displayMonth = month?.month || now.getMonth() + 1;
  const dateLabel = new Intl.DateTimeFormat(isVi ? "vi" : "en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(displayYear, displayMonth - 1, 1)));

  // Super Admin → CMS → Home Banner. Each field falls back to the other language, then to the built-in copy.
  const tagline = pickLang(banner, "tagline", isVi) || copy.tagline;
  const heroTitle = pickLang(banner, "title", isVi) || copy.heroTitle;
  const heroText = pickLang(banner, "text", isVi) || copy.heroText;
  const heroFacts = pickLangList(banner, "facts", isVi) || copy.heroFacts;
  const popularKeywords = pickLangList(banner, "popular_keywords", isVi) || copy.popularKeywords;
  const bannerImage = cmsImageUrl(banner?.image_path);
  const heroImage = bannerImage || "/images/hero-interview.webp";
  const heroImageAlt = bannerImage ? pickLang(banner, "image_alt", isVi) || heroTitle : copy.heroImageAlt;

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (loc) params.set("loc", loc);
    if (industry) params.set("industry", industry);
    if (salary) params.set("salary", salary);
    if (jobType) params.set("type", jobType);
    const qs = params.toString();
    router.push(qs ? `/jobs?${qs}` : "/jobs");
  };

  return (
    <section id="landing-hero" className="hero" aria-labelledby="hero-title">
      <div className="hero__band">
        <div className="container hero__inner">
          <div className="hero__copy">
            <p className="kicker hero__folio">
              {tagline} · {dateLabel}
            </p>
            <h1 id="hero-title" className="hero__title">
              {heroTitle}
            </h1>
            <p className="hero__text">{heroText}</p>
            <ul className="hero__facts">
              {heroFacts.map((fact, i) => (
                <li key={`${i}-${fact}`}>{fact}</li>
              ))}
            </ul>
          </div>
          <div className="hero__media">
            <img
              key={heroImage}
              className={bannerImage ? "hero__media-cms" : undefined}
              src={heroImage}
              alt={heroImageAlt}
              width={1536}
              height={1024}
            />
          </div>
        </div>
      </div>

      <div className="container hero__search">
        <form
          className="search-form"
          role="search"
          aria-label={copy.searchLabel}
          onSubmit={handleSubmit}
        >
          <div className="search-field search-field--wide">
            <label htmlFor="search-keyword">{copy.keywordLabel}</label>
            <input
              id="search-keyword"
              name="q"
              type="text"
              placeholder={copy.keywordPlaceholder}
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <div className="search-field">
            <label htmlFor="search-location">{copy.locationLabel}</label>
            <select
              id="search-location"
              name="loc"
              value={loc}
              onChange={(e) => setLoc(e.target.value)}
            >
              <option value="">{copy.locationPlaceholder}</option>
              {cities.length > 0 && (
                <optgroup label={copy.locationCities}>
                  {cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>
              )}
              {provinces.length > 0 && (
                <optgroup label={copy.locationProvinces}>
                  {provinces.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <details
            className="search-form__filters"
            open={wide || Boolean(industry || salary || jobType)}
          >
            <summary>{copy.moreFilters}</summary>
            <div className="search-form__filter-fields">
              <div className="search-field">
                <label htmlFor="search-industry">{copy.industryLabel}</label>
                <select
                  id="search-industry"
                  name="industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                >
                  <option value="">{copy.industryAll}</option>
                  {availableIndustries.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>

              <div className="search-field">
                <label htmlFor="search-salary">{copy.salaryLabel}</label>
                <select
                  id="search-salary"
                  name="salary"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                >
                  <option value="">{copy.salaryAll}</option>
                  {EDITORIAL_SALARY_BANDS.map((band) => (
                    <option key={band.id} value={band.id}>
                      {isVi ? band.vi : band.en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="search-field">
                <label htmlFor="search-type">{copy.typeLabel}</label>
                <select
                  id="search-type"
                  name="type"
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                >
                  <option value="">{copy.typeAll}</option>
                  {availableTypes.map((typeItem) => (
                    <option key={typeItem} value={typeItem}>
                      {isVi ? FILTER_VI[typeItem] || typeItem : typeItem}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </details>

          <button type="submit" className="button search-form__submit">
            <SearchIcon />
            {copy.searchButton}
          </button>
        </form>

        <div className="hero__popular">
          <span className="hero__popular-label">{copy.popularSearches}</span>
          <ul>
            {popularKeywords.map((keyword, i) => (
              <li key={`${i}-${keyword}`}>
                <Link href={`/jobs?q=${encodeURIComponent(keyword)}`}>{keyword}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
