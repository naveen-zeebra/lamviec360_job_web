"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormik } from "formik";
import * as Yup from "yup";
import { PhoneInput } from "../../../components/ds";
import EditorialAuthShell from "../../../components/auth/EditorialAuthShell";
import { EMPLOYER_URL } from "../../../lib/api/client";
import { useLang, t } from "../../../utils/lang";
import Toast, { useToast } from "../../../components/ds/Toast";
import SocialAuthButtons from "../../../components/auth/SocialAuthButtons";
import { registerDraft } from "../../../lib/seekerStore";

export default function RegisterClient() {
  const [lang, setLang] = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams?.get("redirect") || "";
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "";
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [toast, setToast] = useToast();

  const registerSchema = Yup.object().shape({
    name: Yup.string()
      .required(t(lang, "Full name is required"))
      .max(30, t(lang, "Full name must not exceed 30 characters"))
      .min(2, t(lang, "Full name must be at least 2 characters"))
      .test("no-leading-space", t(lang, "First character cannot be a space"), (val) => !val || !/^\s/.test(val))
      .test("no-numbers", t(lang, "Numbers are not allowed in full name"), (val) => !val || !/\d/.test(val))
      .matches(
        /^[a-zA-Z\s\u00C0-\u024F\u1EA0-\u1EF9\-\'.]+$/,
        t(lang, "Numbers and special characters are not allowed in full name")
      ),
    email: Yup.string()
      .email(t(lang, "Invalid email address"))
      .required(t(lang, "Email is required")),
    phone: Yup.string()
      .nullable()
      .notRequired()
      .test(
        "valid-phone",
        t(lang, "Valid phone: 7-15 digits"),
        (val) => {
          if (!val) return true;
          const digitsOnly = val.replace(/\D/g, "");
          if (digitsOnly.length <= 3) return true;
          return digitsOnly.length >= 7 && digitsOnly.length <= 15;
        }
      ),
    password: Yup.string()
      .min(8, t(lang, "Min 8 characters required"))
      .required(t(lang, "Password is required")),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref("password"), null], t(lang, "Passwords do not match"))
      .required(t(lang, "Confirm password is required")),
  });

  const formik = useFormik({
    initialValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      allowRecruiterDm: false,
    },
    validationSchema: registerSchema,
    onSubmit: async (values, { setSubmitting, setStatus }) => {
      setStatus(null);
      try {
        const digitsOnly = values.phone ? values.phone.replace(/\D/g, "") : "";
        const fullPhone = digitsOnly.length > 3 ? values.phone.trim() : "";
        await registerDraft(
          values.name.trim(),
          values.email.trim(),
          values.password,
          fullPhone,
          values.allowRecruiterDm
        );
        const verifyUrl = `/verify-email?email=${encodeURIComponent(values.email.trim())}${
          safeRedirect ? `&redirect=${encodeURIComponent(safeRedirect)}` : ""
        }`;
        router.push(verifyUrl);
      } catch (error) {
        setStatus(error.message || t(lang, "An account with this email address already exists."));
      } finally {
        setSubmitting(false);
      }
    },
  });

  // Prevent typing space as first character
  const handleKeyDownNoLeadingSpace = (e) => {
    if (e.key === " " && (!e.target.value || e.target.selectionStart === 0)) {
      e.preventDefault();
    }
  };

  // Name change handler: disallow leading space, disallow numbers & special characters, max 30 chars
  const handleNameChange = (e) => {
    let val = e.target.value;
    if (val.startsWith(" ")) val = val.trimStart();
    if (val.length > 30) val = val.slice(0, 30);
    val = val.replace(/[^a-zA-Z\s\u00C0-\u024F\u1EA0-\u1EF9\-\'.]/g, "");
    formik.setFieldValue("name", val);
  };

  // Strip leading spaces on change (e.g. if pasted)
  const handleChangeNoLeadingSpace = (field) => (e) => {
    const val = e.target.value.replace(/^\s+/, "");
    formik.setFieldValue(field, val);
  };

  const isPasswordConfirmed =
    Boolean(formik.values.confirmPassword) &&
    formik.values.confirmPassword.length >= 8 &&
    formik.values.confirmPassword === formik.values.password;

  const pw = formik.values.password || "";
  const pwStrength =
    !pw ? 0 : pw.length >= 10 && /[A-Za-z]/.test(pw) && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw) ? 3 : pw.length >= 8 ? 2 : 1;

  return (
    <>
      <EditorialAuthShell
        lang={lang}
        setLang={setLang}
        app="seeker"
        asideTitle={t(lang, "Start Your Career Journey")}
        asideText={t(lang, "Get our all-in-one platform that simplifies the way you find jobs, connect with companies, and build your career path.")}
        bullets={[
          t(lang, "Verified Employers — Connect directly with 35,000+ top hiring companies."),
          t(lang, "One-Click Apply — Quick application with your personalized profile & CV."),
          t(lang, "Track Status in Real-Time — Instant updates on your applications and interviews."),
          t(lang, "Free forever for job seekers • No credit card required"),
        ]}
        asideLinkHref="/jobs"
        asideLinkLabel={t(lang, "Browse verified jobs")}
        secondaryLinkHref={EMPLOYER_URL}
        secondaryLinkLabel={t(lang, "Are you an employer?")}
      >
        <h1>{t(lang, "Create account")}</h1>
        <p className="auth__lead">
          {t(lang, "35K+ companies hiring • 500K+ professionals matched on LàmViệc360.")}
        </p>

        <form onSubmit={formik.handleSubmit} className="form" noValidate autoComplete="off">
          {/* Trap decoy inputs: absorbs aggressive browser credential autofill */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              opacity: 0,
              height: 0,
              width: 0,
              zIndex: -1,
              overflow: "hidden",
              pointerEvents: "none",
            }}
          >
            <input type="text" name="fake_username_trap" tabIndex={-1} autoComplete="off" />
            <input type="password" name="fake_password_trap" tabIndex={-1} autoComplete="new-password" />
          </div>

          <div>
            <div
              className="field"
              data-invalid={formik.touched.name && formik.errors.name ? "true" : undefined}
            >
              <label htmlFor="name">{t(lang, "Full name")}</label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="off"
                value={formik.values.name}
                onChange={handleNameChange}
                onKeyDown={handleKeyDownNoLeadingSpace}
                onBlur={formik.handleBlur}
                placeholder={t(lang, "Enter your full name")}
                maxLength={30}
              />
            </div>
            {formik.touched.name && formik.errors.name && (
              <p className="field-error" role="alert">
                {formik.errors.name}
              </p>
            )}
          </div>

          <div>
            <div
              className="field"
              data-invalid={formik.touched.email && formik.errors.email ? "true" : undefined}
            >
              <label htmlFor="email">{t(lang, "Email address")}</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="off"
                value={formik.values.email}
                onChange={handleChangeNoLeadingSpace("email")}
                onKeyDown={handleKeyDownNoLeadingSpace}
                onBlur={formik.handleBlur}
                placeholder={t(lang, "Enter your email address")}
              />
            </div>
            {formik.touched.email && formik.errors.email && (
              <p className="field-error" role="alert">
                {formik.errors.email}
              </p>
            )}
          </div>

          <div className="field--phone">
            <PhoneInput
              id="phone"
              name="phone"
              label={t(lang, "Phone number")}
              size="md"
              autoComplete="off"
              value={formik.values.phone}
              onChange={(phone) => formik.setFieldValue("phone", phone)}
              onBlur={formik.handleBlur}
              placeholder={t(lang, "Enter your phone number")}
              defaultCountry="vn"
              error={formik.touched.phone && Boolean(formik.errors.phone)}
            />
            {formik.touched.phone && formik.errors.phone && (
              <p className="field-error" role="alert">
                {formik.errors.phone}
              </p>
            )}
          </div>

          <div className="form--two">
            <div>
              <div
                className="field"
                data-invalid={formik.touched.password && formik.errors.password ? "true" : undefined}
              >
                <label htmlFor="password">{t(lang, "Password")}</label>
                <div className="field__input-wrap">
                  <input
                    id="password"
                    name="password"
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    value={formik.values.password}
                    onChange={handleChangeNoLeadingSpace("password")}
                    onKeyDown={handleKeyDownNoLeadingSpace}
                    onBlur={formik.handleBlur}
                    placeholder={t(lang, "Enter your password")}
                  />
                  <button
                    type="button"
                    className="field__toggle"
                    onClick={() => setShowPw(!showPw)}
                  >
                    {showPw ? t(lang, "Hide") : t(lang, "Show")}
                  </button>
                </div>
              </div>
              {formik.touched.password && formik.errors.password && (
                <p className="field-error" role="alert">
                  {formik.errors.password}
                </p>
              )}
            </div>

            <div>
              <div
                className="field"
                data-invalid={formik.touched.confirmPassword && formik.errors.confirmPassword ? "true" : undefined}
              >
                <label htmlFor="confirmPassword">{t(lang, "Confirm password")}</label>
                <div className="field__input-wrap">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPw ? "text" : "password"}
                    autoComplete="new-password"
                    value={formik.values.confirmPassword}
                    onChange={handleChangeNoLeadingSpace("confirmPassword")}
                    onKeyDown={handleKeyDownNoLeadingSpace}
                    onBlur={formik.handleBlur}
                    placeholder={t(lang, "Confirm your password")}
                  />
                  <button
                    type="button"
                    className="field__toggle"
                    onClick={() => setShowConfirmPw(!showConfirmPw)}
                  >
                    {showConfirmPw ? t(lang, "Hide") : t(lang, "Show")}
                  </button>
                </div>
              </div>
              {isPasswordConfirmed && !formik.errors.confirmPassword && (
                <p className="field-help" style={{ color: "var(--success)" }}>
                  ✓ {t(lang, "Passwords match")}
                </p>
              )}
              {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                <p className="field-error" role="alert">
                  {formik.errors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <div>
            {pw.length > 0 && (
              <div className="strength" data-level={pwStrength} aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            )}
            <p className="field-help">
              {t(lang, "Min 8 characters, including letters, numbers & symbols")}
            </p>
          </div>

          <label className="check-row" htmlFor="register-dm-optin-checkbox">
            <input
              id="register-dm-optin-checkbox"
              type="checkbox"
              name="allowRecruiterDm"
              checked={formik.values.allowRecruiterDm}
              onChange={(e) => formik.setFieldValue("allowRecruiterDm", e.target.checked)}
            />
            <span>
              {t(lang, "Allow recruiters on LàmViệc360 to contact me via Direct Messages")}{" "}
              <span style={{ color: "var(--muted)" }}>({t(lang, "Privacy Policy • Optional")})</span>
            </span>
          </label>

          {formik.status && (
            <div className="notice notice--danger" role="alert">
              {formik.status}
            </div>
          )}

          <button
            id="register-submit-btn"
            type="submit"
            disabled={formik.isSubmitting}
            className="button"
          >
            {formik.isSubmitting ? t(lang, "Creating account...") : t(lang, "Create account")}
          </button>

          <div className="divider">
            <span>{t(lang, "or sign up with")}</span>
          </div>

          <SocialAuthButtons
            layout="grid"
            actionText="Sign up with"
            targetRedirect={safeRedirect ? `/onboarding?redirect=${encodeURIComponent(safeRedirect)}` : "/onboarding"}
            onSuccess={() =>
              router.push(safeRedirect ? `/onboarding?redirect=${encodeURIComponent(safeRedirect)}` : "/onboarding")
            }
            onError={(msg) => {
              setToast(msg);
              if (formik && formik.setStatus) formik.setStatus(msg);
            }}
          />
        </form>

        <p className="auth__alt">
          {t(lang, "Already have an account?")}{" "}
          <Link
            href={safeRedirect ? `/login?redirect=${encodeURIComponent(safeRedirect)}` : "/login"}
            className="text-link"
          >
            {t(lang, "Log in")}
          </Link>
        </p>
      </EditorialAuthShell>
      <Toast msg={toast} />
    </>
  );
}
