"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import Icon from "../../../../components/ds/Icon";
import Toast, { useToast } from "../../../../components/ds/Toast";
import { Header, Footer } from "../../../../components/container";
import CompanyLogo from "../../../../components/editorial/CompanyLogo";
import SkillMatchBlock from "../../../../components/editorial/SkillMatchBlock";
import {
  EDITORIAL_COPY,
  fillTemplate,
  formatEditorialDate,
  getLangCode,
  isVietnamese,
  jobDetailHref,
} from "../../../../components/editorial/copy";
import { useLang, t } from "../../../../utils/lang";
import { FILTER_VI } from "../../../../lib/data";
import {
  isSaved,
  toggleSavedJob,
  checkReapplicationEligibility,
  isLoggedIn,
  getAuth,
  getProfile,
  computeCompleteness,
} from "../../../../lib/seekerStore";
import {
  fetchPublicJobDetail,
  fetchPublicJobs,
  reportJob,
} from "../../../../lib/api/publicApi";

const REPORT_REASONS = [
  { id: "Scam or Fraud", vi: "Lừa đảo hoặc gian lận", en: "Scam or Fraud" },
  {
    id: "Inaccurate Salary",
    vi: "Mức lương không đúng thực tế",
    en: "Inaccurate Salary",
  },
  {
    id: "Discriminatory Content",
    vi: "Nội dung phân biệt đối xử",
    en: "Discriminatory Content",
  },
  {
    id: "Expired or Inactive",
    vi: "Tin tuyển dụng đã hết hạn",
    en: "Expired or Inactive",
  },
  {
    id: "Incorrect Job Information",
    vi: "Thông tin sai lệch hoặc gây hiểu nhầm",
    en: "Misleading Information",
  },
  { id: "Other", vi: "Lý do vi phạm khác", en: "Other violation" },
];

function formatDetailExperience(job, lang) {
  const isVi = isVietnamese(lang);
  const exp = job.experience || job.experience_level;
  if (exp === undefined || exp === null || exp === "") {
    return job.level
      ? isVi
        ? job.levelVi || job.level
        : job.level
      : isVi
      ? "Không yêu cầu"
      : "Not specified";
  }
  const s = String(exp).trim().toLowerCase();
  if (s === "0" || s === "fresher") {
    return isVi
      ? "Fresher (Không yêu cầu kinh nghiệm)"
      : "Fresher (No experience)";
  }
  if (s === "0-1") return isVi ? "0 - 1 năm kinh nghiệm" : "0 - 1 year";
  if (s === "1-3") return isVi ? "1 - 3 năm kinh nghiệm" : "1 - 3 years";
  if (s === "3-5") return isVi ? "3 - 5 năm kinh nghiệm" : "3 - 5 years";
  if (s === "5-10") return isVi ? "5 - 10 năm kinh nghiệm" : "5 - 10 years";
  if (s === "10+") return isVi ? "Trên 10 năm kinh nghiệm" : "10+ years";
  if (/^\d+$/.test(s)) {
    return `${s} ${isVi ? "năm kinh nghiệm" : "years"}`;
  }
  return isVi ? job.levelVi || job.level : job.level;
}

function splitLines(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((x) => String(x).trim()).filter(Boolean);
  return String(raw)
    .split(/\r?\n|•/)
    .map((x) => x.replace(/^[-–*]\s*/, "").trim())
    .filter(Boolean);
}


/** "2027-03-01" -> "01/03/2027" (vi) or "1 Mar 2027" (en). */
function formatEligibleDate(ymd, lang) {
  if (!ymd) return "";
  const d = new Date(`${ymd}T00:00:00`);
  if (Number.isNaN(d.getTime())) return ymd;
  return lang === "vi"
    ? d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function JobDetailClient() {
  const [lang, setLang] = useLang();
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  const router = useRouter();
  const params = useParams();

  const [saved, setSaved] = useState(false);
  const [applied, setApplied] = useState(false);
  // OTH-FR-001: why Apply is unavailable (already_applied | withdrawn_locked | rejected_lockout)
  const [applyBlock, setApplyBlock] = useState(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [profile, setProfile] = useState(null);
  const [completeness, setCompleteness] = useState(100);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toast, setToast] = useToast();

  // Report modal state
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Scam or Fraud");
  const [reportDetails, setReportDetails] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const slug = params?.slug || "";
  const parts = String(slug).split("-");
  const rawId = parts[parts.length - 1];

  const [job, setJob] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function loadJobDetail() {
      setLoading(true);
      if (rawId) {
        try {
          const remote = await fetchPublicJobDetail(rawId);
          if (mounted && remote) {
            setJob(remote);
          }
        } catch (e) {
          console.warn("Could not fetch remote job detail:", e.message);
        }

        try {
          const allJobs = await fetchPublicJobs();
          if (mounted && Array.isArray(allJobs)) {
            setRelated(
              allJobs
                .filter((j) => String(j.id) !== String(rawId) && j.isLive !== false)
                .slice(0, 3)
            );
          }
        } catch {
          // ignore
        }
      }
      if (mounted) setLoading(false);
    }
    loadJobDetail();
    return () => {
      mounted = false;
    };
  }, [rawId]);

  useEffect(() => {
    const syncStore = () => {
      const signedIn = isLoggedIn();
      setLoggedIn(signedIn);
      const prof = getProfile();
      setProfile(prof);
      setCompleteness(prof ? computeCompleteness(prof) : 0);
      if (job?.id) {
        setSaved(isSaved(job.id));
        const elig = checkReapplicationEligibility(job.id, job);
        setApplied(!elig.canApply);
        setApplyBlock(elig.canApply ? null : elig);
      }
    };
    syncStore();
    window.addEventListener("lv360-store", syncStore);
    return () => window.removeEventListener("lv360-store", syncStore);
  }, [job?.id]);

  const handleOpenReportModal = () => {
    const auth = getAuth();
    const prof = getProfile();
    setReporterName(prof?.personal?.fullName || auth?.name || "");
    setReporterEmail(auth?.email || "");
    setReportSubmitted(false);
    setIsReportOpen(true);
  };

  const handleReportSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!job?.id) return;
    setIsSubmittingReport(true);
    try {
      await reportJob(job.id, {
        reason: reportReason,
        details: reportDetails,
        reporter_name: reporterName.trim() || undefined,
        reporter_email: reporterEmail.trim() || undefined,
      });
      setReportSubmitted(true);
      setToast(
        isVi
          ? "Báo cáo của bạn đã được gửi thành công."
          : "Your report has been submitted."
      );
      setTimeout(() => {
        setIsReportOpen(false);
      }, 1800);
    } catch (err) {
      setToast(
        err?.message ||
          (isVi
            ? "Không thể gửi báo cáo. Vui lòng thử lại."
            : "Failed to submit report.")
      );
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleShareLinkedIn = () => {
    if (typeof window === "undefined") return;
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
        window.location.href
      )}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleShareFacebook = () => {
    if (typeof window === "undefined") return;
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        window.location.href
      )}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleCopyLink = async () => {
    if (typeof window === "undefined" || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setToast(isVi ? "Đã sao chép liên kết." : "Link copied to clipboard.");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  if (loading && !job) {
    return (
      <>
        <Header lang={lang} setLang={setLang} app="seeker" />
        <main className="public-content lv-editorial-page">
          <div className="container public-chapter">
            <p className="muted">{t(lang, "Loading...")}</p>
          </div>
        </main>
        <Footer lang={lang} setLang={setLang} app="seeker" />
      </>
    );
  }

  if (!job) {
    return (
      <>
        <Header lang={lang} setLang={setLang} app="seeker" />
        <main className="public-content lv-editorial-page">
          <div className="container public-chapter">
            <div className="empty">
              <h3>{isVi ? "Không tìm thấy việc làm" : "Job not found"}</h3>
              <p>
                {isVi
                  ? "Tin tuyển dụng này có thể đã hết hạn hoặc bị gỡ bỏ."
                  : "This job posting may have closed or been removed."}
              </p>
              <Link className="button" href="/jobs">
                {copy.allJobs}
              </Link>
            </div>
          </div>
        </main>
        <Footer lang={lang} setLang={setLang} app="seeker" />
      </>
    );
  }

  const companyName =
    typeof job.company === "string"
      ? job.company
      : job.company_name || job.company?.company_name || "Company";
  const logoUrl =
    job.company_logo || job.logo || job.companyObj?.logo_url || "";
  const companyId = job.companyObj?.id || job.company_id || companyName;
  const title = isVi ? job.titleVi || job.title : job.title;
  const location = isVi
    ? job.locationVi || job.location || job.city
    : job.location || job.city;
  const typeLabel = isVi
    ? FILTER_VI[job.type || job.job_type] || job.type || job.job_type
    : job.type || job.job_type || "Full-time";
  const modeLabel = isVi
    ? job.modeVi || job.mode || job.workplace_type
    : job.mode || job.workplace_type || "On-site";
  const postedStr = formatEditorialDate(job, lang);
  const deadlineStr = job.deadline
    ? new Date(job.deadline).toLocaleDateString(isVi ? "vi-VN" : "en-GB")
    : isVi
    ? "Mở đến khi đủ"
    : "Until filled";
  const isFeatured = Boolean(job.is_featured || job.companyObj?.is_featured);
  const currentPath = `/job-detail/${encodeURIComponent(slug)}`;
  const applyPath = `/apply/${job.id}`;
  const loginToApplyHref = `/login?redirect=${encodeURIComponent(applyPath)}`;
  const loginHereHref = `/login?redirect=${encodeURIComponent(currentPath)}`;

  const requirementsList = splitLines(job.requirements);
  const benefitsList = splitLines(job.benefits);
  const hasSelectionCriteria = Boolean(
    job.attitude_type ||
      job.attitudeType ||
      job.social_type ||
      job.socialType ||
      job.personality_type ||
      job.personalityType ||
      job.overtime_willingness ||
      job.overtimeWillingness ||
      job.project_work_reqs ||
      job.projectWorkReqs
  );

  const handleSave = () => {
    if (!loggedIn) {
      setToast(copy.loginToSave);
      router.push(loginHereHref);
      return;
    }
    toggleSavedJob(job.id, job);
    const next = !saved;
    setSaved(next);
    setToast(next ? copy.jobSaved : copy.jobUnsaved);
  };

  return (
    <>
      <Header lang={lang} setLang={setLang} app="seeker" />
      <main id="main" className="public-content lv-editorial-page">
        <div className="job-hero">
          <div className="container">
            <header className="page-head">
              <div>
                <nav className="crumbs" aria-label="Breadcrumb">
                  <Link href="/jobs">{copy.nav[0]}</Link>
                  <span aria-hidden="true">/</span>
                  <span aria-current="page">{title}</span>
                </nav>
                <p className="kicker">{companyName}</p>
                <h1>{title}</h1>
                <p>
                  {[location, job.industry, modeLabel].filter(Boolean).join(" · ")}
                </p>
              </div>
              {isFeatured ? (
                <span className="chip chip--brand">{copy.featured}</span>
              ) : null}
            </header>

            <ul className="job-facts" aria-label={isVi ? "Thông tin tuyển dụng" : "Job summary"}>
              <li className="job-facts__salary">
                {job.salary || (isVi ? "Thỏa thuận" : "Negotiable")}
              </li>
              <li>{typeLabel}</li>
              <li>{modeLabel}</li>
              <li>
                {isVi ? "Đăng ngày" : "Posted"} {postedStr}
              </li>
              <li>
                {isVi ? "Hạn nộp:" : "Apply by:"} {deadlineStr}
              </li>
            </ul>

            <div className="job-hero__apply">
              <div className="stack-sm">
                {job.isNoLongerAvailable ? (
                  <div className="notice notice--danger">
                    <Icon name="alert-triangle" size={18} />
                    <span>
                      {isVi
                        ? "Tin này đã đóng hoặc đã quá hạn nộp hồ sơ."
                        : "This job has closed or its application deadline has passed."}
                    </span>
                  </div>
                ) : applied && applyBlock?.reason === "withdrawn_locked" ? (
                  <div className="notice">
                    <Icon name="info" size={18} />
                    <span>
                      {isVi
                        ? "Bạn đã rút hồ sơ ứng tuyển việc này. Nhà tuyển dụng không cho phép ứng tuyển lại."
                        : "You withdrew your application for this job. The employer does not accept reapplications."}{" "}
                      <Link className="text-link" href="/applications">
                        {isVi ? "Xem hồ sơ đã nộp" : "See your applications"}
                      </Link>
                    </span>
                  </div>
                ) : applied && applyBlock?.reason === "rejected_lockout" ? (
                  <div className="notice">
                    <Icon name="info" size={18} />
                    <span>
                      {isVi
                        ? `Hồ sơ trước của bạn chưa phù hợp. Bạn có thể ứng tuyển lại từ ngày ${formatEligibleDate(applyBlock.eligibleDate, "vi")}.`
                        : `Your earlier application was not selected. You can apply again from ${formatEligibleDate(applyBlock.eligibleDate, "en")}.`}
                    </span>
                  </div>
                ) : applied ? (
                  <div className="notice notice--success">
                    <Icon name="check-circle" size={18} />
                    <span>
                      {isVi
                        ? "Bạn đã ứng tuyển việc này."
                        : "You have already applied to this job."}{" "}
                      <Link className="text-link" href="/applications">
                        {isVi ? "Xem trạng thái" : "See the status"}
                      </Link>
                    </span>
                  </div>
                ) : !loggedIn ? (
                  <Link className="button" href={loginToApplyHref}>
                    {isVi ? "Đăng nhập để ứng tuyển" : "Log in to apply"}
                  </Link>
                ) : completeness < 60 ? (
                  <>
                    <button
                      type="button"
                      className="button"
                      disabled
                      aria-disabled="true"
                    >
                      {isVi ? "Ứng tuyển ngay" : "Apply now"}
                    </button>
                    <div className="notice notice--warning">
                      <span>
                        {isVi
                          ? `Hồ sơ của bạn mới đạt ${completeness}%. Cần ít nhất 60% để ứng tuyển.`
                          : `Your profile is ${completeness}% complete. You need at least 60% to apply.`}{" "}
                        <Link className="text-link" href="/onboarding">
                          {isVi ? "Hoàn thiện hồ sơ" : "Complete your profile"}
                        </Link>
                      </span>
                    </div>
                  </>
                ) : (
                  <Link className="button" href={applyPath}>
                    {isVi ? "Ứng tuyển ngay" : "Apply now"}
                  </Link>
                )}

                <button
                  type="button"
                  className="button button--secondary"
                  aria-pressed={saved}
                  onClick={handleSave}
                >
                  <Icon
                    name="heart"
                    size={17}
                    style={{ fill: saved ? "currentColor" : "none" }}
                  />
                  {saved
                    ? isVi
                      ? "Đã lưu"
                      : "Saved"
                    : isVi
                    ? "Lưu việc làm"
                    : "Save job"}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="container public-chapter job-page">
          <div className="job-body">
            <p className="job-note">
              <Icon name="info" size={20} />
              <span>
                {isVi
                  ? "Ứng tuyển dễ dàng: LàmViệc360 dùng hồ sơ và CV của bạn, nhà tuyển dụng xem xét và phản hồi qua trang theo dõi hồ sơ."
                  : "Easy apply: LàmViệc360 sends your profile and resume, and the employer replies through your application tracker."}
              </span>
            </p>

            <section aria-labelledby="sec-about">
              <div className="sec__head">
                <h2 id="sec-about">{t(lang, "About the role")}</h2>
              </div>
              <div className="sec__body">
                <p
                  className="editorial-body"
                  style={{ whiteSpace: "pre-wrap" }}
                >
                  {job.description ||
                    (isVi
                      ? `${companyName} đang tìm kiếm vị trí ${title} tại ${location}.`
                      : `${companyName} is looking for a ${title} in ${location}.`)}
                </p>
              </div>
            </section>

            {requirementsList.length > 0 && (
              <section aria-labelledby="sec-reqs">
                <div className="sec__head">
                  <h2 id="sec-reqs">{t(lang, "Requirements")}</h2>
                </div>
                <div className="sec__body">
                  <ul className="job-body__list">
                    {requirementsList.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            <SkillMatchBlock
              lang={lang}
              required={job.skills || []}
              profileSkills={profile?.professional?.skills || []}
              loggedIn={loggedIn}
              loginHref={loginHereHref}
              profileHref="/settings"
            />

            {hasSelectionCriteria && (
              <section aria-labelledby="sec-criteria">
                <div className="sec__head">
                  <h2 id="sec-criteria">
                    {isVi
                      ? "Tiêu chí tuyển chọn & Văn hóa làm việc"
                      : "Selection Criteria & Work Culture"}
                  </h2>
                </div>
                <div className="sec__body">
                  <dl className="kv">
                    {(job.attitude_type || job.attitudeType) && (
                      <>
                        <dt>{isVi ? "Thái độ làm việc" : "Work Attitude"}</dt>
                        <dd>{job.attitude_type || job.attitudeType}</dd>
                      </>
                    )}
                    {(job.social_type || job.socialType) && (
                      <>
                        <dt>
                          {isVi ? "Giao tiếp & Làm việc nhóm" : "Communication & Team"}
                        </dt>
                        <dd>{job.social_type || job.socialType}</dd>
                      </>
                    )}
                    {(job.personality_type || job.personalityType) && (
                      <>
                        <dt>{isVi ? "Tính cách" : "Personality"}</dt>
                        <dd>{job.personality_type || job.personalityType}</dd>
                      </>
                    )}
                    {(job.overtime_willingness || job.overtimeWillingness) && (
                      <>
                        <dt>{isVi ? "Linh hoạt / Làm thêm" : "Overtime & Flexibility"}</dt>
                        <dd>{job.overtime_willingness || job.overtimeWillingness}</dd>
                      </>
                    )}
                    {(job.project_work_reqs || job.projectWorkReqs) && (
                      <>
                        <dt>{isVi ? "Yêu cầu dự án" : "Project Work"}</dt>
                        <dd>{job.project_work_reqs || job.projectWorkReqs}</dd>
                      </>
                    )}
                  </dl>
                </div>
              </section>
            )}

            <section aria-labelledby="sec-benefits">
              <div className="sec__head">
                <h2 id="sec-benefits">{t(lang, "Benefits")}</h2>
              </div>
              <div className="sec__body">
                {benefitsList.length > 0 ? (
                  <ul className="job-body__list">
                    {benefitsList.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <ul className="job-body__list">
                    <li>
                      {isVi
                        ? "Bảo hiểm theo quy định và chế độ phúc lợi của công ty."
                        : "Statutory insurance and company benefits package."}
                    </li>
                    <li>
                      {isVi
                        ? "Thưởng theo hiệu suất và cơ hội đào tạo."
                        : "Performance bonus and professional growth opportunities."}
                    </li>
                  </ul>
                )}
              </div>
            </section>
          </div>

          <aside
            className="job-aside"
            aria-label={isVi ? "Về nhà tuyển dụng" : "About the employer"}
          >
            <CompanyLogo
              name={companyName}
              logoUrl={logoUrl}
              size={56}
              label={fillTemplate(copy.companyLogo, { name: companyName })}
            />
            <h2 className="job-aside__name">{companyName}</h2>
            <p className="job-aside__meta">
              {[location, job.industry].filter(Boolean).join(" · ")}
            </p>
            <Link
              className="text-link"
              href={`/companies/${encodeURIComponent(companyId)}`}
            >
              {isVi ? "Xem trang công ty" : "View the company page"} →
            </Link>

            <dl className="kv" style={{ width: "100%", marginTop: 4 }}>
              <dt>{t(lang, "Experience")}</dt>
              <dd>{formatDetailExperience(job, lang)}</dd>

              {job.education && (
                <>
                  <dt>{t(lang, "Education")}</dt>
                  <dd>{job.education}</dd>
                </>
              )}

              <dt>{t(lang, "Vacancies")}</dt>
              <dd>
                {job.vacancies || 1} {isVi ? "chỉ tiêu" : "positions"}
              </dd>

              {job.salary_type && (
                <>
                  <dt>{isVi ? "Hình thức lương" : "Salary basis"}</dt>
                  <dd>{job.salary_type}</dd>
                </>
              )}
            </dl>

            <div style={{ width: "100%", paddingTop: 8 }}>
              <p className="small muted" style={{ marginBottom: 8 }}>
                {isVi ? "Chia sẻ cơ hội này" : "Share this job"}
              </p>
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="button button--secondary"
                  style={{ minHeight: 36, padding: "0 12px", fontSize: 13 }}
                  onClick={handleShareLinkedIn}
                >
                  LinkedIn
                </button>
                <button
                  type="button"
                  className="button button--secondary"
                  style={{ minHeight: 36, padding: "0 12px", fontSize: 13 }}
                  onClick={handleShareFacebook}
                >
                  Facebook
                </button>
                <button
                  type="button"
                  className="button button--secondary"
                  style={{ minHeight: 36, padding: "0 12px", fontSize: 13 }}
                  onClick={handleCopyLink}
                >
                  {copiedLink
                    ? isVi
                      ? "Đã chép"
                      : "Copied"
                    : isVi
                    ? "Sao chép"
                    : "Copy"}
                </button>
              </div>
            </div>

            <button
              type="button"
              className="text-link"
              style={{
                background: "none",
                border: 0,
                padding: 0,
                fontSize: 14,
                color: "var(--muted)",
                cursor: "pointer",
              }}
              onClick={handleOpenReportModal}
            >
              {isVi ? "Báo cáo tin tuyển dụng vi phạm" : "Report this job posting"}
            </button>
          </aside>

          {related.length > 0 && (
            <div className="job-similar">
              <div className="sec__head">
                <h2>{t(lang, "Similar jobs")}</h2>
              </div>
              <ul className="related-jobs">
                {related.map((other) => {
                  const otherName =
                    typeof other.company === "string"
                      ? other.company
                      : other.company_name || "Company";
                  const otherTitle = isVi
                    ? other.titleVi || other.title
                    : other.title;
                  return (
                    <li key={other.id} className="row row--between">
                      <Link href={jobDetailHref(other)}>{otherTitle}</Link>
                      <span className="muted small">
                        {otherName} · {other.salary || (isVi ? "Thỏa thuận" : "Negotiable")}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </main>

      <Footer lang={lang} setLang={setLang} app="seeker" />
      <Toast msg={toast} />

      {isReportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => !isSubmittingReport && setIsReportOpen(false)}
        >
          <div
            style={{
              background: "#ffffff",
              color: "#161d2b",
              borderRadius: "8px",
              maxWidth: "520px",
              width: "100%",
              padding: "24px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.12)",
              border: "1px solid #d3cec5",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {reportSubmitted ? (
              <div style={{ textAlign: "center", padding: "24px 8px" }}>
                <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>
                  {isVi ? "Báo cáo đã được gửi" : "Report Submitted"}
                </h3>
                <p style={{ fontSize: 14, color: "#555c69" }}>
                  {isVi
                    ? "Cảm ơn bạn đã phản hồi. Đội ngũ kiểm duyệt LàmViệc360 sẽ kiểm tra theo quy định."
                    : "Thank you for your report. The LàmViệc360 moderation team has queued this post for review."}
                </p>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 16,
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>
                      {isVi ? "Báo cáo tin tuyển dụng" : "Report Job Listing"}
                    </h3>
                    <p style={{ fontSize: 13, color: "#555c69", marginTop: 4 }}>
                      {title} · {companyName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsReportOpen(false)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontSize: 18,
                    }}
                    aria-label="Close"
                  >
                    ✕
                  </button>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      marginBottom: 8,
                    }}
                  >
                    {isVi ? "Lý do báo cáo" : "Violation Reason"}
                  </label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {REPORT_REASONS.map((r) => (
                      <label
                        key={r.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "8px 12px",
                          borderRadius: 4,
                          border:
                            reportReason === r.id
                              ? "1.5px solid #04337a"
                              : "1px solid #d3cec5",
                          backgroundColor:
                            reportReason === r.id ? "#eef3fb" : "#ffffff",
                          cursor: "pointer",
                          fontSize: 14,
                        }}
                      >
                        <input
                          type="radio"
                          name="reportReason"
                          value={r.id}
                          checked={reportReason === r.id}
                          onChange={() => setReportReason(r.id)}
                        />
                        <span>{isVi ? r.vi : r.en}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      marginBottom: 6,
                    }}
                  >
                    {isVi ? "Chi tiết bổ sung (tùy chọn)" : "Additional Details (Optional)"}
                  </label>
                  <textarea
                    rows={3}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 4,
                      border: "1px solid #8c8780",
                      fontSize: 14,
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 10,
                    marginBottom: 20,
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: 12,
                        fontWeight: 600,
                        marginBottom: 4,
                      }}
                    >
                      {isVi ? "Họ tên" : "Your Name"}
                    </label>
                    <input
                      type="text"
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 10px",
                        borderRadius: 4,
                        border: "1px solid #8c8780",
                        fontSize: 13,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: 12,
                        fontWeight: 600,
                        marginBottom: 4,
                      }}
                    >
                      {isVi ? "Email liên hệ" : "Your Email"}
                    </label>
                    <input
                      type="email"
                      value={reporterEmail}
                      onChange={(e) => setReporterEmail(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 10px",
                        borderRadius: 4,
                        border: "1px solid #8c8780",
                        fontSize: 13,
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button
                    type="button"
                    disabled={isSubmittingReport}
                    onClick={() => setIsReportOpen(false)}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 4,
                      border: "1px solid #8c8780",
                      background: "#ffffff",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {isVi ? "Hủy bỏ" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReport}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 4,
                      border: "1px solid #b42318",
                      background: "#b42318",
                      color: "#ffffff",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {isSubmittingReport
                      ? isVi
                        ? "Đang gửi..."
                        : "Submitting..."
                      : isVi
                      ? "Gửi báo cáo"
                      : "Submit Report"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
