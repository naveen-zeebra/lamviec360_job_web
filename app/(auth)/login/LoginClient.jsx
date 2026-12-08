"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useLang, t } from "../../../utils/lang";
import Toast, { useToast } from "../../../components/ds/Toast";
import EditorialAuthShell from "../../../components/auth/EditorialAuthShell";
import SocialAuthButtons from "../../../components/auth/SocialAuthButtons";
import { login } from "../../../lib/seekerStore";

export default function LoginClient() {
  const [lang, setLang] = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPw, setShowPw] = useState(false);
  const [toast, setToast] = useToast();

  const rawRedirect = searchParams.get("redirect") || searchParams.get("returnUrl") || "";
  const targetRedirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "/dashboard";

  const bullets = [
    t(lang, "One click apply using your profile."),
    t(lang, "Get relevant job recommendations."),
    t(lang, "Showcase profile to top companies."),
    t(lang, "Know application status on applied jobs.")
  ];

  const loginSchema = Yup.object().shape({
    email: Yup.string()
      .email(t(lang, "Please enter a valid email address"))
      .required(t(lang, "Please enter your email")),
    password: Yup.string().required(t(lang, "Please enter your password")),
  });

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validationSchema: loginSchema,
    onSubmit: async (values, { setSubmitting, setStatus }) => {
      setStatus(null);
      try {
        await login(values.email.trim(), values.password);
        router.push(targetRedirect);
      } catch (error) {
        setStatus(error.message || t(lang, "Incorrect email or password."));
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <>
      <EditorialAuthShell
        lang={lang}
        setLang={setLang}
        app="seeker"
        asideTitle={t(lang, "New to LàmViệc360?")}
        asideText={t(lang, "Create a candidate profile once to apply cleanly and track every response.")}
        bullets={bullets}
        asideLinkHref={rawRedirect ? `/register?redirect=${encodeURIComponent(targetRedirect)}` : "/register"}
        asideLinkLabel={t(lang, "Register for Free")}
        secondaryLinkHref="/jobs"
        secondaryLinkLabel={t(lang, "Browse verified jobs")}
      >
        <h1>{t(lang, "Login")}</h1>
        <p className="auth__lead">
          {t(lang, "Sign in with your candidate email and password to track applications and saved roles.")}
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
                  autoComplete="current-password"
                  value={formik.values.password}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="••••••••"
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

          {formik.status && (
            <div
              role="alert"
              className={
                formik.status.toLowerCase().includes("verify") ||
                formik.status.toLowerCase().includes("activate")
                  ? "notice notice--warning"
                  : "notice notice--danger"
              }
            >
              <div>{formik.status}</div>
              {(formik.status.toLowerCase().includes("verify") ||
                formik.status.toLowerCase().includes("activate")) && (
                <div className="mt-2">
                  <Link
                    href={`/verify-email?email=${encodeURIComponent(formik.values.email.trim())}`}
                    className="text-link"
                  >
                    {t(lang, "Click here to verify your email address →")}
                  </Link>
                </div>
              )}
            </div>
          )}

          <div className="form-row-between">
            <span />
            <Link href="/forgot-password" className="text-link">
              {t(lang, "Forgot Password?")}
            </Link>
          </div>

          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="button lv-reg-submit"
          >
            {formik.isSubmitting ? t(lang, "Logging in...") : t(lang, "Login")}
          </button>

          <div className="divider">
            <span>{t(lang, "or continue with")}</span>
          </div>

          <SocialAuthButtons
            layout="grid"
            actionText="Sign in with"
            targetRedirect={targetRedirect}
            onSuccess={(_provider, result) => {
              if (result?.is_new_user || result?.requires_onboarding) {
                router.push(
                  rawRedirect
                    ? `/onboarding?redirect=${encodeURIComponent(targetRedirect)}`
                    : "/onboarding"
                );
                return;
              }
              router.push(targetRedirect);
            }}
            onError={(msg) => {
              setToast(msg);
              if (formik && formik.setStatus) formik.setStatus(msg);
            }}
          />
        </form>

        <p className="auth__alt">
          {t(lang, "New to LàmViệc360?")}{" "}
          <Link
            href={rawRedirect ? `/register?redirect=${encodeURIComponent(targetRedirect)}` : "/register"}
            className="text-link"
          >
            {t(lang, "Register for Free")}
          </Link>
        </p>
      </EditorialAuthShell>
      <Toast msg={toast} />
    </>
  );
}
