"use client";

import { useState, useEffect } from "react";
import {
  fetchActiveHomepageEvents,
  trackHomepageEventClick,
} from "../../lib/api/eventsApi";
import EventDetailsModal from "./EventDetailsModal";
import { EDITORIAL_COPY, getLangCode, isVietnamese } from "../../components/editorial/copy";
import { ExternalIcon } from "../../components/editorial/EditorialIcons";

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

// Fallback events matching the editorial programme design when no live events exist
const DEFAULT_EVENTS = [
  {
    id: 901,
    day: "12",
    month: "Nov",
    category: "Seminar",
    category_vi: "Hội thảo",
    title: "Career guidance seminar 2026",
    title_vi: "Hội thảo định hướng nghề nghiệp 2026",
    organizer: "Câu lạc bộ Nhân sự Sông Hồng",
    location: "Hanoi",
    location_vi: "Hà Nội",
    description:
      "Hội thảo định hướng nghề nghiệp và chiến lược phát triển sự nghiệp cùng chuyên gia nhân sự hàng đầu.",
    description_en:
      "Career guidance seminar and career development strategies with leading HR experts.",
    cta_url: "https://example.com/events/career-guidance-seminar-2026",
    open_in_new_tab: true,
  },
  {
    id: 902,
    day: "18",
    month: "Nov",
    category: "Webinar",
    category_vi: "Webinar",
    title: "Preparing for interviews in English",
    title_vi: "Chuẩn bị phỏng vấn bằng tiếng Anh",
    organizer: "Mạng lưới Nghề nghiệp Cửu Long",
    location: "Online",
    location_vi: "Trực tuyến",
    description:
      "Hội thảo trực tuyến hướng dẫn cách trả lời phỏng vấn chuyên nghiệp bằng tiếng Anh.",
    description_en:
      "Online webinar on effective strategies and answering techniques for English job interviews.",
    cta_url: "https://example.com/events/interview-in-english",
    open_in_new_tab: true,
  },
  {
    id: 903,
    day: "22",
    month: "Nov",
    category: "Exhibition",
    category_vi: "Triển lãm",
    title: "Da Nang job fair",
    title_vi: "Ngày hội việc làm Đà Nẵng",
    organizer: "Hiệp hội Doanh nghiệp Miền Trung",
    location: "Da Nang",
    location_vi: "Đà Nẵng",
    description:
      "Ngày hội việc làm quy tụ các doanh nghiệp công nghệ, dịch vụ và sản xuất tại Miền Trung.",
    description_en:
      "Regional job fair bringing together top employers across technology, services, and manufacturing.",
    cta_url: "https://example.com/events/da-nang-job-fair",
    open_in_new_tab: true,
  },
  {
    id: 904,
    day: "27",
    month: "Nov",
    category: "Seminar",
    category_vi: "Hội thảo",
    title: "Hiring Gen Z: what to know",
    title_vi: "Tuyển dụng Gen Z: những điều cần biết",
    organizer: "Diễn đàn Nhân sự Gia Định",
    location: "Ho Chi Minh City",
    location_vi: "Hồ Chí Minh",
    description:
      "Chia sẻ kinh nghiệm thu hút, tuyển dụng và gắn kết thế hệ nhân sự trẻ Gen Z tại doanh nghiệp.",
    description_en:
      "Insightful seminar on recruiting, onboarding, and engaging the Gen Z workforce.",
    cta_url: "https://example.com/events/hiring-gen-z",
    open_in_new_tab: true,
  },
];

export default function MonthlyEventsSection({ lang = "VN" }) {
  const isVi = isVietnamese(lang);
  const copy = EDITORIAL_COPY[getLangCode(lang)];
  const [events, setEvents] = useState(DEFAULT_EVENTS);
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadEvents() {
      try {
        const data = await fetchActiveHomepageEvents({ throwOnError: true });
        if (mounted && Array.isArray(data)) {
          setEvents(data);
        }
      } catch (err) {
        console.warn("Failed to load monthly events, falling back to default sample events:", err);
      }
    }

    loadEvents();
    return () => {
      mounted = false;
    };
  }, []);

  const parseDate = (event) => {
    if (event.day && event.month) {
      return {
        day: Number(event.day),
        month: isVi ? `Th${event.event_date ? new Date(event.event_date).getUTCMonth() + 1 : 11}` : event.month,
        dateTime: event.event_date || undefined,
      };
    }
    if (event.event_date) {
      const d = new Date(event.event_date);
      if (!Number.isNaN(d.getTime())) {
        return {
          day: d.getUTCDate(),
          month: isVi
            ? `Th${d.getUTCMonth() + 1}`
            : d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
          dateTime: event.event_date.slice(0, 10),
        };
      }
    }
    return { day: 12, month: isVi ? "Th11" : "Nov", dateTime: undefined };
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

  const now = new Date();
  const sampleDate = events[0]?.event_date ? new Date(events[0].event_date) : null;
  const monthNum =
    sampleDate && !Number.isNaN(sampleDate.getTime())
      ? sampleDate.getUTCMonth() + 1
      : events.length === 0
        ? now.getUTCMonth() + 1
        : 11;
  const yearNum =
    sampleDate && !Number.isNaN(sampleDate.getTime())
      ? sampleDate.getUTCFullYear()
      : events.length === 0
        ? now.getUTCFullYear()
        : 2026;

  const visibleEvents = events.slice(0, 4);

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

          {visibleEvents.length === 0 ? (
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
                          aria-hidden="true"
                        >
                          <img
                            src={style.photo}
                            alt=""
                            width={style.width}
                            height={style.height}
                            style={{ objectPosition: style.position }}
                          />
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
              <p className="container events__note">{copy.eventsNote}</p>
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
