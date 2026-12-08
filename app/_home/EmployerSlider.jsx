"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import CompanyLogo from "../../components/editorial/CompanyLogo";
import { EDITORIAL_COPY, fillTemplate, getLangCode } from "../../components/editorial/copy";
import { ChevronIcon, PauseIcon, PlayIcon } from "../../components/editorial/EditorialIcons";

const AUTO_ADVANCE_MS = 5000;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(notify) {
  if (typeof window === "undefined") return () => { };
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(REDUCED_MOTION).matches;
}

export default function EmployerSlider({ lang = "EN", slides = [] }) {
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  const track = useRef(null);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    prefersReducedMotion,
    () => false
  );
  const [choice, setChoice] = useState(null);
  const paused = choice ?? reducedMotion;
  const [interacting, setInteracting] = useState(false);
  const [range, setRange] = useState({
    from: 1,
    to: Math.min(4, slides.length),
    atStart: true,
    atEnd: slides.length <= 4,
  });

  const measure = useCallback(() => {
    const element = track.current;
    const first = element?.firstElementChild;
    if (!element || !first || slides.length === 0) return;
    const width = first.getBoundingClientRect().width;
    if (width <= 0) return;
    const step = width + (parseFloat(getComputedStyle(first).marginRight) || 0);
    const from = Math.min(slides.length, Math.round(element.scrollLeft / step) + 1);
    const visible = Math.max(
      1,
      Math.floor((element.clientWidth + step - width + 1) / step)
    );
    const atStart = element.scrollLeft <= 1;
    const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
    setRange({
      from,
      to: Math.min(slides.length, atEnd ? slides.length : from + visible - 1),
      atStart,
      atEnd,
    });
  }, [slides.length]);

  const move = useCallback((direction) => {
    const element = track.current;
    const first = element?.firstElementChild;
    if (!element || !first) return;
    const width = first.getBoundingClientRect().width;
    const step = width + (parseFloat(getComputedStyle(first).marginRight) || 0);
    element.scrollBy({
      left: direction * step,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    measure();
    const element = track.current;
    window.addEventListener("resize", measure);
    element?.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      element?.removeEventListener("scroll", measure);
    };
  }, [measure]);

  useEffect(() => {
    if (paused || interacting || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      const element = track.current;
      if (!element) return;
      const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
      if (atEnd) {
        element.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        move(1);
      }
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [paused, interacting, move, slides.length]);

  if (slides.length === 0) return null;

  return (
    <section className="employers" aria-labelledby="employers-heading">
      <div className="container">
        <p className="kicker">{copy.employersSliderKicker}</p>
        <div className="section-head">
          <div className="section-head__title">
            <h2 id="employers-heading" className="section-title">
              {copy.employersHeading}
            </h2>
          </div>

          <div className="slider-controls">
            <span className="slider-count" aria-live="polite">
              {fillTemplate(copy.showing, {
                from: range.from,
                to: range.to,
                total: slides.length,
              })}
            </span>
            <button
              type="button"
              className="icon-button"
              aria-label={paused ? copy.play : copy.pause}
              aria-pressed={paused}
              onClick={() => setChoice(!paused)}
            >
              {paused ? <PlayIcon /> : <PauseIcon />}
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label={copy.previous}
              disabled={range.atStart}
              onClick={() => move(-1)}
            >
              <ChevronIcon direction="left" />
            </button>
            <button
              type="button"
              className="icon-button icon-button--primary"
              aria-label={copy.next}
              disabled={range.atEnd}
              onClick={() => move(1)}
            >
              <ChevronIcon direction="right" />
            </button>
          </div>
        </div>

        <div
          className="slider"
          onMouseEnter={() => setInteracting(true)}
          onMouseLeave={() => setInteracting(false)}
          onFocus={() => setInteracting(true)}
          onBlur={() => setInteracting(false)}
        >
          <div
            ref={track}
            className="slider__track"
            role="group"
            aria-roledescription={copy.carousel}
            aria-label={copy.employersHeading}
            tabIndex={0}
            onKeyDown={(event) => {
              if (
                event.target !== event.currentTarget ||
                (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
              ) {
                return;
              }
              event.preventDefault();
              move(event.key === "ArrowRight" ? 1 : -1);
            }}
          >
            {slides.map((slide, index) => {
              const companyName = slide.company.name || slide.company.company_name;
              const companyHref = `/companies/${encodeURIComponent(
                slide.company.id || companyName
              )}`;
              return (
                <article
                  key={slide.company.id || companyName}
                  className="slide"
                  aria-label={`${index + 1} / ${slides.length}`}
                >
                  <div className="slide__head">
                    <CompanyLogo
                      name={companyName}
                      logoUrl={slide.company.logo_url}
                      size={48}
                      label={fillTemplate(copy.companyLogo, { name: companyName })}
                    />
                    <h3 className="slide__name">{companyName}</h3>
                  </div>
                  <p className="slide__count">
                    {slide.openings === 1
                      ? copy.openingOne
                      : fillTemplate(copy.openings, { n: slide.openings })}
                  </p>
                  <p className="slide__titles">
                    {slide.titles.map((title, titleIndex) => (
                      <span key={`${title}-${titleIndex}`}>
                        {titleIndex > 0 ? <br /> : null}
                        {title}
                      </span>
                    ))}
                  </p>
                  <Link className="text-link" href={companyHref}>
                    {copy.viewCompany}
                  </Link>
                </article>
              );
            })}
          </div>
        </div>

        <p className="slider-hint">{copy.swipeHint}</p>
        <p className="slider-note ">
          {/* {copy.employersPolicy}{" "} */}
          <Link className="text-link" href="/companies">
            {copy.employersAll}
          </Link>
        </p>
      </div>
    </section>
  );
}
