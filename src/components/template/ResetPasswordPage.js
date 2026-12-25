"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/i18n/LanguageContext";
import { validateNewPassword } from "@/utils/validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";

function ResetPasswordPage({ token }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [tokenState, setTokenState] = useState(token ? "checking" : "invalid");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();
    fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "validate", token }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          const nextState =
            result.error === "auth.resetTokenExpired"
              ? "expired"
              : result.error === "auth.resetRequestThrottled"
                ? "throttled"
                : result.error === "common.serverError"
                  ? "error"
                  : "invalid";
          setTokenState(nextState);
          return;
        }
        setTokenState("valid");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setTokenState("error");
      });
    return () => controller.abort();
  }, [token]);

  const submit = async (event) => {
    event.preventDefault();
    const errors = {};
    const passwordValidation = validateNewPassword(password);
    if (passwordValidation.error) {
      errors.password = passwordValidation.error;
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = "auth.passwordMismatch";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (
          result.error === "auth.resetTokenExpired" ||
          result.error === "auth.resetTokenInvalid"
        ) {
          setTokenState(
            result.error === "auth.resetTokenExpired" ? "expired" : "invalid",
          );
        }
        toast.error(t(result.error || "common.serverError"));
        return;
      }

      setTokenState("complete");
      toast.success(t(result.message));
      window.setTimeout(() => router.replace("/signin"), 1800);
    } catch {
      toast.error(t("common.serverError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  let tokenMessage = "";
  if (tokenState === "checking") tokenMessage = "auth.checkingResetToken";
  if (tokenState === "expired") tokenMessage = "auth.resetTokenExpired";
  if (tokenState === "invalid") tokenMessage = "auth.resetTokenInvalid";
  if (tokenState === "error") tokenMessage = "common.serverError";
  if (tokenState === "throttled") tokenMessage = "auth.resetRequestThrottled";
  if (tokenState === "complete") tokenMessage = "auth.passwordResetSuccess";

  return (
    <Card
      as="section"
      className="mx-auto max-w-md gap-0 rounded-3xl border border-border bg-surface p-6 shadow-lg shadow-black/5 sm:p-8"
    >
      <p className="text-sm font-bold text-primary">{t("auth.welcome")}</p>
      <h1 className="mb-3 mt-2 text-2xl font-black">
        {t("auth.resetPasswordTitle")}
      </h1>
      {tokenState !== "valid" ? (
        <div aria-live="polite">
          <p
            className={`text-sm leading-7 ${
              tokenState === "invalid" ||
              tokenState === "expired" ||
              tokenState === "error"
                ? "text-destructive"
                : "text-muted-foreground"
            }`}
            role={
              tokenState === "invalid" || tokenState === "expired"
                ? "alert"
                : "status"
            }
          >
            {t(tokenMessage)}
          </p>
          {(tokenState === "expired" || tokenState === "invalid") && (
            <Button asChild className="mt-4 h-auto rounded-xl px-4 py-3">
              <Link href="/forgot-password">
                {t("auth.requestNewResetLink")}
              </Link>
            </Button>
          )}
          {tokenState === "complete" && (
            <p className="mt-3 text-sm text-muted-foreground">
              {t("auth.redirectingToSignIn")}
            </p>
          )}
        </div>
      ) : (
        <form className="mt-3 grid gap-4" noValidate onSubmit={submit}>
          <FormField
            label={t("auth.newPassword")}
            labelClassName="text-sm font-bold text-foreground"
            error={fieldErrors.password ? t(fieldErrors.password) : undefined}
          >
            <Input
              autoComplete="new-password"
              className="h-12 rounded-xl bg-background px-4 py-3 text-sm text-foreground"
              maxLength={128}
              minLength={8}
              required
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setFieldErrors((current) => ({ ...current, password: "" }));
              }}
            />
          </FormField>
          <FormField
            label={t("auth.confirmPassword")}
            labelClassName="text-sm font-bold text-foreground"
            error={
              fieldErrors.confirmPassword
                ? t(fieldErrors.confirmPassword)
                : undefined
            }
          >
            <Input
              autoComplete="new-password"
              className="h-12 rounded-xl bg-background px-4 py-3 text-sm text-foreground"
              maxLength={128}
              minLength={8}
              required
              type="password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setFieldErrors((current) => ({
                  ...current,
                  confirmPassword: "",
                }));
              }}
            />
          </FormField>
          <Button
            className="mt-2 h-auto min-h-12 rounded-xl px-5 py-3.5 font-bold shadow-sm"
            disabled={isSubmitting}
            size="lg"
            type="submit"
          >
            {t(isSubmitting ? "auth.resettingPassword" : "auth.resetPassword")}
          </Button>
        </form>
      )}
      {tokenState !== "complete" && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link
            className="font-bold text-primary hover:underline"
            href="/signin"
          >
            {t("auth.backToSignIn")}
          </Link>
        </p>
      )}
    </Card>
  );
}

export default ResetPasswordPage;
