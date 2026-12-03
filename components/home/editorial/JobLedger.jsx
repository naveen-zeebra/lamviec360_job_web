"use client";

import Link from "next/link";
import Icon from "../../ds/Icon";
import { FILTER_VI } from "../../../lib/data";
import CompanyLogo from "./CompanyLogo";
import {
  EDITORIAL_COPY,
  fillTemplate,
  formatEditorialDate,
  getLangCode,
  isVietnamese,
  jobDetailHref,
} from "./copy";

/**
 * Shared editorial job ledger used by Home, /jobs search results, and /companies/[id].
 */
export default function JobLedger({
  jobs = [],
  lang = "EN",
  showSaveAction = false,
  savedMap = {},
  appliedMap = {},
  onToggleSave,
}) {
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];

  return (
    <ul className="job-list">
      {jobs.map((job) => {
        const companyName =
          typeof job.company === "string"
            ? job.company
            : job.company_name || job.company?.company_name || "Company";
        const logoUrl = job.company_logo || job.companyObj?.logo_url || "";
        const title = isVi ? job.titleVi || job.title : job.title;
        const location = isVi
          ? job.locationVi || job.location || job.city
          : job.location || job.city;
        const rawType = job.job_type || job.type || "Full-time";
        const typeLabel = isVi ? FILTER_VI[rawType] || rawType : rawType;
        const isFeatured = Boolean(
          job.is_featured || job.companyObj?.is_featured
        );
        const salaryText = job.salary || (isVi ? "Thỏa thuận" : "Negotiable");
        const dateStr = formatEditorialDate(job, lang);
        const isSavedJob = Boolean(savedMap[job.id]);
        const hasApplied = Boolean(appliedMap[job.id]);

        const cardLink = (
          <Link href={jobDetailHref(job)}>
            <span className="job-card__top">
              <CompanyLogo
                name={companyName}
                logoUrl={logoUrl}
                size={32}
                label={fillTemplate(copy.companyLogo, { name: companyName })}
              />
              <span>
                {isFeatured ? (
                  <span className="tag--featured">{copy.featured}</span>
                ) : null}
                <span className="job-card__title">{title}</span>
                <span className="job-card__company">
                  {companyName}
                  {location ? ` · ${location}` : ""}
                </span>
              </span>
            </span>

            <span className="job-card__salary">{salaryText}</span>

            <span className="job-card__meta">
              <span className="tag">{typeLabel}</span>
              {hasApplied ? (
                <span className="chip chip--success">{copy.applied}</span>
              ) : null}
              <span className="job-card__date">
                {fillTemplate(copy.postedOn, { date: dateStr })}
              </span>
            </span>
          </Link>
        );

        return (
          <li
            key={job.id}
            className="card job-card"
            data-featured={isFeatured ? "true" : undefined}
          >
            {showSaveAction ? (
              <div className="job-card__row">
                {cardLink}
                <div className="job-card__actions">
                  <button
                    type="button"
                    className="job-card__save"
                    aria-label={isSavedJob ? copy.unsaveJob : copy.saveJob}
                    aria-pressed={isSavedJob}
                    onClick={() => onToggleSave && onToggleSave(job)}
                  >
                    <Icon
                      name="heart"
                      size={17}
                      style={{
                        fill: isSavedJob ? "#b42318" : "none",
                        color: isSavedJob ? "#b42318" : "#555c69",
                      }}
                    />
                  </button>
                </div>
              </div>
            ) : (
              cardLink
            )}
          </li>
        );
      })}
    </ul>
  );
}
