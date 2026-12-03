"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Header, Footer } from "../../../../components/container";
import CompanyLogo from "../../../../components/home/editorial/CompanyLogo";
import JobLedger from "../../../../components/home/editorial/JobLedger";
import {
  EDITORIAL_COPY,
  getLangCode,
  isVietnamese,
} from "../../../../components/home/editorial/copy";
import { useLang, t } from "../../../../utils/lang";
import { fetchPublicCompanyDetail } from "../../../../lib/api/publicApi";

export default function CompanyShowcaseClient() {
  const params = useParams();
  const router = useRouter();
  const [lang, setLang] = useLang();
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];

  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("about");

  const idOrSlug = params?.id ? decodeURIComponent(params.id) : "";

  const loadShowcase = useCallback(async () => {
    if (!idOrSlug) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicCompanyDetail(idOrSlug);
      setCompany(data);
    } catch (err) {
      console.warn("Failed to load company detail:", err);
      setError(err?.message || "Failed to load company profile");
    } finally {
      setLoading(false);
    }
  }, [idOrSlug]);

  useEffect(() => {
    loadShowcase();
  }, [loadShowcase]);

  if (loading) {
    return (
      <>
        <Header lang={lang} setLang={setLang} app="seeker" />
        <main className="public-content lv-editorial-page">
          <div className="container public-chapter">
            <p className="muted">{t(lang, "Loading company showcase...")}</p>
          </div>
        </main>
        <Footer lang={lang} setLang={setLang} app="seeker" />
      </>
    );
  }

  if (error || !company || company.is_public === false) {
    const isError = Boolean(error);
    return (
      <>
        <Header lang={lang} setLang={setLang} app="seeker" />
        <main className="public-content lv-editorial-page">
          <div className="container public-chapter">
            <div className="empty">
              <h3>
                {isError
                  ? t(lang, "Unable to Load Company")
                  : t(lang, "Company Profile Unavailable")}
              </h3>
              <p>
                {isError
                  ? t(
                      lang,
                      error ||
                        "An unexpected error occurred while loading this company profile."
                    )
                  : t(
                      lang,
                      "This employer profile is currently private, undergoing review, or does not exist."
                    )}
              </p>
              <div className="row">
                {isError ? (
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={loadShowcase}
                  >
                    {t(lang, "Try Again")}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="button"
                  onClick={() => router.push("/companies")}
                >
                  {copy.employersAll}
                </button>
              </div>
            </div>
          </div>
        </main>
        <Footer lang={lang} setLang={setLang} app="seeker" />
      </>
    );
  }

  const compName = company.company_name || company.name || "Company";
  const openJobs = Array.isArray(company.open_jobs) ? company.open_jobs : [];

  const perksList = company.benefits
    ? company.benefits
        .split(",")
        .map((b) => b.trim())
        .filter(Boolean)
    : isVi
    ? [
        "Thưởng cuối năm theo kết quả",
        "Bảo hiểm sức khỏe mở rộng",
        "Làm việc linh hoạt và đào tạo nội bộ",
      ]
    : [
        "Year-end performance bonus",
        "Extended health insurance",
        "Flexible work options and learning budget",
      ];

  const defaultCultureValues = isVi
    ? [
        {
          title: "Minh bạch & Đổi mới",
          description:
            "Làm việc minh bạch, phản hồi thẳng thắn và trao quyền để tạo ra giá trị thực.",
        },
        {
          title: "Phát triển con người",
          description:
            "Tôn trọng thời gian cá nhân, khuyến khích học hỏi và đồng hành cùng sự nghiệp.",
        },
      ]
    : [
        {
          title: "Innovation & Transparency",
          description:
            "Transparent work, direct feedback, and ownership to build meaningful products.",
        },
        {
          title: "People & Growth",
          description:
            "Respect for personal time and steady learning across every team.",
        },
      ];

  const cultureValues =
    company.culture_values && company.culture_values.length > 0
      ? company.culture_values
      : defaultCultureValues;

  const tabs = [
    { id: "about", label: copy.aboutTab },
    { id: "culture", label: copy.cultureTab },
    { id: "benefits", label: copy.benefitsTab },
    { id: "contact", label: copy.contactTab },
  ];

  return (
    <>
      <Header lang={lang} setLang={setLang} app="seeker" />
      <main id="main" className="public-content lv-editorial-page">
        <div className="container public-chapter">
          <header className="page-head">
            <div>
              <nav className="crumbs" aria-label="Breadcrumb">
                <Link href="/companies">{copy.companiesKicker}</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">{compName}</span>
              </nav>

              <p className="kicker">
                {company.verified
                  ? copy.verifiedCompanyKicker
                  : copy.unverifiedCompanyKicker}
              </p>

              <div className="row" style={{ gap: 16 }}>
                <CompanyLogo
                  name={compName}
                  logoUrl={company.logo_url || company.logo}
                  size={56}
                  label={compName}
                />
                <h1>{compName}</h1>
              </div>

              <p>
                {company.tagline ||
                  [company.industry, company.city || "Vietnam"]
                    .filter(Boolean)
                    .join(" · ")}
              </p>
            </div>

            <div className="row">
              {company.verified ? (
                <span className="chip chip--brand">{copy.verifiedBadge}</span>
              ) : null}
              {company.website ? (
                <a
                  className="button button--secondary"
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {company.website.replace(/^https?:\/\//, "")}
                </a>
              ) : null}
            </div>
          </header>

          <div style={{ marginTop: "32px" }}>
            <div
              className="tabs"
              role="tablist"
              aria-label={copy.aboutCompanyLabel}
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="tab-panel" role="tabpanel">
              {activeTab === "about" && (
                <div className="stack">
                  <p className="editorial-body">
                    {company.about ||
                      (isVi
                        ? `${compName} là doanh nghiệp hoạt động trong lĩnh vực ${
                            company.industry || "công nghệ"
                          } tại ${company.city || "Việt Nam"}.`
                        : `${compName} operates in ${
                            company.industry || "technology"
                          } in ${company.city || "Vietnam"}.`)}
                  </p>

                  <dl className="kv">
                    <dt>{copy.industryLabel}</dt>
                    <dd>{company.industry || "Technology"}</dd>

                    {(company.company_size || company.size) && (
                      <>
                        <dt>{t(lang, "Company Size")}</dt>
                        <dd>{company.company_size || company.size}</dd>
                      </>
                    )}

                    <dt>{copy.locationLabel}</dt>
                    <dd>
                      {company.address ||
                        [company.city, company.country]
                          .filter(Boolean)
                          .join(", ") ||
                        "Vietnam"}
                    </dd>

                    {company.workplace_model && (
                      <>
                        <dt>{copy.workModeLabel}</dt>
                        <dd>{company.workplace_model}</dd>
                      </>
                    )}

                    {company.working_hours && (
                      <>
                        <dt>{t(lang, "Working Hours")}</dt>
                        <dd>{company.working_hours}</dd>
                      </>
                    )}

                    {company.founded_year && (
                      <>
                        <dt>{t(lang, "Founded")}</dt>
                        <dd>{company.founded_year}</dd>
                      </>
                    )}
                  </dl>
                </div>
              )}

              {activeTab === "culture" && (
                <ul className="stack-sm editorial-body">
                  {cultureValues.map((val, idx) => (
                    <li key={idx}>
                      <strong>{val.title}:</strong> {val.description}
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === "benefits" && (
                <ul
                  className="stack-sm editorial-body"
                  style={{ listStyle: "disc", paddingLeft: 22 }}
                >
                  {perksList.map((perk, idx) => (
                    <li key={idx}>{perk}</li>
                  ))}
                </ul>
              )}

              {activeTab === "contact" && (
                <dl className="kv">
                  <dt>{t(lang, "Headquarters")}</dt>
                  <dd>
                    {company.address ||
                      `${company.city || "Ho Chi Minh City"}, ${
                        company.country || "Vietnam"
                      }`}
                  </dd>

                  {company.legal_name && (
                    <>
                      <dt>{t(lang, "Legal Registered Entity")}</dt>
                      <dd>{company.legal_name}</dd>
                    </>
                  )}

                  {company.website && (
                    <>
                      <dt>Website</dt>
                      <dd>
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-link"
                        >
                          {company.website}
                        </a>
                      </dd>
                    </>
                  )}

                  {(company.contact_email || company.email) && (
                    <>
                      <dt>Email</dt>
                      <dd>{company.contact_email || company.email}</dd>
                    </>
                  )}

                  {(company.contact_phone || company.phone) && (
                    <>
                      <dt>{t(lang, "Phone")}</dt>
                      <dd>{company.contact_phone || company.phone}</dd>
                    </>
                  )}
                </dl>
              )}
            </div>
          </div>

          <section
            className="company-openings"
            aria-labelledby="company-openings"
          >
            <h2 id="company-openings" className="section-title">
              {copy.openPositionsHeading} ({openJobs.length})
            </h2>
            {openJobs.length === 0 ? (
              <p className="muted">{copy.noOpenPositionsCompany}</p>
            ) : (
              <JobLedger jobs={openJobs} lang={lang} />
            )}
          </section>
        </div>
      </main>
      <Footer lang={lang} setLang={setLang} app="seeker" />
    </>
  );
}
