"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormik } from "formik";
import * as Yup from "yup";
import EditorialAuthShell from "../../../components/auth/EditorialAuthShell";
import Icon from "../../../components/ds/Icon";
import { Button } from "../../../components/ds";
import OtpInput from "../../../components/ds/OtpInput";
import Toast, { useToast } from "../../../components/ds/Toast";
import { useLang, t, tr } from "../../../utils/lang";
import { getAuth, verifyEmail, sendVerificationCode } from "../../../lib/seekerStore";

const RESEND_SECONDS = 45;
const OTP_EXPIRY_SECONDS = 15 * 60; // 15 minutes (900 seconds)

export default function VerifyEmailClient() {
  const [lang, setLang] = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryEmail = searchParams?.get("email") || "";
  const rawRedirect = searchParams?.get("redirect") || "";
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "";

  const [email, setEmail] = useState("");
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [expirySeconds, setExpirySeconds] = useState(OTP_EXPIRY_SECONDS);
  const [deliveryWarning, setDeliveryWarning] = useState("");
  const [devCode, setDevCode] = useState("");
  const [toast, setToast] = useToast();

  useEffect(() => {
    const auth = getAuth();
    const authEmail = auth?.email || "";
    const target = (queryEmail || authEmail || "").trim();
    setEmail(target);
    const delivery = auth?.emailDelivery;
    if (delivery && delivery.emailDelivered === false) {
      setDeliveryWarning(
        delivery.warning ||
        tr(
          lang,
          "Không thể gửi email thực lúc này; mã xác thực đã được ghi vào console backend ở chế độ local.",
          "Email delivery is unavailable right now; verification code was logged to the backend console in local mode."
        )
      );
      setDevCode(delivery.devCode || "");
    }
  }, [queryEmail]);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  useEffect(() => {
    if (expirySeconds <= 0) return;
    const id = setTimeout(() => setExpirySeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(id);
  }, [expirySeconds]);

  const formatExpiryTime = (sec) => {
    const mins = Math.floor(sec / 60);
    const remainingSecs = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(remainingSecs).padStart(2, "0")}`;
  };

  const otpSchema = Yup.object().shape({
    code: Yup.string()
      .length(6, t(lang, "Enter the 6-digit code sent to your email."))
      .required(t(lang, "Enter the 6-digit code sent to your email.")),
  });

  const formik = useFormik({
    initialValues: {
      code: "",
    },
    validationSchema: otpSchema,
    onSubmit: async (values, { setSubmitting, setStatus }) => {
      setStatus(null);
      if (expirySeconds <= 0) {
        setStatus(t(lang, "This verification code has expired. Please request a new one."));
        setSubmitting(false);
        return;
      }
      const targetEmail = (email || "").trim().toLowerCase();
      if (!targetEmail) {
        setStatus(t(lang, "Email address is missing. Please register or sign in again."));
        setSubmitting(false);
        return;
      }
      try {
        await verifyEmail(targetEmail, values.code.trim());
        setToast(t(lang, "Email verified successfully!"));
        const nextUrl = safeRedirect
          ? `/onboarding?redirect=${encodeURIComponent(safeRedirect)}`
          : "/onboarding";
        setTimeout(() => router.push(nextUrl), 600);
      } catch (error) {
        const msg = error?.message || t(lang, "Invalid verification code.");
        setStatus(msg);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const applyDeliveryFeedback = (res, defaultSuccessMsg) => {
    if (res && res.email_delivered === false) {
      const warnMsg =
        res.warning ||
        tr(
          lang,
          "Không thể gửi email thực lúc này; mã xác thực đã được ghi vào console backend ở chế độ local.",
          "Email delivery is unavailable right now; verification code was logged to the backend console in local mode."
        );
      setDeliveryWarning(warnMsg);
      setDevCode(res.dev_code || "");
      setToast(warnMsg);
    } else {
      setDeliveryWarning("");
      setDevCode("");
      setToast(defaultSuccessMsg);
    }
  };

  const resend = async () => {
    const targetEmail = (email || "").trim().toLowerCase();
    if (!targetEmail) {
      setToast(t(lang, "Email address is required to send code."));
      return;
    }
    setSeconds(RESEND_SECONDS);
    setExpirySeconds(OTP_EXPIRY_SECONDS);
    try {
      const res = await sendVerificationCode(targetEmail);
      applyDeliveryFeedback(res, t(lang, "A new verification code has been sent to your email."));
    } catch (err) {
      setSeconds(0);
      const msg = err.message || t(lang, "Failed to send code. Please try again.");
      setDeliveryWarning(msg);
      setToast(msg);
    }
  };

  return (
    <>
      <EditorialAuthShell
        lang={lang}
        setLang={setLang}
        app="seeker"
        asideTitle={t(lang, "Verify Your Email")}
        asideText={t(lang, "Confirming your address keeps applications, recruiter replies, and salary alerts protected.")}
        bullets={[
          t(lang, "Codes remain valid for 15 minutes."),
          t(lang, "You can request a fresh code after the countdown ends."),
        ]}
        asideLinkHref="/login"
        asideLinkLabel={t(lang, "Back to Login")}
      >
        <h1>{t(lang, "Verify your email")}</h1>
        <p className="auth__lead">
          {t(lang, "We sent a 6-digit code to")}{" "}
          <strong>{email || t(lang, "your email")}</strong>.
        </p>

        {(deliveryWarning || devCode) && (
          <div className="notice notice--warning mt-4" role="status">
            {deliveryWarning && <div>{deliveryWarning}</div>}
            {devCode && (
              <div className="mt-2">
                {t(lang, "Verification code")}: <strong>{devCode}</strong>
              </div>
            )}
          </div>
        )}

        <form onSubmit={formik.handleSubmit} className="form" noValidate>
          <div
            className={expirySeconds > 0 ? "notice" : "notice notice--danger"}
            role="status"
          >
            {expirySeconds > 0
              ? `${t(lang, "Code expires in")}: ${formatExpiryTime(expirySeconds)}`
              : t(lang, "Code expired. Please request a new code.")}
          </div>

          <div className="otp">
            <OtpInput
              value={formik.values.code}
              onChange={(v) => {
                formik.setFieldValue("code", v);
                formik.setStatus(null);
              }}
            />
          </div>

          {formik.touched.code && formik.errors.code && (
            <p className="field-error" role="alert" style={{ textAlign: "center" }}>
              {formik.errors.code}
            </p>
          )}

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
            {formik.isSubmitting ? t(lang, "Verifying...") : t(lang, "Verify Email")}
          </button>
        </form>

        <div className="auth__alt">
          {seconds > 0 ? (
            <span>
              {t(lang, "Resend code in")} {seconds}s
            </span>
          ) : (
            <button
              type="button"
              onClick={resend}
              className="text-link"
              style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }}
            >
              {t(lang, "Resend code")}
            </button>
          )}
          <p className="field-help">
            {t(lang, "Verification codes are valid for 15 minutes.")}
          </p>
        </div>
      </EditorialAuthShell>
      <Toast msg={toast} />
    </>
  );
}
