"use client";

import { useEffect, useState } from "react";
import { pickLang } from "../../lib/api/cmsApi";

const ROTATE_MS = 6000;

function isExternal(url) {
  return /^https?:\/\//i.test(url || "");
}

/**
 * Advertisement strip above the home header.
 * `items` are live CMS messages; when empty the static default (`fallback`) is shown.
 */
export default function HomeTopBar({ items, isVi, fallback }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const count = items?.length || 0;

  useEffect(() => {
    if (count < 2 || paused || reduceMotion) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => clearInterval(id);
  }, [count, paused, reduceMotion]);

  if (!count) {
    return (
      <div className="landing-promo">
        <a className="landing-promo__link" href={fallback.href} target="_blank" rel="noopener noreferrer">
          <span className="landing-promo__label">{fallback.label}</span>
          <span className="landing-promo__action">
            {fallback.action} <span aria-hidden="true">→</span>
          </span>
        </a>
      </div>
    );
  }

  const current = index % count;
  const item = items[current];
  const message = pickLang(item, "message", isVi);
  const linkLabel = pickLang(item, "link_label", isVi) || (isVi ? "Xem ngay" : "Learn more");
  const external = isExternal(item.link_url);

  const content = (
    <>
      <span className="landing-promo__label landing-promo__label--cms">{message}</span>
      {item.link_url && (
        <span className="landing-promo__action">
          {linkLabel} <span aria-hidden="true">→</span>
        </span>
      )}
    </>
  );

  return (
    <div
      className="landing-promo"
      role="region"
      aria-roledescription={isVi ? "thông báo xoay vòng" : "rotating announcement"}
      aria-label={isVi ? "Thông báo" : "Announcements"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div key={item.id} className="landing-promo__slide" aria-live={paused ? "polite" : "off"}>
        {item.link_url ? (
          <a
            className="landing-promo__link"
            href={item.link_url}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {content}
          </a>
        ) : (
          <p className="landing-promo__link landing-promo__link--static">{content}</p>
        )}
      </div>
      {count > 1 && (
        <div className="landing-promo__dots" aria-hidden="true">
          {items.map((it, i) => (
            <span key={it.id} className={i === current ? "is-active" : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}
