"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useFormik } from "formik";
import * as Yup from "yup";
import EditorialAuthShell from "../../../components/auth/EditorialAuthShell";
import Icon from "../../../components/ds/Icon";
import { Button, Input } from "../../../components/ds";
import { useLang, t } from "../../../utils/lang";
import { completePasswordReset, getAuth } from "../../../lib/seekerStore";

function strength(pw) {
  let score = 0;
  if (!pw) return 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 3);
}

const LABELS = ["Weak", "Fair", "Good", "Strong"];
const COLORS = ["var(--color-error)", "var(--color-warning)", "var(--blue-500)", "var(--color-success)"];

export default function ResetPasswordClient() {
  const [lang, setLang] = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlToken = searchParams?.get("token") || "";
  const urlEmail = searchParams?.get("email") || "";

  const [done, setDone] = useState(false);

  const resetSchema = Yup.object().shape({
    email: Yup.string()
      .email(t(lang, "Enter a valid email address."))
      .required(t(lang, "Email address is required.")),
    token: Yup.string().required(t(lang, "Verification code or reset token is required.")),
    pw: Yup.string()
      .min(8, t(lang, "Password must be at least 8 characters."))
      .required(t(lang, "Password must be at least 8 characters.")),
    confirm: Yup.string()
      .oneOf([Yup.ref("pw"), null], t(lang, "Passwords do not match."))
      .required(t(lang, "Please confirm your password.")),
  });

  const formik = useFormik({
    initialValues: {
      email: urlEmail || getAuth()?.email || "",
      token: urlToken || "",
      pw: "",
      confirm: "",
    },
    enableReinitialize: false,
    validationSchema: resetSchema,
    onSubmit: async (values, { setSubmitting, setStatus }) => {
      setStatus(null);
      try {
        await completePasswordReset({
          token: values.token.trim(),
          email: values.email.trim(),
          code: values.token.trim(),
          newPassword: values.pw,
        });
        setDone(true);
        setTimeout(() => router.push("/login"), 1500);
      } catch (err) {
        setStatus(err.message || t(lang, "Invalid or expired reset token/code. Please request a new link."));
      } finally {
        setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    if (urlToken && !formik.values.token) {
      formik.setFieldValue("token", urlToken);
    }
    if (urlEmail && !formik.values.email) {
      formik.setFieldValue("email", urlEmail);
    }
  }, [urlToken, urlEmail]);

  const s = strength(formik.values.pw);

  return (
    <EditorialAuthShell
      lang={lang}
      setLang={setLang}
      app="seeker"
      asideTitle={t(lang, "Set a New Password")}
      asideText={t(lang, "Use the 6-digit verification code from your inbox or your recovery link.")}
      bullets={[
        t(lang, "Combine upper and lower case letters, numbers, and symbols."),
        t(lang, "Avoid reusing passwords from other services."),
      ]}
      asideLinkHref="/login"
      asideLinkLabel={t(lang, "Back to Login")}
    >
      {done ? (
        <div className="notice notice--success" role="status">
          <h1>{t(lang, "Password updated")}</h1>
          <p className="auth__lead">
            {t(lang, "Your password has been reset successfully. Redirecting you to login...")}
          </p>
        </div>
      ) : (
        <>
          <h1>{t(lang, "Set a new password")}</h1>
          <p className="auth__lead">
            {t(lang, "Enter your email, reset code or token, and choose a new password.")}
          </p>

          <form onSubmit={formik.handleSubmit} className="form" noValidate>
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

            <div>
              <div
                className="field"
                data-invalid={formik.touched.token && formik.errors.token ? "true" : undefined}
              >
                <label htmlFor="token">{t(lang, "Reset Code / Token")}</label>
                <input
                  id="token"
                  name="token"
                  type="text"
                  value={formik.values.token}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder={t(lang, "6-digit code or reset token from email")}
                />
              </div>
              {urlToken && (
                <p className="field-help" style={{ color: "var(--success)" }}>
                  ✓ {t(lang, "Reset token loaded from link")}
                </p>
              )}
              {formik.touched.token && formik.errors.token && (
                <p className="field-error" role="alert">
                  {formik.errors.token}
                </p>
              )}
            </div>

            <div>
              <div
                className="field"
                data-invalid={formik.touched.pw && formik.errors.pw ? "true" : undefined}
              >
                <label htmlFor="pw">{t(lang, "New password")}</label>
                <input
                  id="pw"
                  name="pw"
                  type="password"
                  autoComplete="new-password"
                  value={formik.values.pw}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="••••••••"
                />
              </div>
              {formik.values.pw && (
                <>
                  <div className="strength" data-level={Math.min(3, Math.max(1, s + 1))} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <p className="field-help" style={{ color: COLORS[s] }}>
                    {t(lang, LABELS[s])}
                  </p>
                </>
              )}
              {formik.touched.pw && formik.errors.pw && (
                <p className="field-error" role="alert">
                  {formik.errors.pw}
                </p>
              )}
            </div>

            <div>
              <div
                className="field"
                data-invalid={formik.touched.confirm && formik.errors.confirm ? "true" : undefined}
              >
                <label htmlFor="confirm">{t(lang, "Confirm new password")}</label>
                <input
                  id="confirm"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  value={formik.values.confirm}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="••••••••"
                />
              </div>
              {formik.touched.confirm && formik.errors.confirm && (
                <p className="field-error" role="alert">
                  {formik.errors.confirm}
                </p>
              )}
            </div>

            {formik.status && (
              <div className="notice notice--danger" role="alert">
                {formik.status}
              </div>
            )}

            <button
              type="submit"
              disabled={formik.isSubmitting}
              className="button"
            >
              {formik.isSubmitting ? t(lang, "Updating Password...") : t(lang, "Update Password")}
            </button>
          </form>

          <p className="auth__alt">
            <Link href="/forgot-password" className="text-link">
              {t(lang, "Resend reset link")}
            </Link>
            {" · "}
            <Link href="/login" className="text-link">
              {t(lang, "Back to Login")}
            </Link>
          </p>
        </>
      )}
    </EditorialAuthShell>
  );
}

