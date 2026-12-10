import { apiRequest, API_BASE_URL } from "./client.js";

/**
 * Landing CMS (Super Admin → CMS). Every call fails soft: callers fall back to the static copy.
 */

/** Live home top bar items, already ordered. */
export async function fetchActiveTopbar() {
  try {
    const res = await apiRequest("/cms/topbar/active", { method: "GET" });
    return Array.isArray(res?.data) ? res.data : [];
  } catch (err) {
    console.warn("Failed to fetch home top bar:", err?.message || err);
    return [];
  }
}

/** The home banner content set in Super Admin, or null (show the default hero). */
export async function fetchActiveHomeBanner() {
  try {
    const res = await apiRequest("/cms/home-banner/active", { method: "GET" });
    return res?.data || null;
  } catch (err) {
    console.warn("Failed to fetch home banner:", err?.message || err);
    return null;
  }
}

/** The home "For employers" panel set in Super Admin, or null (show the built-in panel). */
export async function fetchEmployerPanel() {
  try {
    const res = await apiRequest("/cms/employer-panel/active", { method: "GET" });
    return res?.data || null;
  } catch (err) {
    console.warn("Failed to fetch employer panel:", err?.message || err);
    return null;
  }
}

/**
 * Policy page data for server components: { current, selected, versions } or null.
 * Uses plain fetch so it runs on the server; revalidates every 5 minutes.
 * @param {"privacy"|"terms"} slug
 * @param {string|number|undefined} versionId earlier version to show
 */
export async function fetchPolicy(slug, versionId) {
  const qs = versionId ? `?v=${encodeURIComponent(versionId)}` : "";
  try {
    const res = await fetch(`${API_BASE_URL}/cms/policies/${slug}${qs}`, {
      next: { revalidate: 300 },
      headers: { Accept: "application/json" },
    });
    if (res.status === 404) return { notFound: true };
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch (err) {
    console.warn(`Failed to fetch ${slug} policy:`, err?.message || err);
    return null;
  }
}

/**
 * Home page guides, in order (the first is the large card). The API already applies the admin's
 * layout: one guide (SINGLE) or a list (LIST). Returns [] when none are set, or undefined when the
 * API could not be reached (the caller then shows the built-in offer guide).
 */
export async function fetchHomeGuides() {
  try {
    const res = await apiRequest("/cms/guides/home", { method: "GET" });
    return Array.isArray(res?.data?.guides) ? res.data.guides : [];
  } catch (err) {
    console.warn("Failed to fetch home page guides:", err?.message || err);
    return undefined;
  }
}

/** All published guides (cards, no body) for server components, or null when the API could not be reached. */
export async function fetchGuides() {
  try {
    const res = await fetch(`${API_BASE_URL}/cms/guides`, {
      next: { revalidate: 300 },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : null;
  } catch (err) {
    console.warn("Failed to fetch guides:", err?.message || err);
    return null;
  }
}

/**
 * A published guide for server components: the guide, { notFound: true } when it does not exist
 * or is unpublished, or null when the API could not be reached. Revalidates every 5 minutes.
 * @param {string} slug
 */
export async function fetchGuide(slug) {
  try {
    const res = await fetch(`${API_BASE_URL}/cms/guides/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
      headers: { Accept: "application/json" },
    });
    if (res.status === 404 || res.status === 422) return { notFound: true };
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || { notFound: true };
  } catch (err) {
    console.warn(`Failed to fetch guide ${slug}:`, err?.message || err);
    return null;
  }
}

/** URL for a CMS image. /uploads/* is proxied to the backend by next.config.mjs, so paths stay relative. */
export function cmsImageUrl(path) {
  if (!path) return null;
  if (/^https:\/\//i.test(path) || path.startsWith("/uploads/")) return path;
  return null;
}

/** Pick the VI or EN field, falling back to the other language. */
export function pickLang(item, field, isVi) {
  if (!item) return null;
  const vi = item[`${field}_vi`];
  const en = item[`${field}_en`];
  return (isVi ? vi || en : en || vi) || null;
}

/** Pick the VI or EN list field (e.g. facts), falling back to the other language. Null when both are empty. */
export function pickLangList(item, field, isVi) {
  if (!item) return null;
  const clean = (list) =>
    Array.isArray(list) ? list.filter((s) => typeof s === "string" && s.trim()) : [];
  const vi = clean(item[`${field}_vi`]);
  const en = clean(item[`${field}_en`]);
  const [first, second] = isVi ? [vi, en] : [en, vi];
  if (first.length) return first;
  return second.length ? second : null;
}
