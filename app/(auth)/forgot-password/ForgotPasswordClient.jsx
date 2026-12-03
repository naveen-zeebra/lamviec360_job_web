"use client";
import { useState } from "react";
import Link from "next/link";
import { useFormik } from "formik";
import * as Yup from "yup";
import EditorialAuthShell from "../../../components/auth/EditorialAuthShell";
import { EMPLOYER_URL } from "../../../lib/api/client";
import Icon from "../../../components/ds/Icon";
import { Button, Input } from "../../../components/ds";
import { useLang, t } from "../../../utils/lang";
import { requestPasswordReset } from "../../../lib/seekerStore";

export default function ForgotPasswordClient() {
  const [lang, setLang] = useLang();
  const [sent, setSent] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [remainingAttempts, setRemainingAttempts] = useState(null);
  const [errorInfo, setErrorInfo] = useState(null);

  const forgotSchema = Yup.object().shape({
    email: Yup.string()
      .email(t(lang, "Enter a valid email address."))
      .required(t(lang, "Enter a valid email address.")),
  });

  const formik = useFormik({
    initialValues: {
      email: "",
    },
    validationSchema: forgotSchema,
    onSubmit: async (values, { setSubmitting, setStatus }) => {
      setStatus(null);
      setErrorInfo(null);
      const email = values.email.trim();
      try {
        const res = await requestPasswordReset(email);
        const resData = res?.data || res;
        setSubmittedEmail(email);
        setRemainingAttempts(
          typeof resData?.remaining_attempts === "number" ? resData.remaining_attempts : null
        );
        setSent(true);
      } catch (err) {
        const statusCode = err?.status || err?.response?.status;
        const rawMsg = err?.message || t(lang, "Failed to send reset link. Please try again.");

        let type = "GENERAL";
        const lowerMsg = rawMsg.toLowerCase();
        if (statusCode === 404 || lowerMsg.includes("no account found")) {
          type = "NOT_FOUND";
        } else if (statusCode === 429 || lowerMsg.includes("limit reached")) {
          type = "RATE_LIMITED";
        } else if (
          statusCode === 400 &&
          (lowerMsg.includes("employer") || lowerMsg.includes("admin"))
        ) {
          type = "ROLE_MISMATCH";
        }

        setErrorInfo({
          type,
          message: rawMsg,
          email,
        });
        setStatus(rawMsg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <EditorialAuthShell
      lang={lang}
      setLang={setLang}
      app="seeker"
      asideTitle={t(lang, "Account Recovery")}
      asideText={t(lang, "We'll send a one-time 6-digit reset code to your registered candidate email.")}
      bullets={[
        t(lang, "Reset codes stay valid for 15 minutes."),
        t(lang, "For security, up to 3 attempts are permitted per window."),
      ]}
      asideLinkHref="/login"
      asideLinkLabel={t(lang, "Back to Login")}
    >
      {sent ? (
        <>
          <h1>{t(lang, "Check your email")}</h1>
          <p className="auth__lead">
            {t(lang, "A password reset link has been sent to")} <strong>{submittedEmail}</strong>.{" "}
            {t(lang, "The link is valid for 60 minutes.")}
          </p>

          {remainingAttempts !== null && (
            <div
              className={remainingAttempts > 0 ? "notice notice--success mt-4" : "notice notice--danger mt-4"}
            >
              {t(lang, "Daily reset requests remaining")}: {remainingAttempts} / 3 (LV-BR-0034)
            </div>
          )}

          <div className="form">
            <Link
              href={`/reset-password?email=${encodeURIComponent(submittedEmail)}`}
              className="button"
            >
              {t(lang, "Continue (open reset link)")}
            </Link>
          </div>

          <div className="auth__alt">
            {remainingAttempts === 0 ? (
              <p>
                {t(
                  lang,
                  "You have reached the maximum 3 reset requests for today (LV-BR-0034). Please check your inbox or try again in 24 hours."
                )}
              </p>
            ) : (
              <button
                type="button"
                className="text-link"
                style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }}
                onClick={() => {
                  setSent(false);
                  setErrorInfo(null);
                  formik.setStatus(null);
                }}
              >
                {t(lang, "Didn't receive the email? Try again")}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <h1>{t(lang, "Forgot your password?")}</h1>
          <p className="auth__lead">
            {t(lang, "Enter your email and we'll send you a link to reset it.")}
          </p>

          <form onSubmit={formik.handleSubmit} className="form" noValidate>
            <div>
              <div
                className="field"
                data-invalid={formik.touched.email && formik.errors.email ? "true" : undefined}
              >
                <label htmlFor="email">{t(lang, "Email")}</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formik.values.email}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="name@example.com"
                />
              </div>
              {formik.touched.email && formik.errors.email && (
                <p className="field-error" role="alert">
                  {formik.errors.email}
                </p>
              )}
            </div>

            {errorInfo?.type === "NOT_FOUND" ? (
              <div className="notice notice--danger" role="alert">
                <div>
                  <strong>{t(lang, "No account found")}</strong>: {errorInfo.message}
                </div>
                <div className="mt-2">
                  <Link
                    href={`/register?email=${encodeURIComponent(errorInfo.email)}`}
                    className="button button--secondary button--sm"
                  >
                    {t(lang, "Create an account with this email")} →
                  </Link>
                </div>
              </div>
            ) : errorInfo?.type === "RATE_LIMITED" ? (
              <div className="notice notice--warning" role="alert">
                <strong>{t(lang, "Limit Reached (LV-BR-0034)")}</strong>: {errorInfo.message}
              </div>
            ) : errorInfo?.type === "ROLE_MISMATCH" ? (
              <div className="notice" role="alert">
                <div>{errorInfo.message}</div>
                <div className="mt-2">
                  <a
                    href={`${EMPLOYER_URL}/forgot-password`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link"
                  >
                    {t(lang, "Go to Employer Portal")} ↗
                  </a>
                </div>
              </div>
            ) : formik.status ? (
              <div className="notice notice--danger" role="alert">
                {formik.status}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={formik.isSubmitting}
              className="button"
            >
              {formik.isSubmitting ? t(lang, "Sending...") : t(lang, "Send Reset Link")}
            </button>
          </form>
        </>
      )}
      <p className="auth__alt">
        <Link href="/login" className="text-link">
          {t(lang, "Back to Login")}
        </Link>
      </p>
    </EditorialAuthShell>
  );
}
