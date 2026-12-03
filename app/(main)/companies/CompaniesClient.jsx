"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useLang } from "../../../utils/lang";
import { Header, Footer } from "../../../components/container";
import CompanyLogo from "../../../components/home/editorial/CompanyLogo";
import {
  EDITORIAL_COPY,
  fillTemplate,
  getLangCode,
} from "../../../components/home/editorial/copy";
import {
  fetchPublicCompanies,
  fetchPublicJobs,
} from "../../../lib/api/publicApi";
import { useMasterData, DEFAULT_MASTER_DATA } from "../../../lib/masterData";

export default function CompaniesClient() {
  const { industries } = useMasterData();
  const availableIndustries =
    industries && industries.length > 0
      ? industries
      : DEFAULT_MASTER_DATA.industries;

  const [lang, setLang] = useLang();
  const copy = EDITORIAL_COPY[getLangCode(lang)];

  const [q, setQ] = useState("");
  const [ind, setInd] = useState("");
  const [onlyHiring, setOnlyHiring] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [allCompanies, setAllCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function loadCompanies() {
      setLoading(true);
      try {
        const companiesData = await fetchPublicCompanies();
        if (!mounted) return;
        if (Array.isArray(companiesData) && companiesData.length > 0) {
          setAllCompanies(companiesData);
        } else {
          const jobsData = await fetchPublicJobs();
          if (!mounted || !Array.isArray(jobsData)) return;
          const unique = [];
          const seen = new Set();
          jobsData.forEach((j) => {
            const cName = j.company_name || j.company?.company_name || j.company;
            if (cName && !seen.has(cName)) {
              seen.add(cName);
              unique.push({
                id: j.company_id || cName,
                name: cName,
                company_name: cName,
                logo_url: j.company_logo || "",
                verified: true,
                industry: j.industry || j.department || "Technology",
                open_jobs_count: jobsData.filter(
                  (jb) =>
                    (jb.company_name || jb.company?.company_name || jb.company) ===
                    cName
                ).length,
                location: j.location,
                city: j.city || "Vietnam",
                tagline: "",
              });
            }
          });
          setAllCompanies(unique);
        }
      } catch (e) {
        console.warn("Failed to load companies:", e);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadCompanies();
    return () => {
      mounted = false;
    };
  }, []);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return allCompanies.filter((c) => {
      if (!c || c.is_public === false) return false;
      const name = String(c.company_name || c.name || "").toLowerCase();
      const industryText = String(c.industry || "").toLowerCase();
      const openings = Number(c.open_jobs_count ?? c.openJobs ?? 0);

      if (onlyHiring && openings <= 0) return false;
      if (verifiedOnly && !c.verified) return false;
      if (ind && industryText !== ind.toLowerCase()) return false;
      if (query && !name.includes(query) && !industryText.includes(query)) {
        return false;
      }
      return true;
    });
  }, [allCompanies, q, ind, onlyHiring, verifiedOnly]);

  const resetFilters = () => {
    setQ("");
    setInd("");
    setOnlyHiring(false);
    setVerifiedOnly(false);
  };

  return (
    <>
      <Header lang={lang} setLang={setLang} app="seeker" />
      <main id="main" className="public-content lv-editorial-page">
        <div className="container public-chapter">
          <header className="page-head">
            <div>
              <p className="kicker">{copy.companiesKicker}</p>
              <h1>{copy.companiesTitle}</h1>
              <p>{copy.companiesDesc}</p>
            </div>
          </header>

          <div className="stack" style={{ marginTop: "24px" }}>
            <div
              className="filters-bar"
              role="search"
              aria-label={copy.companiesTitle}
            >
              <div className="field" style={{ flex: "1 1 320px", minWidth: 240 }}>
                <label htmlFor="companies-search">
                  {copy.searchCompaniesLabel}
                </label>
                <input
                  id="companies-search"
                  name="q"
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={copy.searchCompaniesLabel}
                />
              </div>

              <div className="field" style={{ flex: "0 1 220px", minWidth: 180 }}>
                <label htmlFor="companies-industry">{copy.industryLabel}</label>
                <select
                  id="companies-industry"
                  value={ind}
                  onChange={(e) => setInd(e.target.value)}
                >
                  <option value="">{copy.industryAll}</option>
                  {availableIndustries.map((industryName) => (
                    <option key={industryName} value={industryName}>
                      {industryName}
                    </option>
                  ))}
                </select>
              </div>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={onlyHiring}
                  onChange={(e) => setOnlyHiring(e.target.checked)}
                />
                <span>{copy.onlyHiringNow}</span>
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                />
                <span>{copy.verifiedOnlyLabel}</span>
              </label>
            </div>

            <p className="muted small" role="status">
              {loading && allCompanies.length === 0
                ? copy.loadingCompanies
                : fillTemplate(copy.companiesCount, { count: list.length })}
            </p>

            {loading && allCompanies.length === 0 ? null : list.length === 0 ? (
              <div className="empty">
                <h3>{copy.noCompanyFound}</h3>
                <p>{copy.noCompanyFoundDesc}</p>
                {(q || ind || onlyHiring || verifiedOnly) && (
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={resetFilters}
                  >
                    {copy.clearFilters}
                  </button>
                )}
              </div>
            ) : (
              <ul className="company-ledger">
                {list.map((c) => {
                  const companyName = c.company_name || c.name || "Company";
                  const openings = Number(c.open_jobs_count ?? c.openJobs ?? 0);
                  const href = `/companies/${encodeURIComponent(c.id || companyName)}`;
                  const metaParts = [c.industry, c.city].filter(Boolean);

                  return (
                    <li key={c.id || companyName}>
                      <Link href={href}>
                        <span className="row" style={{ gap: 12 }}>
                          <CompanyLogo
                            name={companyName}
                            logoUrl={c.logo_url}
                            size={36}
                            decorative
                          />
                          <span className="company-ledger__title">
                            {companyName}
                          </span>
                        </span>

                        <span className="muted">
                          {metaParts.length > 0
                            ? metaParts.join(" · ")
                            : copy.noOpenPositions}
                        </span>

                        <span className="row">
                          {c.verified ? (
                            <span className="chip chip--brand">
                              {copy.verifiedBadge}
                            </span>
                          ) : null}
                          <span
                            className={
                              openings > 0 ? "chip chip--success" : "chip"
                            }
                          >
                            {openings > 0
                              ? openings === 1
                                ? copy.openingOne
                                : fillTemplate(copy.openings, { n: openings })
                              : copy.noOpenPositions}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </main>
      <Footer lang={lang} setLang={setLang} app="seeker" />
    </>
  );
}
