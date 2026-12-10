"use client";

import { useState, useEffect } from "react";
import {
  fetchActiveHomepageEvents,
  trackHomepageEventClick,
} from "../../lib/api/eventsApi";
import EventDetailsModal from "./EventDetailsModal";
import { EDITORIAL_COPY, getLangCode, isVietnamese } from "../../components/editorial/copy";
import { ExternalIcon } from "../../components/editorial/EditorialIcons";
import { cmsImageUrl } from "../../lib/api/cmsApi";
import { isPastEvent, parseEventDate, vnDateKey, vnDateParts } from "../../lib/eventDates";

const CARD_STYLES = [
  {
    tone: "navy",
    shape: "arch",
    photo: "/images/hero-interview.webp",
    width: 1536,
    height: 1024,
    position: "78% 40%",
  },
  {
    tone: "clay",
    shape: "circle",
    photo: "/images/employer-team.webp",
    width: 1122,
    height: 1402,
    position: "60% 38%",
  },
  {
    tone: "navy",
    shape: "diamond",
    photo: "/images/hero-interview.webp",
    width: 1536,
    height: 1024,
    position: "20% 50%",
  },
  {
    tone: "clay",
    shape: "triangle",
    photo: "/images/employer-team.webp",
    width: 1122,
    height: 1402,
    position: "45% 70%",
  },
];

export default function MonthlyEventsSection({ lang = "VN" }) {
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  // null while loading. Only events from Super Admin → Homepage Events are shown; no sample events.
  const [events, setEvents] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadEvents() {
      try {
        const data = await fetchActiveHomepageEvents({ throwOnError: true });
        if (mounted) setEvents(Array.isArray(data) ? data : []);
      } catch (err) {
        console.warn("Failed to load monthly events:", err);
        if (mounted) setEvents([]);
      }
    }

    loadEvents();
    return () => {
      mounted = false;
    };
  }, []);

  const parseDate = (event) => {
    const d = parseEventDate(event.event_date);
    if (!d) return { day: "", month: "", dateTime: undefined };
    const { day, monthIndex, year } = vnDateParts(d);
    return {
      day,
      month: isVi
        ? `Th${monthIndex + 1}`
        : new Date(Date.UTC(year, monthIndex, 1)).toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      dateTime: vnDateKey(d),
    };
  };

  const getCategory = (event) => {
    if (isVi && event.category_vi) return event.category_vi;
    const rawCat = String(event.category || "").toLowerCase();
    const rawBadge = String(event.badge_text || "").trim();
    const isDefaultBadge =
      !rawBadge ||
      ["seminar", "webinar", "exhibition"].includes(rawBadge.toLowerCase());
    if (!isDefaultBadge) return rawBadge;
    if (rawCat === "seminar" || rawBadge.toLowerCase() === "seminar") {
      return isVi ? "Hội thảo" : "Seminar";
    }
    if (rawCat === "webinar" || rawBadge.toLowerCase() === "webinar") {
      return "Webinar";
    }
    if (rawCat === "exhibition" || rawBadge.toLowerCase() === "exhibition") {
      return isVi ? "Triển lãm" : "Exhibition";
    }
    return rawBadge || event.category || (isVi ? "Hội thảo" : "Seminar");
  };

  const getTitle = (event) => {
    if (isVi) return event.title_vi || event.title || event.headline || "";
    return event.title || event.title_vi || event.headline || "";
  };

  const getOrganizerLine = (event) => {
    const host = event.organizer || (isVi ? "Câu lạc bộ Nhân sự" : "HR Network");
    const loc = isVi
      ? event.location_vi || event.location_or_platform || event.location || ""
      : event.location_or_platform || event.location || "";
    return loc ? `${host} · ${loc}` : host;
  };

  const visibleEvents = (events || []).filter((event) => !isPastEvent(event)).slice(0, 4);

  // Heading month: the first event shown, or the current month in Vietnam when there are none.
  const heading = vnDateParts(parseEventDate(visibleEvents[0]?.event_date) || new Date());
  const monthNum = heading.monthIndex + 1;
  const yearNum = heading.year;

  return (
    <>
      <section className="events" aria-labelledby="events-heading">
        <div className="container events__inner">
          <div className="events__intro editorial-reveal">
            <p className="kicker">{copy.eventsKicker}</p>
            <h2 id="events-heading" className="events__title">
              {copy.eventsHeading(monthNum, yearNum)}
            </h2>
            <p className="events__subtitle">{copy.eventsSubtitle}</p>
          </div>

          {events === null ? null : visibleEvents.length === 0 ? (
            <p className="events__empty">{copy.eventsEmpty}</p>
          ) : (
            <>
              <ul className="events__grid">
                {visibleEvents.map((event, index) => {
                  const style = CARD_STYLES[index % CARD_STYLES.length];
                  const { day, month, dateTime } = parseDate(event);
                  const category = getCategory(event);
                  const title = getTitle(event);
                  const organizerLine = getOrganizerLine(event);
                  const rawCta = isVi
                    ? event.cta_label_vi || event.cta_label || copy.viewDetails
                    : event.cta_label || event.cta_label_vi || copy.viewDetails;
                  const cleanCta = String(rawCta || copy.viewDetails).replace(/\s*[→↗]$/, "");
                  const ctaText = `${cleanCta} →`;
                  // Photo uploaded in Super Admin, else the slot's built-in photo.
                  const uploaded = cmsImageUrl(event.image_path);
                  const photoAlt = uploaded
                    ? (isVi ? event.image_alt_vi || event.image_alt : event.image_alt || event.image_alt_vi) || ""
                    : "";

                  return (
                    <li
                      key={event.id || index}
                      className={`event event--${style.tone} editorial-reveal`}
                    >
                      <div className="event__panel">
                        <time className="event__date" dateTime={dateTime}>
                          <span className="event__day">{day}</span>
                          <span className="event__month">{month}</span>
                        </time>
                        <span
                          className={`event__shape event__shape--${style.shape}`}
                          aria-hidden={photoAlt ? undefined : "true"}
                        >
                          {uploaded ? (
                            <img
                              src={uploaded}
                              alt={photoAlt}
                              loading="lazy"
                              decoding="async"
                              style={{ objectPosition: "50% 50%" }}
                            />
                          ) : (
                            <img
                              src={style.photo}
                              alt=""
                              width={style.width}
                              height={style.height}
                              style={{ objectPosition: style.position }}
                            />
                          )}
                        </span>
                      </div>

                      <div className="event__body">
                        <span className="event__type">{category}</span>
                        <h3 className="event__title">
                          {event.cta_url ? (
                            <a
                              href={event.cta_url}
                              target={event.open_in_new_tab !== false ? "_blank" : undefined}
                              rel={
                                event.open_in_new_tab !== false
                                  ? "noopener noreferrer"
                                  : undefined
                              }
                              onClick={() => {
                                if (event.id) trackHomepageEventClick(event.id);
                              }}
                            >
                              {title}{" "}
                              <ExternalIcon />
                              <span className="visually-hidden">
                                {" "}
                                {copy.opensNewTab}
                              </span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (event.id) trackHomepageEventClick(event.id);
                                setSelectedEvent(event);
                              }}
                            >
                              {title}
                            </button>
                          )}
                        </h3>
                        <p className="event__organizer">{organizerLine}</p>
                        <span className="event__cta" aria-hidden="true">
                          {ctaText}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </section>

      <EventDetailsModal
        event={selectedEvent}
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        lang={lang}
      />
    </>
  );
}
