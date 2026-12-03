"use client";

import { useState } from "react";
import { monogramOf } from "./copy";

/**
 * Displays a company logo with automatic monogram fallback when no logo exists
 * or the remote image fails to load.
 */
export default function CompanyLogo({
  name,
  logoUrl,
  size = 32,
  label,
  decorative = false,
}) {
  const [imgError, setImgError] = useState(false);

  if (logoUrl && !imgError) {
    return (
      <span
        className="company-logo"
        style={{ width: size, height: size }}
        {...(decorative ? { "aria-hidden": true } : {})}
      >
        <img
          src={logoUrl}
          alt={decorative ? "" : label || `${name} logo`}
          width={size}
          height={size}
          onError={() => setImgError(true)}
        />
      </span>
    );
  }

  return (
    <span
      className="company-logo"
      style={{
        width: size,
        height: size,
        fontSize: size <= 32 ? 12 : 16,
      }}
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": label || `${name} logo` })}
    >
      {monogramOf(name)}
    </span>
  );
}
