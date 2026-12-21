"use client";

import Link from "next/link";
import { useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { isValidEmail } from "@/utils/validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";

function ForgotPasswordPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setFieldError("auth.invalidEmail");
      return;
    }

    setFieldError("");
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) {
        const errorKey = result.error || "common.serverError";
        setFieldError(errorKey);
        toast.error(t(errorKey));
        return;
      }

      setIsSubmitted(true);
      toast.success(t(result.message));
    } catch {
      setFieldError("common.serverError");
      toast.error(t("common.serverError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card
      as="section"
      className="mx-auto max-w-md gap-0 rounded-3xl border border-border bg-surface p-6 shadow-lg shadow-black/5 sm:p-8"
    >
      <p className="text-sm font-bold text-primary">{t("auth.welcome")}</p>
      <h1 className="mb-3 mt-2 text-2xl font-black">
        {t("auth.forgotPasswordTitle")}
      </h1>
      <p className="mb-6 text-sm leading-7 text-muted-foreground">
        {t(
          isSubmitted
            ? "auth.resetRequestAccepted"
            : "auth.forgotPasswordDescription",
        )}
      </p>
      {!isSubmitted && (
        <form className="grid gap-4" noValidate onSubmit={submit}>
          <FormField
            label={t("auth.email")}
            labelClassName="text-sm font-bold text-foreground"
            error={fieldError ? t(fieldError) : undefined}
          >
            <Input
              autoComplete="email"
              className="h-12 rounded-xl bg-background px-4 py-3 text-sm font-normal text-foreground"
              required
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setFieldError("");
              }}
            />
          </FormField>
          <Button
            className="mt-2 h-auto min-h-12 rounded-xl px-5 py-3.5 font-bold shadow-sm"
            disabled={isSubmitting}
            size="lg"
            type="submit"
          >
            {t(isSubmitting ? "auth.sendingResetEmail" : "auth.sendResetEmail")}
          </Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link
          className="font-bold text-primary hover:underline"
          href="/signin"
        >
          {t("auth.backToSignIn")}
        </Link>
      </p>
      <Toaster />
    </Card>
  );
}

export default ForgotPasswordPage;
