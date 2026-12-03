"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { fetchActiveBanners, trackBannerClick } from "../../lib/api/bannerApi";
import { EMPLOYER_URL } from "../../lib/api/client";
import CompanyLogo from "../../components/editorial/CompanyLogo";
import { EDITORIAL_COPY, getLangCode, isVietnamese } from "../../components/editorial/copy";
import { ExternalIcon } from "../../components/editorial/EditorialIcons";

function BannerCard({ banner, index, lang, copy }) {
  const isVi = isVietnamese(lang);
  const slotClass = `slot slot--paid-${(index % 3) + 1}`;

  if (banner._isHouse) {
    const isExternal = Boolean(banner.external);
    const href = isExternal ? EMPLOYER_URL : banner.href || "/jobs";
    const CardInner = (
      <>
        <span className="slot__label">{banner.label || copy.fromPlatform}</span>
        {index === 0 ? (
          <img
            src="/brand/lockup-horizontal.svg"
            alt="LàmViệc360"
            width={158}
            height={36}
          />
        ) : null}
        <h3 className="slot__title">{banner.headline}</h3>
        <p>{banner.text}</p>
        <span className="slot__action">
          {banner.link}
          {isExternal ? (
            <>
              <ExternalIcon />
              <span className="visually-hidden">{copy.opensNewTab}</span>
            </>
          ) : (
            <span aria-hidden="true">→</span>
          )}
        </span>
      </>
    );

    return (
      <article className={slotClass}>
        {isExternal ? (
          <a
            className="slot__creative"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {CardInner}
          </a>
        ) : (
          <Link className="slot__creative" href={href}>
            {CardInner}
          </Link>
        )}
      </article>
    );
  }

  const headline = isVi
    ? banner.headline || banner.headline_en || banner.title
    : banner.headline_en || banner.headline || banner.title;
  const description = isVi
    ? banner.description || banner.description_en
    : banner.description_en || banner.description;
  const ctaLabel = isVi
    ? banner.cta_label || banner.cta_label_en || "Khám phá ngay"
    : banner.cta_label_en || banner.cta_label || "Explore now";
  const targetUrl = banner.cta_url || "/jobs";
  const isExternal =
    banner.open_in_new_tab ||
    targetUrl.startsWith("http://") ||
    targetUrl.startsWith("https://");
  const sponsorName = banner.company_name || banner.sponsor_name || "";

  const handleClick = () => {
    if (banner.id) trackBannerClick(banner.id);
  };

  const inner = (
    <>
      <span className="slot__label">
        {banner.badge_text || copy.advertisement}
      </span>
      {sponsorName ? (
        <CompanyLogo
          name={sponsorName}
          logoUrl={banner.logo_url}
          size={40}
          label={sponsorName}
        />
      ) : null}
      <h3 className="slot__title">{headline}</h3>
      {description ? <p>{description}</p> : null}
      <span className="slot__action">
        {ctaLabel}
        {isExternal ? (
          <>
            <ExternalIcon />
            <span className="visually-hidden">{copy.opensNewTab}</span>
          </>
        ) : (
          <span aria-hidden="true">→</span>
        )}
      </span>
    </>
  );

  return (
    <article className={slotClass}>
      {isExternal ? (
        <a
          className="slot__creative"
          href={targetUrl}
          target="_blank"
          rel="sponsored noopener noreferrer"
          onClick={handleClick}
        >
          {inner}
        </a>
      ) : (
        <Link className="slot__creative" href={targetUrl} onClick={handleClick}>
          {inner}
        </Link>
      )}
    </article>
  );
}

export function Advertisements({ lang = "EN" }) {
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  const [liveBanners, setLiveBanners] = useState([]);

  useEffect(() => {
    let mounted = true;
    async function loadBanners() {
      const [featured, hero] = await Promise.all([
        fetchActiveBanners("LANDING_FEATURED"),
        fetchActiveBanners("LANDING_HERO"),
      ]);
      if (!mounted) return;
      const merged = [...(featured || []), ...(hero || [])];
      const seen = new Set();
      const unique = merged.filter((b) => {
        if (!b || seen.has(b.id)) return false;
        seen.add(b.id);
        return true;
      });
      setLiveBanners(unique.slice(0, 3));
    }
    loadBanners();
    return () => {
      mounted = false;
    };
  }, []);

  const cards = [...liveBanners];
  let fallbackIdx = 0;
  while (cards.length < 3 && fallbackIdx < copy.houseCards.length) {
    cards.push({
      _isHouse: true,
      id: `house-${fallbackIdx}`,
      ...copy.houseCards[fallbackIdx],
    });
    fallbackIdx += 1;
  }

  return (
    <section className="container advertisements" aria-labelledby="ads-heading">
      <h2 className="section-title" id="ads-heading">
        {copy.adsHeading}
      </h2>
      <div className="advertisements__grid">
        {cards.map((banner, index) => (
          <BannerCard
            key={banner.id || index}
            banner={banner}
            index={index}
            lang={lang}
            copy={copy}
          />
        ))}
      </div>
    </section>
  );
}

export function PlatformTools({ lang = "EN" }) {
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  return (
    <section
      className="container platform-tools"
      aria-labelledby="platform-heading"
    >
      <h2 className="section-title" id="platform-heading">
        {copy.platformHeading}
      </h2>
      <div className="platform-tools__grid">
        {copy.platformTools.map((tool, index) => (
          <article
            key={tool.title}
            className={`slot slot--platform-${index + 1}`}
          >
            {tool.external ? (
              <a
                className="tool-link"
                href={EMPLOYER_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="slot__label">{tool.label}</span>
                <h3>{tool.title}</h3>
                <span className="tool-link__arrow" aria-hidden="true">
                  →
                </span>
              </a>
            ) : (
              <Link className="tool-link" href={tool.href || "/jobs"}>
                <span className="slot__label">{tool.label}</span>
                <h3>{tool.title}</h3>
                <span className="tool-link__arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
