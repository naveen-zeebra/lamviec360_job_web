"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import Icon from "../../ds/Icon";
import { getProfile } from "../../../lib/seekerStore";
import { validateResumeFile } from "../../../utils/fileValidation";
import {
  extractTextFromPdfDataUrl,
  parseStructuredResumeData,
} from "../../../utils/resumeParser";
import {
  EDITORIAL_COPY,
  fillTemplate,
  getLangCode,
  isVietnamese,
  jobDetailHref,
  matchJobsToSkills,
} from "./copy";

function readFileAsTextOrDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    if (file.name.toLowerCase().endsWith(".pdf")) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  });
}

export default function ResumeRecommendations({ lang = "EN", jobs = [] }) {
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  const inputId = useId();
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [extractedSkills, setExtractedSkills] = useState([]);
  const [extractedText, setExtractedText] = useState("");

  const handleChoose = async (file) => {
    if (!file) return;
    const validation = validateResumeFile(file, lang);
    if (!validation.valid) {
      setError(validation.error || "Invalid file");
      setFileName("");
      setExtractedSkills([]);
      setExtractedText("");
      return;
    }

    setError("");
    setFileName(file.name);

    try {
      const content = await readFileAsTextOrDataUrl(file);
      const rawLines = file.name.toLowerCase().endsWith(".pdf")
        ? extractTextFromPdfDataUrl(content)
        : String(content || "").split(/[\r\n]+/).filter(Boolean);
      const profile = getProfile();
      const parsed = parseStructuredResumeData(rawLines, profile || {});
      const profileSkills = Array.isArray(profile?.professional?.skills)
        ? profile.professional.skills
        : [];
      const mergedSkills = [
        ...new Set([...(parsed?.professional?.skills || []), ...profileSkills]),
      ];
      setExtractedSkills(mergedSkills);
      setExtractedText(rawLines.join(" "));
    } catch {
      const profile = getProfile();
      setExtractedSkills(profile?.professional?.skills || []);
      setExtractedText("");
    }
  };

  const suggestions = useMemo(() => {
    if (!fileName) return [];
    const matched = matchJobsToSkills(jobs, extractedSkills, extractedText, 3);
    if (matched.length > 0) return matched;
    return (jobs || [])
      .filter((j) => j && j.isLive !== false)
      .slice(0, 3)
      .map((job) => ({ job, percent: 75 }));
  }, [fileName, jobs, extractedSkills, extractedText]);

  return (
    <section className="resume-block" aria-labelledby={`${inputId}-title`}>
      <div className="resume-block__intro">
        <h2 id={`${inputId}-title`} className="resume-block__title">
          {copy.resumeTitle}
        </h2>
        <p className="resume-block__text">{copy.resumeSubtitle}</p>
        <div className="resume-block__actions">
          <label className="button resume-block__upload" htmlFor={inputId}>
            <Icon name="upload" size={18} />
            {fileName ? copy.resumeReplace : copy.resumeUpload}
          </label>
          <input
            id={inputId}
            className="visually-hidden"
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(event) => handleChoose(event.target.files?.[0])}
          />
          {fileName ? (
            <span className="resume-block__file" role="status">
              {fillTemplate(copy.resumeAdded, { name: fileName })}
            </span>
          ) : null}
        </div>
        {error ? (
          <p className="resume-block__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {fileName ? (
        <div className="resume-block__results">
          <h3 className="resume-block__subtitle">{copy.resumeMatchesTitle}</h3>
          {suggestions.length === 0 ? (
            <p className="muted small">{copy.resumeNoMatches}</p>
          ) : (
            <ul className="resume-block__list">
              {suggestions.map(({ job, percent }) => {
                const companyName =
                  typeof job.company === "string"
                    ? job.company
                    : job.company_name || job.company?.company_name || "";
                const title = isVi ? job.titleVi || job.title : job.title;
                return (
                  <li key={job.id}>
                    <Link href={jobDetailHref(job)}>{title}</Link>
                    <span className="muted small">
                      {companyName ? `${companyName} · ` : ""}
                      {fillTemplate(copy.resumeMatchLabel, { percent })}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="small muted">{copy.resumeHint}</p>
        </div>
      ) : null}
    </section>
  );
}
