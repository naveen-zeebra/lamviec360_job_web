"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Button, Input, Select, PhoneInput } from "../../../components/ds";
import Icon from "../../../components/ds/Icon";
import Stepper from "../../../components/ds/Stepper";
import Toast, { useToast } from "../../../components/ds/Toast";
import { useLang, t } from "../../../utils/lang";
import { getProfile, saveProfile, saveProfileLocally, saveResume, removeResume, computeCompleteness, getAuth, syncSeekerWithBackend, MAX_PROFILE_RESUMES, MAX_RESUME_ERROR, uploadAvatar, avatarPublicHref } from "../../../lib/seekerStore";
import CitizenshipIdInput from "../../../components/seeker/CitizenshipIdInput";
import SkillSelectorRedesigned from "../../../components/seeker/SkillSelectorRedesigned";
import AchievementsManager from "../../../components/seeker/AchievementsManager";
import { UPLOAD_CONFIG } from "../../../config/uploadConfig";
import { validateAvatarFile, validateResumeFile } from "../../../utils/fileValidation";
import { isValidRequiredPhone, validateExperienceList } from "../../../lib/validation/profileValidation";
import { useMasterData, DEFAULT_MASTER_DATA } from "../../../lib/masterData";

const STEP_LABELS = ["Personal", "Professional", "Education", "Experience", "Resume & Portfolio", "Completion"];
const EXPERIENCE_RANGES = ["Less than 1 year", "1-3 years", "3-5 years", "5-10 years", "10+ years"];
const INDUSTRIES = DEFAULT_MASTER_DATA.industries;
const WORK_MODES = ["Remote", "Hybrid", "On-site"];
const MAX_RESUME_MB = UPLOAD_CONFIG.RESUME.maxMb;

/** Generate a random avatar as a coloured SVG initials circle, returned as robust SVG data-URL */
function generateAvatarDataUrl(name = "?") {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((p) => p[0] || "")
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";
  const COLORS = ["#4f46e5", "#0891b2", "#059669", "#d97706", "#db2777", "#7c3aed", "#dc2626", "#0284c7"];
  const bg = COLORS[initials.charCodeAt(0) % COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <circle cx="64" cy="64" r="64" fill="${bg}"/>
    <text x="64" y="64" dy="0.35em" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="52" font-weight="700" fill="#ffffff">${initials}</text>
  </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

function emptyEducation() {
  return { degree: "", institution: "", year: "" };
}
function emptyExperience() {
  return { company: "", title: "", start: "", end: "", isCurrent: false, responsibilities: "" };
}

/** Wrapper: read File as base64 data-URL (always full, no size limit) */
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function fmtMonth(val) {
  if (!val || !val.includes("-")) return val;
  const parts = val.split("-");
  if (parts.length === 3) {
    const d = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    return d.toLocaleString("default", { day: "numeric", month: "short", year: "numeric" });
  } else if (parts.length === 2) {
    const d = new Date(+parts[0], +parts[1] - 1, 1);
    return d.toLocaleString("default", { month: "short", year: "numeric" });
  }
  return val;
}

export default function OnboardingClient() {
  const [lang, setLang] = useLang();
  const { industries, locations } = useMasterData();
  const industryList = industries && industries.length > 0 ? industries : INDUSTRIES;
  const locationList = locations && locations.length > 0 ? locations : (DEFAULT_MASTER_DATA.locations || []);
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams?.get("redirect") || "";
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "";
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState(null);
  const [auth, setAuth] = useState(null);
  const [skillInput, setSkillInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useToast();
  const photoInputRef = useRef(null);
  const resumeInputRef = useRef(null);
  const portfolioInputRef = useRef(null);
  const [isResumeDragging, setIsResumeDragging] = useState(false);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [portfolioUploading, setPortfolioUploading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const prof = getProfile();
    const au = getAuth();
    setProfile(prof);
    setAuth(au);

    const handleStoreChange = () => {
      setProfile(getProfile());
      setAuth(getAuth());
    };
    window.addEventListener("lv360-store", handleStoreChange);

    syncSeekerWithBackend()
      .then(() => {
        setProfile(getProfile());
        setAuth(getAuth());
      })
      .catch((e) => {
        console.warn("syncSeekerWithBackend in OnboardingClient failed:", e);
      });

    return () => {
      window.removeEventListener("lv360-store", handleStoreChange);
    };
  }, []);

  const validationSchema = Yup.object().shape({
    fullName: Yup.string()
      .required(t(lang, "Please enter your full name."))
      .max(30, t(lang, "Full name must not exceed 30 characters."))
      .min(2, t(lang, "Full name must be at least 2 characters."))
      .test("no-leading-space", t(lang, "First character cannot be a space."), (val) => !val || !/^\s/.test(val))
      .test("no-numbers", t(lang, "Numbers are not allowed in full name."), (val) => !val || !/\d/.test(val))
      .matches(
        /^[a-zA-Z\s\u00C0-\u024F\u1EA0-\u1EF9\-\'.]+$/,
        t(lang, "Numbers and special characters are not allowed in full name.")
      ),
    location: Yup.string().matches(
      /^[a-zA-Z0-9\s\u00C0-\u024F\u1EA0-\u1EF9\-\.,]*$/,
      t(lang, "Special characters are not allowed in location.")
    ),
    city: Yup.string().matches(
      /^[a-zA-Z0-9\s\u00C0-\u024F\u1EA0-\u1EF9\-\.,]*$/,
      t(lang, "Special characters are not allowed in city.")
    ),
    phone: Yup.string().test(
      "phone-valid",
      t(lang, "Please enter a valid phone number (7–15 digits)."),
      function (value) {
        const currentAuth = getAuth();
        const mustRequirePhone = Boolean(currentAuth?.oauthProvider) || !currentAuth?.phone;
        const digits = String(value || "").replace(/\D/g, "");
        if (!value || !value.trim() || digits.length <= 3) {
          if (mustRequirePhone) {
            return this.createError({
              message: t(lang, "Phone number is required to complete your profile."),
            });
          }
          return true;
        }
        return digits.length >= 7 && digits.length <= 15;
      }
    ),
    citizenId: Yup.string().test(
      "citizen-id-valid",
      t(lang, "Citizenship ID must be either 9 digits (Old CMND) or 12 digits (CCCD / New Citizen ID)."),
      function (value) {
        if (!value || !value.trim()) return true;
        const digits = value.replace(/\D/g, "");
        return digits.length === 9 || digits.length === 12;
      }
    ),
    title: Yup.string().when("$step", {
      is: (val) => val >= 2,
      then: (schema) =>
        schema
          .required(t(lang, "Please enter your current job title."))
          .min(2, t(lang, "Job title must be at least 2 characters.")),
      otherwise: (schema) => schema,
    }),
    portfolioUrl: Yup.string().test(
      "url-valid",
      t(lang, "Please enter a valid URL (e.g. https://github.com/yourname)"),
      function (value) {
        if (!value || !value.trim()) return true;
        try {
          const test = value.startsWith("http://") || value.startsWith("https://") ? value : `https://${value}`;
          new URL(test);
          return true;
        } catch {
          return false;
        }
      }
    ),
    salary: Yup.string().test(
      "salary-valid",
      t(lang, "Salary expectation must be within 1M–500M VND per month ."),
      function (value) {
        if (!value || !value.trim()) return true;
        const clean = value.replace(/[,.\s]/g, "").trim().toUpperCase();
        let num = null;
        const matchM = clean.match(/([0-9]+(\.[0-9]+)?)\s*M/);
        if (matchM) {
          num = parseFloat(matchM[1]) * 1000000;
        } else {
          const digits = clean.match(/^[0-9]+/);
          if (digits) {
            const raw = parseFloat(digits[0]);
            num = raw < 1000 ? raw * 1000000 : raw;
          }
        }
        if (num !== null && (num < 1000000 || num > 500000000)) {
          return false;
        }
        return true;
      }
    ),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      fullName: profile?.personal?.fullName || auth?.name || "",
      phone: profile?.personal?.phone || auth?.phone || "",
      location: profile?.personal?.location || "",
      city: profile?.personal?.city || "",
      citizenId: profile?.personal?.citizenId || "",
      title: profile?.professional?.title || "",
      experience: profile?.professional?.experience || "",
      industry: profile?.professional?.industry || "",
      portfolioUrl: profile?.portfolio?.url || profile?.portfolioUrl || "",
      workMode: profile?.preferences?.workMode || "",
      salary: profile?.preferences?.salary || "",
      visibility: profile?.visibility || "public",
    },
    validationSchema,
    onSubmit: async () => { },
  });

  useEffect(() => {
    const resolvedPhone = profile?.personal?.phone || auth?.phone || "";
    if (resolvedPhone && !formik.values.phone && !formik.touched.phone) {
      formik.setFieldValue("phone", resolvedPhone);
    }
  }, [profile?.personal?.phone, auth?.phone]);

  useEffect(() => {
    const resolvedName = profile?.personal?.fullName || auth?.name || "";
    if (resolvedName && !formik.values.fullName && !formik.touched.fullName) {
      formik.setFieldValue("fullName", resolvedName);
    }
  }, [profile?.personal?.fullName, auth?.name]);

  if (!profile) return null;

  const persist = (patch) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    saveProfileLocally(patch);
    return next;
  };

  const handleCitizenIdChange = (cleanDigits) => {
    formik.setFieldValue("citizenId", cleanDigits);
    formik.setFieldTouched("citizenId", true, true);
    persist({ personal: { ...profile.personal, citizenId: cleanDigits } });
  };

  const handleNoSpecialCharInput = (field, rawValue, isNameField = false) => {
    let val = rawValue;
    if (isNameField) {
      if (val.startsWith(" ")) val = val.trimStart();
      if (val.length > 30) val = val.slice(0, 30);
    }
    // Disallow numbers and special characters for name field (allow letters, spaces, hyphens, apostrophes)
    const sanitized = isNameField
      ? val.replace(/[^a-zA-Z\s\u00C0-\u024F\u1EA0-\u1EF9\-\'.]/g, "")
      : val.replace(/[^a-zA-Z0-9\s\u00C0-\u024F\u1EA0-\u1EF9\-\.,]/g, "");

    formik.setFieldValue(field, sanitized);
    formik.setFieldTouched(field, true, true);

    if (field === "fullName" || field === "phone" || field === "location" || field === "city") {
      persist({ personal: { ...profile.personal, [field]: sanitized } });
    }
  };

  const handleProfessionalChange = (field, value) => {
    formik.setFieldValue(field, value);
    formik.setFieldTouched(field, true, true);
    persist({ professional: { ...profile.professional, [field]: value } });
  };

  const goNext = async () => {
    setErr("");
    if (step === 1) {
      formik.setFieldTouched("fullName", true, true);
      formik.setFieldTouched("phone", true, true);
      formik.setFieldTouched("location", true, true);
      formik.setFieldTouched("city", true, true);
      formik.setFieldTouched("citizenId", true, true);
      const errors = await formik.validateForm();
      if (errors.fullName || errors.phone || errors.location || errors.city || errors.citizenId) {
        if (errors.citizenId) setErr(errors.citizenId);
        else if (errors.phone) setErr(errors.phone);
        else if (errors.fullName) setErr(errors.fullName);
        else if (errors.location || errors.city) setErr(errors.location || errors.city);
        return;
      }
      // Require phone number when missing from auth (including social logins)
      const currentAuth = getAuth();
      const hasEmail = Boolean(currentAuth?.email);
      const hasValidPhone = isValidRequiredPhone(formik.values.phone);
      if ((!currentAuth?.phone || Boolean(currentAuth?.oauthProvider)) && !hasValidPhone) {
        const msg = t(lang, "Phone number is required to complete your profile (7–15 digits).");
        formik.setFieldError("phone", msg);
        setErr(msg);
        return;
      }
      if (!hasEmail && !hasValidPhone) {
        setErr(t(lang, "At least one contact method (email or phone) is required"));
        return;
      }
    }
    if (step === 2) {
      formik.setFieldTouched("title", true, true);
      const errors = await formik.validateForm();
      if (errors.title) {
        return;
      }
    }
    if (step === 4) {
      const expCheck = validateExperienceList(profile.experience || [], t, lang);
      if (!expCheck.valid) {
        setErr(expCheck.firstError);
        setToast(expCheck.firstError);
        return;
      }
    }
    if (step === 5) {
      formik.setFieldTouched("salary", true, true);
      const errors = await formik.validateForm();
      if (errors.salary) {
        setErr(errors.salary);
        return;
      }
    }

    const nextProfile = {
      ...profile,
      personal: {
        ...(profile.personal || {}),
        fullName: formik.values.fullName,
        phone: formik.values.phone,
        location: formik.values.location,
        city: formik.values.city,
        citizenId: formik.values.citizenId,
      },
      professional: {
        ...(profile.professional || {}),
        title: formik.values.title,
        experience: formik.values.experience,
        industry: formik.values.industry,
      },
      portfolio: {
        ...(profile.portfolio || {}),
        url: formik.values.portfolioUrl,
      },
      preferences: {
        ...(profile.preferences || {}),
        workMode: formik.values.workMode,
        salary: formik.values.salary,
      },
    };
    setProfile(nextProfile);
    saveProfileLocally(nextProfile);
    saveProfile(nextProfile).catch((e) => console.warn("Background save failed:", e.message));
    setToast(t(lang, "Progress saved"));
    setStep((s) => Math.min(6, s + 1));
  };

  const goBack = () => {
    setStep((s) => Math.max(1, s - 1));
  };

  const addSkill = () => {
    const v = skillInput.trim();
    if (!v) return;
    if (!profile.professional.skills.includes(v)) {
      persist({ professional: { ...profile.professional, skills: [...profile.professional.skills, v] } });
    }
    setSkillInput("");
  };
  const removeSkill = (s) => persist({ professional: { ...profile.professional, skills: profile.professional.skills.filter((x) => x !== s) } });

  const updateEducation = (i, field, value) => {
    const list = profile.education.slice();
    list[i] = { ...list[i], [field]: value };
    persist({ education: list });
  };
  const addEducation = () => persist({ education: [...profile.education, emptyEducation()] });
  const removeEducation = (i) => persist({ education: profile.education.filter((_, idx) => idx !== i) });

  const updateExperience = (i, field, value) => {
    const list = profile.experience.slice();
    list[i] = { ...list[i], [field]: value };
    if (field === "isCurrent" && value === true) list[i].end = "";
    persist({ experience: list });
  };
  const addExperience = () => persist({ experience: [...profile.experience, emptyExperience()] });
  const removeExperience = (i) => persist({ experience: profile.experience.filter((_, idx) => idx !== i) });

  // ── Profile photo handler ──
  const onPhotoChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const validation = validateAvatarFile(file, lang);
    if (!validation.valid) {
      const msg = t(lang, validation.error);
      setErr(msg);
      setToast(msg);
      return;
    }
    setErr("");
    try {
      // 1. Instant local preview
      const dataUrl = await readFileAsDataUrl(file);
      persist({ personal: { ...profile.personal, photo: dataUrl, photoName: file.name } });

      // 2. Direct upload to server
      try {
        const uploadedUrl = await uploadAvatar(file);
        if (uploadedUrl) {
          persist({ personal: { ...profile.personal, photo: uploadedUrl, photoName: file.name } });
        }
      } catch (uploadErr) {
        console.warn("Direct avatar upload fallback in onboarding:", uploadErr);
      }

      setToast(t(lang, "Photo updated"));
    } catch {
      setErr(t(lang, "Could not read image file."));
    }
  };

  // ── Random avatar generator ──
  const onGenerateAvatar = () => {
    const dataUrl = generateAvatarDataUrl(profile.personal.fullName || "User");
    persist({ personal: { ...profile.personal, photo: dataUrl, photoName: "generated-avatar.svg" } });
    setToast(t(lang, "Random avatar applied"));
  };

  // ── Resume handler ──
  const handleResumeFile = async (file) => {
    if (!file) return;
    const validation = validateResumeFile(file, lang);
    if (!validation.valid) {
      setErr(t(lang, validation.error));
      return;
    }
    setErr("");
    setResumeUploading(true);
    setToast(t(lang, "Reading file…"));
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const mime = file.type || (ext === ".pdf" ? "application/pdf" : "application/octet-stream");
      await saveResume({ fileName: file.name, size: file.size, type: mime, dataUrl, file });
      setProfile(getProfile());
      setToast(t(lang, "Resume uploaded successfully!"));
    } catch (e) {
      console.error("Resume upload error:", e);
      setErr(t(lang, e.message || "Could not read resume file."));
    } finally {
      setResumeUploading(false);
    }
  };

  const onResumeChange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (file) handleResumeFile(file);
  };

  const handleResumeDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResumeDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleResumeFile(file);
  };

  const handleRemoveResume = async (id) => {
    await removeResume(id);
    setProfile(getProfile());
    setToast(t(lang, "Resume removed"));
  };

  // ── Portfolio handlers ──
  const handlePortfolioFile = async (file) => {
    if (!file) return;
    const okExts = [".pdf", ".png", ".jpg", ".jpeg", ".doc", ".docx"];
    const ext = "." + file.name.split(".").pop().toLowerCase();
    if (!okExts.includes(ext)) {
      setErr(t(lang, "Unsupported portfolio format. Allowed: PDF, PNG, JPG, DOC, DOCX"));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErr(t(lang, "Portfolio file size must not exceed 5 MB"));
      return;
    }
    setErr("");
    setPortfolioUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const mime = file.type || "application/pdf";
      const portObj = {
        ...profile?.portfolio,
        url: formik.values.portfolioUrl || profile?.portfolio?.url || "",
        fileName: file.name,
        size: file.size,
        type: mime,
        dataUrl,
        uploadedAt: new Date().toISOString().slice(0, 10),
      };
      persist({ portfolio: portObj, portfolioFile: portObj });
      setToast(t(lang, "Portfolio document uploaded!"));
    } catch (e) {
      setErr(t(lang, "Could not read portfolio file."));
    } finally {
      setPortfolioUploading(false);
    }
  };

  const handleRemovePortfolioFile = () => {
    const portObj = {
      ...profile?.portfolio,
      fileName: "",
      size: 0,
      type: "",
      dataUrl: "",
      uploadedAt: "",
    };
    persist({ portfolio: portObj, portfolioFile: null });
    setToast(t(lang, "Portfolio file removed"));
  };

  const handlePortfolioUrlChange = (val) => {
    formik.setFieldValue("portfolioUrl", val);
    formik.setFieldTouched("portfolioUrl", true, true);
    const portObj = {
      ...profile?.portfolio,
      url: val,
    };
    persist({ portfolio: portObj, portfolioUrl: val });
  };

  const completeness = computeCompleteness(profile);
  const missingSteps = [];
  if (!profile?.personal?.fullName || (!profile?.personal?.location && !profile?.personal?.city)) {
    missingSteps.push({ step: 1, label: t(lang, "Personal") });
  }
  if (!profile?.professional?.title || !(profile?.professional?.skills || []).length) {
    missingSteps.push({ step: 2, label: t(lang, "Professional") });
  }
  if (!(profile?.education || []).some((e) => e?.degree || e?.institution)) {
    missingSteps.push({ step: 3, label: t(lang, "Education") });
  }
  if (!(profile?.experience || []).some((e) => e?.company || e?.title)) {
    missingSteps.push({ step: 4, label: t(lang, "Experience") });
  }
  if (!(profile?.resumes || []).length) {
    missingSteps.push({ step: 5, label: t(lang, "Resume & Portfolio") });
  }

  const finish = async () => {
    setSaving(true);
    try {
      await saveProfile(profile);
      setToast(t(lang, "Profile setup complete!"));
    } catch (e) {
      console.warn("Could not save profile to backend:", e.message);
    } finally {
      setSaving(false);
      router.push(completeness >= 60 && safeRedirect ? safeRedirect : "/dashboard");
    }
  };

  return (
    <>
      <div className="lv-onboard-wrap">
        <div className="lv-onboard-head">
          <h1>{t(lang, "Set up your profile")}</h1>
          <p>{t(lang, "This helps us match you with the right jobs. You can edit everything later in Settings.")}</p>
        </div>
        <Stepper steps={STEP_LABELS.map((l) => t(lang, l))} current={step} />

        <div className="lv-onboard-card">
          {/* ── Step 1: Personal ── */}
          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
              <Input
                label={t(lang, "Full Name")}
                name="fullName"
                value={formik.values.fullName}
                onChange={(e) => handleNoSpecialCharInput("fullName", e.target.value, true)}
                onBlur={formik.handleBlur}
                placeholder={t(lang, "e.g. Alex Mitchell")}
                error={formik.touched.fullName && formik.errors.fullName ? formik.errors.fullName : undefined}
              />
              <PhoneInput
                id="phone"
                name="phone"
                label={`${t(lang, "Phone Number")} *`}
                value={formik.values.phone || (!formik.touched.phone ? (profile?.personal?.phone || auth?.phone || "") : "")}
                onChange={(phone) => {
                  formik.setFieldValue("phone", phone);
                  formik.setFieldTouched("phone", true, true);
                  persist({ personal: { ...profile.personal, phone } });
                }}
                onBlur={() => formik.setFieldTouched("phone", true, true)}
                placeholder="912 345 678"
                defaultCountry="vn"
                error={formik.touched.phone && formik.errors.phone ? formik.errors.phone : undefined}
              />

              {/* Citizenship ID (9 or 12 digits format) */}
              <div className="col-span-1 md:col-span-2">
                <CitizenshipIdInput
                  value={formik.values.citizenId}
                  onChange={handleCitizenIdChange}
                  onBlur={() => formik.setFieldTouched("citizenId", true, true)}
                  error={formik.touched.citizenId && formik.errors.citizenId ? formik.errors.citizenId : undefined}
                  lang={lang}
                />
              </div>

              <Input
                label={t(lang, "Location")}
                name="location"
                value={formik.values.location}
                onChange={(e) => handleNoSpecialCharInput("location", e.target.value, false)}
                onBlur={formik.handleBlur}
                placeholder={t(lang, "e.g. District 1, Ho Chi Minh City, Vietnam")}
                error={formik.touched.location && formik.errors.location ? formik.errors.location : undefined}
                list="onboarding-locations"
              />
              <Input
                label={t(lang, "City")}
                name="city"
                value={formik.values.city}
                onChange={(e) => handleNoSpecialCharInput("city", e.target.value, false)}
                onBlur={formik.handleBlur}
                placeholder={t(lang, "e.g. Ho Chi Minh City")}
                error={formik.touched.city && formik.errors.city ? formik.errors.city : undefined}
                list="onboarding-locations"
              />
              <datalist id="onboarding-locations">
                {locationList.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>

              {/* Profile photo upload + random avatar */}
              <div className="flex flex-col gap-1.5 font-body col-span-1 md:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs sm:text-sm font-semibold text-ink select-none">
                    {t(lang, "Profile Photo")}
                  </label>
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <Icon name="info" size={13} className="text-blue-500" />
                    {t(lang, "JPG, JPEG, PNG · Max 2MB")}
                  </span>
                </div>
                <div className="flex items-center gap-4 flex-wrap pt-0.5">
                  {/* Preview */}
                  <div className="relative shrink-0">
                    {profile.personal.photo ? (
                      <img
                        src={avatarPublicHref(profile.personal.photo) || profile.personal.photo}
                        alt="Profile"
                        className="w-20 h-20 rounded-full object-cover border border-line shadow-xs"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = generateAvatarDataUrl(profile.personal?.fullName || "User");
                        }}
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center border border-line text-muted">
                        <Icon name="user" size={32} />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border border-line bg-card hover:bg-slate-50 transition-colors cursor-pointer text-ink shadow-xs"
                        onClick={() => photoInputRef.current?.click()}
                      >
                        <Icon name="upload" size={14} />
                        {t(lang, "Upload Photo")}
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border border-brand/30 bg-brand-subtle text-brand hover:bg-brand/10 transition-colors cursor-pointer shadow-xs"
                        onClick={onGenerateAvatar}
                        title={t(lang, "Generate a random avatar from your name")}
                      >
                        <Icon name="refresh-cw" size={14} />
                        {t(lang, "Random Avatar")}
                      </button>
                    </div>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept={UPLOAD_CONFIG.AVATAR.accept}
                      className="hidden"
                      onChange={onPhotoChange}
                    />
                    {profile.personal.photoName && (
                      <p className="inline-flex items-center gap-1.5 text-xs text-muted bg-sunken px-2.5 py-1 rounded-md w-fit">
                        <Icon name="image" size={13} />
                        {profile.personal.photoName}
                      </p>
                    )}
                    <p className="text-[11px] text-muted">{t(lang, "JPG, PNG. Max 5MB. Stored as base64.")}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 2: Professional (Redesigned with SkillSelectorRedesigned) ── */}
          {step === 2 && (
            <div className="lv-form-grid">
              <Input
                label={t(lang, "Current Job Title")}
                name="title"
                value={formik.values.title}
                onChange={(e) => handleProfessionalChange("title", e.target.value)}
                onBlur={formik.handleBlur}
                placeholder={t(lang, "e.g. Senior Software Engineer")}
                error={formik.touched.title && formik.errors.title ? formik.errors.title : undefined}
              />
              <Select
                label={t(lang, "Experience")}
                value={formik.values.experience}
                onChange={(e) => {
                  handleProfessionalChange("experience", e.target.value);
                }}
                options={EXPERIENCE_RANGES.map((v) => ({ value: v, label: t(lang, v) }))}
                placeholder={t(lang, "Select years of experience")}
              />
              <div style={{ gridColumn: "1 / -1" }}>
                <Select
                  label={t(lang, "Industry")}
                  value={formik.values.industry}
                  onChange={(e) => {
                    handleProfessionalChange("industry", e.target.value);
                  }}
                  options={industryList.map((v) => ({ value: v, label: t(lang, v) }))}
                  placeholder={t(lang, "Select industry domain")}
                />
              </div>

              {/* Redesigned interactive skills adding experience */}
              <div style={{ gridColumn: "1 / -1", marginTop: 8 }}>
                <SkillSelectorRedesigned
                  skills={profile.professional?.skills || []}
                  onChange={(newSkills) =>
                    persist({ professional: { ...profile.professional, skills: newSkills } })
                  }
                  jobTitle={formik.values.title}
                  industry={formik.values.industry}
                  lang={lang}
                />
              </div>
            </div>
          )}

          {/* ── Step 3: Education ── */}
          {step === 3 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {profile.education.length === 0 && (
                <p style={{ color: "var(--text-tertiary)", fontSize: "var(--text-sm)" }}>
                  {t(lang, "No education added yet.")}
                </p>
              )}
              {profile.education.map((ed, i) => (
                <div key={i} className="lv-repeat-card">
                  <div className="lv-form-grid">
                    <Input
                      label={t(lang, "Degree")}
                      value={ed.degree}
                      onChange={(e) => updateEducation(i, "degree", e.target.value)}
                      placeholder={t(lang, "e.g. Bachelor of Computer Science")}
                    />
                    <Input
                      label={t(lang, "Institution")}
                      value={ed.institution}
                      onChange={(e) => updateEducation(i, "institution", e.target.value)}
                      placeholder={t(lang, "e.g. Ho Chi Minh City University of Technology")}
                    />
                    <Input
                      label={t(lang, "Graduation Year")}
                      value={ed.year}
                      onChange={(e) => updateEducation(i, "year", e.target.value)}
                      placeholder={t(lang, "e.g. 2024")}
                    />
                  </div>
                  <button type="button" className="lv-repeat-remove" onClick={() => removeEducation(i)}>
                    <Icon name="trash-2" size={14} /> {t(lang, "Remove")}
                  </button>
                </div>
              ))}
              <Button type="button" variant="secondary" onClick={addEducation} style={{ alignSelf: "flex-start" }}>
                <Icon name="plus" size={16} /> {t(lang, "Add education")}
              </Button>
            </div>
          )}

          {/* ── Step 4: Experience ── */}
          {step === 4 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {profile.experience.length === 0 && (
                <p style={{ color: "var(--text-tertiary)", fontSize: "var(--text-sm)" }}>
                  {t(lang, "No experience added yet.")}
                </p>
              )}
              {profile.experience.map((ex, i) => {
                const todayStr = new Date().toISOString().slice(0, 10);
                const expCheck = validateExperienceList(profile.experience || [], t, lang);
                const expErr = expCheck.errorsByIndex[i] || {};
                const startMax = !ex.isCurrent && ex.end && ex.end !== "Present" ? ex.end : todayStr;
                return (
                <div key={i} className="lv-repeat-card">
                  <div className="lv-form-grid">
                    <Input
                      label={t(lang, "Company")}
                      value={ex.company}
                      onChange={(e) => updateExperience(i, "company", e.target.value)}
                      placeholder={t(lang, "e.g. VNG Corporation")}
                    />
                    <Input
                      label={t(lang, "Job Title")}
                      value={ex.title}
                      onChange={(e) => updateExperience(i, "title", e.target.value)}
                      placeholder={t(lang, "e.g. Senior Software Engineer")}
                    />

                    <div>
                      <Input
                        type="date"
                        label={t(lang, "Start Date")}
                        value={ex.start}
                        onChange={(e) => updateExperience(i, "start", e.target.value)}
                        max={startMax}
                        placeholder="YYYY-MM-DD"
                        error={expErr.start}
                      />
                      {ex.start && (
                        <p className="lv-field-hint" style={{ marginTop: 4 }}>
                          {fmtMonth(ex.start)}
                        </p>
                      )}
                    </div>

                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                        <label className="lv-field-label" style={{ marginBottom: 0 }}>{t(lang, "End Date")}</label>
                        <label className="lv-current-check" style={{ margin: 0, fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                          <input
                            type="checkbox"
                            checked={!!ex.isCurrent}
                            onChange={(e) => updateExperience(i, "isCurrent", e.target.checked)}
                          />
                          <span>{t(lang, "Currently working here")}</span>
                        </label>
                      </div>
                      {!ex.isCurrent ? (
                        <>
                          <Input
                            type="date"
                            value={ex.end}
                            onChange={(e) => updateExperience(i, "end", e.target.value)}
                            min={ex.start || undefined}
                            max={todayStr}
                            placeholder="YYYY-MM-DD"
                            error={expErr.end}
                          />
                          {ex.end && (
                            <p className="lv-field-hint" style={{ marginTop: 4 }}>
                              {fmtMonth(ex.end)}
                            </p>
                          )}
                        </>
                      ) : (
                        <div className="lv-present-badge" style={{ marginTop: 4 }}>
                          <Icon name="briefcase" size={13} />
                          {t(lang, "Present")}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ marginTop: 12 }}>
                    <label className="lv-field-label">{t(lang, "Responsibilities")}</label>
                    <textarea
                      className="lv-textarea"
                      rows={3}
                      value={ex.responsibilities}
                      onChange={(e) => updateExperience(i, "responsibilities", e.target.value)}
                      placeholder={t(lang, "e.g. Designed scalable microservices, collaborated with cross-functional teams, and optimized system performance...")}
                    />
                  </div>

                  {ex.start && (
                    <p className="lv-exp-duration">
                      <Icon name="calendar" size={12} />
                      {fmtMonth(ex.start)} — {ex.isCurrent ? t(lang, "Present") : (ex.end ? fmtMonth(ex.end) : t(lang, "—"))}
                    </p>
                  )}

                  <button type="button" className="lv-repeat-remove" onClick={() => removeExperience(i)}>
                    <Icon name="trash-2" size={14} /> {t(lang, "Remove")}
                  </button>
                </div>
                );
              })}
              <Button type="button" variant="secondary" onClick={addExperience} style={{ alignSelf: "flex-start" }}>
                <Icon name="plus" size={16} /> {t(lang, "Add position")}
              </Button>
            </div>
          )}

          {/* ── Step 5: Resume, Portfolio & Achievements ── */}
          {step === 5 && (
            <div className="flex flex-col gap-6">
              {/* 1. Resume / CV Section */}
              <div className="p-4 sm:p-5 rounded-xl border border-line bg-card shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Icon name="file-text" size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink">{t(lang, "Resume / CV")}</h3>
                    <p className="text-xs text-muted">{t(lang, "Upload your latest résumé (PDF, DOC, DOCX up to 5MB)")}</p>
                  </div>
                </div>

                <div
                  className={`lv-resume-drop ${isResumeDragging ? "active" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsResumeDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsResumeDragging(false);
                  }}
                  onDrop={handleResumeDrop}
                >
                  <Icon name="file-text" size={28} style={{ color: "#94a3b8" }} />
                  <p style={{ margin: "8px 0 4px", fontWeight: 600, fontSize: 14, color: "#334155" }}>
                    {t(lang, "Upload your resume")}
                  </p>
                  <p style={{ fontSize: 12, color: "#94a3b8", margin: "0 0 12px" }}>
                    {t(lang, "PDF, DOC, DOCX only. Max 5MB.")}
                  </p>
                  <button
                    type="button"
                    className="lv-photo-btn"
                    onClick={() => resumeInputRef.current?.click()}
                    disabled={resumeUploading}
                  >
                    <Icon name="upload" size={14} />
                    {resumeUploading ? t(lang, "Uploading...") : t(lang, "Choose file")}
                  </button>
                  <input
                    ref={resumeInputRef}
                    type="file"
                    accept={UPLOAD_CONFIG.RESUME.accept}
                    style={{ display: "none" }}
                    onChange={onResumeChange}
                  />
                </div>

                {profile.resume?.fileName && (
                  <div className="lv-resume-chip mt-3" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                      <Icon name="file-text" size={16} style={{ color: "#4f46e5", marginTop: 2, flexShrink: 0 }} />
                      <div>
                        <p className="lv-resume-chip-name">{profile.resume.fileName}</p>
                        <p className="lv-resume-chip-meta">
                          {profile.resume.size ? `${(profile.resume.size / 1024).toFixed(0)} KB` : ""}
                          {profile.resume.uploadedAt ? ` · ${t(lang, "Uploaded")} ${profile.resume.uploadedAt}` : ""}
                          {profile.resume.dataUrl ? " · ✓ base64 stored" : ""}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {profile.resume.dataUrl && (
                        <a
                          href={profile.resume.dataUrl}
                          download={profile.resume.fileName}
                          className="lv-photo-btn"
                          style={{ padding: "4px 10px", fontSize: 12 }}
                          title="Download saved file"
                        >
                          <Icon name="download" size={12} /> {t(lang, "Download")}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={handleRemoveResume}
                        className="lv-photo-btn"
                        style={{ padding: "4px 10px", fontSize: 12, color: "#dc2626", borderColor: "#fecaca" }}
                        title="Remove resume"
                      >
                        <Icon name="trash-2" size={12} /> {t(lang, "Remove")}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Portfolio & Work Showcase ("portil") */}
              <div className="p-4 sm:p-5 rounded-xl border border-line bg-card shadow-xs flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Icon name="globe" size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink">{t(lang, "Portfolio & Work Showcase")}</h3>
                    <p className="text-xs text-muted">{t(lang, "Link your GitHub, Behance, website, and showcase your featured projects.")}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label={t(lang, "Portfolio / Website Link")}
                    name="portfolioUrl"
                    value={formik.values.portfolioUrl}
                    onChange={(e) => handlePortfolioUrlChange(e.target.value)}
                    onBlur={formik.handleBlur}
                    placeholder="e.g. https://github.com/alexmitchell"
                    error={formik.touched.portfolioUrl && formik.errors.portfolioUrl ? formik.errors.portfolioUrl : undefined}
                  />

                  <div>
                    <label className="lv-field-label">{t(lang, "Upload Portfolio File (optional)")}</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                      <button
                        type="button"
                        className="lv-photo-btn"
                        onClick={() => portfolioInputRef.current?.click()}
                        disabled={portfolioUploading}
                        style={{ fontSize: 12, padding: "8px 14px", display: "inline-flex", alignItems: "center", gap: 6 }}
                      >
                        <Icon name="upload-cloud" size={14} />
                        {portfolioUploading ? t(lang, "Uploading...") : t(lang, "Choose Portfolio File")}
                      </button>
                      <input
                        ref={portfolioInputRef}
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) handlePortfolioFile(file);
                        }}
                      />
                    </div>
                    <p className="lv-field-hint" style={{ marginTop: 4 }}>
                      {t(lang, "PDF, PNG, JPG, DOCX up to 5MB")}
                    </p>
                  </div>
                </div>

                {(profile.portfolio?.fileName || profile.portfolioFile?.fileName) && (
                  <div className="lv-resume-chip" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Icon name="file-text" size={16} style={{ color: "#0891b2", flexShrink: 0 }} />
                      <div>
                        <p className="lv-resume-chip-name">{profile.portfolio?.fileName || profile.portfolioFile?.fileName}</p>
                        <p className="lv-resume-chip-meta">
                          {(profile.portfolio?.size || profile.portfolioFile?.size) ? `${((profile.portfolio?.size || profile.portfolioFile?.size) / 1024).toFixed(0)} KB` : ""}
                          {(profile.portfolio?.uploadedAt || profile.portfolioFile?.uploadedAt) ? ` · ${t(lang, "Uploaded")} ${profile.portfolio?.uploadedAt || profile.portfolioFile?.uploadedAt}` : ""}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {(profile.portfolio?.dataUrl || profile.portfolioFile?.dataUrl) && (
                        <a
                          href={profile.portfolio?.dataUrl || profile.portfolioFile?.dataUrl}
                          download={profile.portfolio?.fileName || profile.portfolioFile?.fileName}
                          className="lv-photo-btn"
                          style={{ padding: "4px 10px", fontSize: 12 }}
                        >
                          <Icon name="download" size={12} /> {t(lang, "Download")}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={handleRemovePortfolioFile}
                        className="lv-photo-btn"
                        style={{ padding: "4px 10px", fontSize: 12, color: "#dc2626", borderColor: "#fecaca" }}
                      >
                        <Icon name="trash-2" size={12} /> {t(lang, "Remove")}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Achievements & Honors Section ("acheiments aslo") */}
              <div className="p-4 sm:p-5 rounded-xl border border-line bg-card shadow-xs">
                <AchievementsManager
                  achievements={profile.achievements || []}
                  onChange={(achievements) => persist({ achievements })}
                  lang={lang}
                />
              </div>

              {/* 4. Career Preferences & Visibility */}
              <div className="p-4 sm:p-5 rounded-xl border border-line bg-card shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Icon name="sliders" size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink">{t(lang, "Availability & Job Preferences")}</h3>
                    <p className="text-xs text-muted">{t(lang, "Set your desired role, salary expectations, and employer visibility.")}</p>
                  </div>
                </div>

                {(() => {
                  const isRemoteWorkMode = (formik.values.workMode || "").trim().toLowerCase() === "remote";
                  return (
                <div className="lv-form-grid">
                  <Select
                    label={t(lang, "Preferred Work Mode")}
                    value={formik.values.workMode}
                    onChange={(e) => {
                      const nextMode = e.target.value;
                      const nextIsRemote = nextMode.trim().toLowerCase() === "remote";
                      formik.setFieldValue("workMode", nextMode);
                      persist({
                        preferences: {
                          ...profile.preferences,
                          workMode: nextMode,
                          locations: nextIsRemote ? [] : profile.preferences?.locations || [],
                        },
                      });
                    }}
                    options={WORK_MODES.map((v) => ({ value: v, label: t(lang, v) }))}
                    placeholder={t(lang, "Select preferred work mode")}
                  />
                  <Input
                    label={t(lang, "Preferred Role")}
                    value={profile.preferences.roles[0] || ""}
                    onChange={(e) => persist({ preferences: { ...profile.preferences, roles: e.target.value ? [e.target.value] : [] } })}
                    placeholder={t(lang, "e.g. Senior Software Engineer")}
                  />
                  <Input
                    label={t(lang, "Preferred Location")}
                    value={isRemoteWorkMode ? "" : (profile.preferences.locations[0] || "")}
                    disabled={isRemoteWorkMode}
                    onChange={(e) => persist({ preferences: { ...profile.preferences, locations: e.target.value ? [e.target.value] : [] } })}
                    placeholder={isRemoteWorkMode ? t(lang, "Not required for Remote work mode") : t(lang, "e.g. Ho Chi Minh City")}
                    list="onboarding-locations"
                  />
                  <div>
                    <Input
                      label={t(lang, "Desired Salary (1M–500M VND/month)")}
                      name="salary"
                      value={formik.values.salary}
                      onChange={(e) => {
                        formik.setFieldValue("salary", e.target.value);
                        formik.setFieldTouched("salary", true, true);
                        persist({ preferences: { ...profile.preferences, salary: e.target.value } });
                      }}
                      onBlur={formik.handleBlur}
                      placeholder={t(lang, "e.g. 35,000,000 VND")}
                      error={formik.touched.salary && formik.errors.salary ? formik.errors.salary : undefined}
                    />
                    <p className="lv-field-hint" style={{ marginTop: 4 }}>
                      {t(lang, "Range: 1M–500M VND/month")}
                    </p>
                  </div>

                  <div style={{ gridColumn: "1 / -1" }}>
                    <Select
                      label={t(lang, "Profile Visibility")}
                      value={formik.values.visibility}
                      onChange={(e) => {
                        const val = e.target.value;
                        formik.setFieldValue("visibility", val);
                        persist({ visibility: val, is_visible: val === "public" });
                      }}
                      placeholder={t(lang, "Select profile visibility")}
                      options={[
                        { value: "public", label: t(lang, "Public to employers (Active & Searchable)") },
                        { value: "private", label: t(lang, "Private / Hidden from employers") },
                      ]}
                    />
                  </div>
                </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* ── Step 6: Completion ── */}
          {step === 6 && (
            <div className="lv-completion">
              <div className="lv-completion-ring" style={{ "--pct": completeness }}>
                <strong>{completeness}%</strong>
              </div>
              <h2 style={{ fontSize: "var(--text-xl)", margin: "16px 0 8px" }}>{t(lang, "Your profile is ready")}</h2>

              {/* BR-101-02 Completeness Banner */}
              <div style={{
                margin: "0 auto 20px",
                maxWidth: 480,
                padding: "14px 18px",
                borderRadius: 10,
                background: completeness >= 60 ? "#f0fdf4" : "#fffbeb",
                border: completeness >= 60 ? "1px solid #86efac" : "1px solid #fde68a",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: 12
              }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  background: completeness >= 60 ? "#dcfce7" : "#fef3c7",
                  color: completeness >= 60 ? "#16a34a" : "#d97706",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0
                }}>
                  <Icon name={completeness >= 60 ? "check-circle" : "alert-triangle"} size={22} />
                </div>
                <div>
                  <strong style={{ display: "block", fontSize: 13, color: completeness >= 60 ? "#166534" : "#92400e" }}>
                    {completeness >= 60 ? t(lang, "Eligible to Apply (≥60% Completeness)") : t(lang, "Below 60% Profile Completeness")}
                  </strong>
                  <span style={{ fontSize: 11.5, color: completeness >= 60 ? "#15803d" : "#b45309" }}>
                    {completeness >= 60
                      ? t(lang, "Your profile meets the requirement. You can submit job applications immediately.")
                      : t(lang, "Minimum of 60% completeness is required to apply for jobs. Current: ") + `${completeness}%.`}
                  </span>
                  {completeness < 60 && missingSteps.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                      {missingSteps.map((ms) => (
                        <button
                          key={ms.step}
                          type="button"
                          onClick={() => setStep(ms.step)}
                          style={{
                            border: "1px solid #f59e0b",
                            background: "#ffffff",
                            color: "#92400e",
                            borderRadius: 999,
                            padding: "2px 10px",
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {t(lang, "Update")}: {ms.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <p style={{ color: "var(--text-secondary)", fontSize: "var(--text-sm)", maxWidth: 420, margin: "0 auto 24px" }}>
                {t(lang, "You can keep improving your profile from Profile & Resume or Settings at any time to get better job matches.")}
              </p>
              <Button variant="primary" size="lg" onClick={finish} disabled={saving}>
                {saving
                  ? t(lang, "Saving...")
                  : completeness >= 60 && safeRedirect
                  ? t(lang, "Continue to Job Application")
                  : t(lang, "Complete Profile")}
              </Button>
            </div>
          )}

          {err && (
            <p className="lv-error" role="alert" style={{ marginTop: 20 }}>
              <Icon name="alert-circle" size={16} />
              <span>{err}</span>
            </p>
          )}

          {step < 6 && (
            <div className="lv-reg-actions">
              {step > 1 && (
                <Button type="button" variant="secondary" onClick={goBack}>
                  {t(lang, "Back")}
                </Button>
              )}
              <Button type="button" variant="primary" onClick={goNext} style={{ marginLeft: "auto" }}>
                {t(lang, "Continue")}
              </Button>
            </div>
          )}
        </div>
      </div>
      <Toast msg={toast} />
    </>
  );
}
