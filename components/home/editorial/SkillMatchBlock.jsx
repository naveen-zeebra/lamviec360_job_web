"use client";

import Link from "next/link";
import Icon from "../../ds/Icon";
import { computeSkillMatch, isVietnamese } from "./copy";

/**
 * Shows required skills for guests with a login prompt, or compares the
 * signed-in seeker's profile skills against the role's requirements.
 */
export default function SkillMatchBlock({
  lang = "EN",
  required = [],
  profileSkills = [],
  loggedIn = false,
  loginHref = "/login",
  profileHref = "/settings",
}) {
  const isVi = isVietnamese(lang);
  const cleanRequired = (required || []).filter(Boolean);
  if (cleanRequired.length === 0) return null;

  if (!loggedIn) {
    return (
      <section className="match" aria-labelledby="match-title">
        <h2 id="match-title" className="match__title">
          {isVi ? "Kỹ năng vị trí này cần" : "Skills this role asks for"}
        </h2>
        <ul className="match__chips">
          {cleanRequired.map((skill) => (
            <li key={skill} className="match__chip">
              {skill}
            </li>
          ))}
        </ul>
        <p className="match__prompt">
          {isVi
            ? "Đăng nhập để so sánh với kỹ năng trên hồ sơ của bạn."
            : "Log in to compare them with the skills on your profile."}{" "}
          <Link className="text-link" href={loginHref}>
            {isVi ? "Đăng nhập" : "Log in"}
          </Link>
        </p>
      </section>
    );
  }

  const match = computeSkillMatch(cleanRequired, profileSkills);
  if (!match) return null;

  return (
    <section className="match" aria-labelledby="match-title">
      <div className="match__head">
        <h2 id="match-title" className="match__title">
          {isVi
            ? "Mức độ phù hợp với hồ sơ của bạn"
            : "How your profile matches"}
        </h2>
        <p className="match__score">
          {match.matched.length > 0 ? (
            <span className="match__percent">{match.percent}%</span>
          ) : null}
          <span>
            {isVi
              ? `${match.matched.length} trên ${cleanRequired.length} kỹ năng`
              : `${match.matched.length} of ${cleanRequired.length} skills`}
          </span>
        </p>
      </div>

      <div className="match__groups">
        <div>
          <h3 className="match__group">
            {isVi ? "Đã có trên hồ sơ" : "On your profile"}
          </h3>
          {match.matched.length === 0 ? (
            <p className="small muted">
              {isVi ? "Chưa có kỹ năng nào khớp." : "No skills match yet."}
            </p>
          ) : (
            <ul className="match__list">
              {match.matched.map((skill) => (
                <li key={skill}>
                  <Icon name="check" size={16} className="match__yes" />
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="match__group">
            {isVi ? "Chưa có trên hồ sơ" : "Not on your profile yet"}
          </h3>
          {match.missing.length === 0 ? (
            <p className="small muted">
              {isVi
                ? "Bạn đã có đủ kỹ năng được yêu cầu."
                : "You have every skill listed."}
            </p>
          ) : (
            <ul className="match__list">
              {match.missing.map((skill) => (
                <li key={skill}>
                  <Icon name="plus" size={16} className="match__no" />
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {match.missing.length > 0 ? (
        <Link className="text-link" href={profileHref}>
          {isVi ? "Thêm kỹ năng vào hồ sơ" : "Add skills to your profile"}
        </Link>
      ) : null}
    </section>
  );
}
