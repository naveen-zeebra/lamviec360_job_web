"use client";

import { useState, useEffect, useMemo } from "react";
import { useLang } from "../utils/lang";
import { Header, Footer } from "../components/container";
import HeroEditorial from "./_home/HeroEditorial";
import LeadFeature from "./_home/LeadFeature";
import HiringStrip from "./_home/HiringStrip";
import JobLedgerSection from "./_home/JobLedgerSection";
import EmployerSlider from "./_home/EmployerSlider";
import { Advertisements, PlatformTools } from "./_home/CommercialSection";
import MonthlyEventsSection from "./_home/MonthlyEventsSection";
import EmployerPanel from "./_home/EmployerPanel";
import HomeTopBar from "./_home/HomeTopBar";
import { EDITORIAL_COPY, getLangCode, isVietnamese } from "../components/editorial/copy";
import { EMPLOYER_URL } from "../lib/api/client";
import { fetchPublicCompanies, fetchPublicJobs } from "../lib/api/publicApi";
import { fetchActiveHomeBanner, fetchActiveTopbar, fetchEmployerPanel, fetchHomeGuides } from "../lib/api/cmsApi";
import { offerGuideFallback } from "../components/guides/offerGuideFallback";
import "./landing-editorial.css";

function buildCompaniesAndSlides(jobsData, companiesData, isVi) {
  const companyMap = new Map();

  (companiesData || []).forEach((c) => {
    if (!c) return;
    const key = String(c.id || c.company_name || c.name);
    companyMap.set(key, {
      id: c.id || key,
      name: c.company_name || c.name || "Company",
      company_name: c.company_name || c.name || "Company",
      logo_url: c.logo_url || "",
      verified: c.verified !== false,
      industry: c.industry || "Technology",
      location: c.city || c.location || "Vietnam",
      openJobs: 0,
      latestJobs: [],
    });
  });

  (jobsData || []).forEach((job) => {
    if (!job || job.isLive === false) return;
    const companyName =
      typeof job.company === "string"
        ? job.company
        : job.company_name || job.company?.company_name;
    if (!companyName) return;

    const compId = String(
      job.companyObj?.id || job.company?.id || job.company_id || companyName
    );
    const existing =
      companyMap.get(compId) ||
      Array.from(companyMap.values()).find(
        (c) => c.name.toLowerCase() === companyName.toLowerCase()
      );

    if (existing) {
      existing.openJobs += 1;
      if (!existing.logo_url && (job.company_logo || job.companyObj?.logo_url)) {
        existing.logo_url = job.company_logo || job.companyObj?.logo_url;
      }
      existing.latestJobs.push(job);
    } else {
      companyMap.set(compId, {
        id: compId,
        name: companyName,
        company_name: companyName,
        logo_url: job.company_logo || job.companyObj?.logo_url || "",
        verified:
          job.company?.verification_status === "verified" ||
          job.verified !== false,
        industry: job.industry || job.company?.industry || "Technology",
        location: job.location || "Vietnam",
        openJobs: 1,
        latestJobs: [job],
      });
    }
  });

  const companies = Array.from(companyMap.values());
  const slides = companies
    .filter((c) => c.verified !== false && c.openJobs > 0)
    .map((c) => ({
      company: c,
      openings: c.openJobs,
      titles: c.latestJobs
        .slice(0, 3)
        .map((j) => (isVi ? j.titleVi || j.title : j.title)),
    }));

  return { companies, slides };
}

export default function HomeClient() {
  const [lang, setLang] = useLang();
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];

  const [jobs, setJobs] = useState([]);
  const [apiCompanies, setApiCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  // Super Admin → CMS content. Empty/null means "use the static copy".
  const [topbarItems, setTopbarItems] = useState([]);
  const [homeBanner, setHomeBanner] = useState(null);
  // Guides chosen for the home page ([] = section hidden); the built-in offer guide if the API is unreachable.
  const [homeGuides, setHomeGuides] = useState([]);
  // "For employers" panel from Super Admin (null = built-in copy).
  const [employerPanel, setEmployerPanel] = useState(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchActiveTopbar(), fetchActiveHomeBanner(), fetchHomeGuides(), fetchEmployerPanel()]).then(
      ([items, banner, guides, employer]) => {
        if (!mounted) return;
        setTopbarItems(items);
        setHomeBanner(banner);
        setHomeGuides(guides === undefined ? [offerGuideFallback()] : guides);
        setEmployerPanel(employer);
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      setLoading(true);
      try {
        const [jobsResult, companiesResult] = await Promise.allSettled([
          fetchPublicJobs(),
          fetchPublicCompanies(),
        ]);
        if (!mounted) return;
        if (jobsResult.status === "fulfilled" && Array.isArray(jobsResult.value)) {
          setJobs(jobsResult.value);
        }
        if (
          companiesResult.status === "fulfilled" &&
          Array.isArray(companiesResult.value)
        ) {
          setApiCompanies(companiesResult.value);
        }
      } catch (err) {
        console.warn("Failed to load landing data:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, []);

  const { companies, slides } = useMemo(
    () => buildCompaniesAndSlides(jobs, apiCompanies, isVi),
    [jobs, apiCompanies, isVi]
  );

  const now = new Date();
  const currentMonth = {
    year: now.getUTCFullYear(),
    month: now.getUTCMonth() + 1,
  };

  return (
    <div className="lv-editorial-landing">
      <a className="skip-link" href="#main">
        {copy.skipToContent}
      </a>

      <HomeTopBar
        items={topbarItems}
        isVi={isVi}
        fallback={{ href: EMPLOYER_URL, label: copy.advertisement, action: copy.postJob }}
      />

      <div className="landing-nav">
        <Header
          lang={lang}
          setLang={setLang}
          app="seeker"
          editorial
          trackHero
        />
      </div>

      <main id="main" className="public-content landing-content" tabIndex={-1}>
        <HeroEditorial lang={lang} month={currentMonth} banner={homeBanner} />
        <LeadFeature lang={lang} guides={homeGuides} />
        <HiringStrip lang={lang} companies={companies} />
        <JobLedgerSection lang={lang} jobs={jobs} loading={loading} />
        <EmployerSlider lang={lang} slides={slides} />
        {/* <Advertisements lang={lang} /> */}
        {/* <PlatformTools lang={lang} /> */}
        <MonthlyEventsSection lang={lang} />
        <EmployerPanel lang={lang} panel={employerPanel} />
      </main>

      <Footer lang={lang} setLang={setLang} app="seeker" editorial />
    </div>
  );
}
