"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import JobLedger from "../../components/editorial/JobLedger";
import {
  EDITORIAL_COPY,
  getLangCode,
  isVietnamese,
  numericSalaryHint,
} from "../../components/editorial/copy";

export default function JobLedgerSection({
  lang = "EN",
  jobs = [],
  loading = false,
}) {
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  const [sort, setSort] = useState("recent");

  const sortedJobs = useMemo(() => {
    const live = (jobs || []).filter((j) => j && j.isLive !== false);
    const list = [...live];
    list.sort((a, b) => {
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
    return list.slice(0, 6);
  }, [jobs, sort, isVi]);

  return (
    <section className="container jobs-section" aria-labelledby="jobs-heading">
      <div className="section-head">
        <div>
          <div className="section-head__title">
            <h2 id="jobs-heading" className="section-title">
              {copy.jobsHeading}
            </h2>
            <span className="demo-tag">{copy.liveTag}</span>
          </div>
          <p className="demo-tag jobs-section__note">{copy.featuredFirst}</p>
        </div>

        <div className="sort-control">
          <label htmlFor="sort-select">{copy.sortHomeLabel}</label>
          <select
            id="sort-select"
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

      {sortedJobs.length === 0 ? (
        <p className="demo-tag" style={{ paddingBlock: "24px" }}>
          {loading ? "..." : copy.noJobsYet}
        </p>
      ) : (
        <JobLedger jobs={sortedJobs} lang={lang} />
      )}

      <Link className="button button--secondary jobs-section__all" href="/jobs">
        {copy.allJobs}
        <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
