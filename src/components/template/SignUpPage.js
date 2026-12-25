"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import Loader from "../module/Loader";
import { useLanguage } from "@/i18n/LanguageContext";
import { isValidEmail } from "@/utils/validation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";

function SignUpPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rePassword, setRePassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const router = useRouter();

  const signupHandler = async (e) => {
    e.preventDefault();

    const errors = {};
    if (!isValidEmail(email)) errors.email = "auth.invalidEmail";
    if (password.length < 8) {
      errors.password = "auth.passwordTooShort";
    } else if (new TextEncoder().encode(password).length > 72) {
      errors.password = "auth.passwordTooLong";
    }
    if (password !== rePassword) {
      errors.rePassword = "auth.passwordMismatch";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.status === 201) {
        router.push("/signin");
      } else {
        toast.error(t(data.error || "auth.signupError"));
      }
    } catch {
      toast.error(t("auth.signupError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      as="section"
      className="mx-auto max-w-md gap-0 rounded-3xl border border-border bg-surface p-6 shadow-lg shadow-black/5 sm:p-8"
    >
      <p className="text-sm font-bold text-primary">
        {t("auth.signupEyebrow")}
      </p>
      <h1 className="mb-6 mt-2 text-2xl font-black">{t("auth.signupTitle")}</h1>
      <form className="grid gap-4" noValidate onSubmit={signupHandler}>
        <FormField
          label={t("auth.email")}
          labelClassName="text-sm font-bold text-foreground"
          error={fieldErrors.email ? t(fieldErrors.email) : undefined}
        >
          <Input
            className="h-12 rounded-xl bg-background px-4 py-3 text-sm font-normal text-foreground"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldErrors((current) => ({ ...current, email: "" }));
            }}
          />
        </FormField>
        <FormField
          label={t("auth.password")}
          labelClassName="text-sm font-bold text-foreground"
          error={fieldErrors.password ? t(fieldErrors.password) : undefined}
        >
          <Input
            className="h-12 rounded-xl bg-background px-4 py-3 text-sm font-normal text-foreground"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setFieldErrors((current) => ({
                ...current,
                password: "",
                rePassword: "",
              }));
            }}
          />
        </FormField>
        <FormField
          label={t("auth.confirmPassword")}
          labelClassName="text-sm font-bold text-foreground"
          error={fieldErrors.rePassword ? t(fieldErrors.rePassword) : undefined}
        >
          <Input
            className="h-12 rounded-xl bg-background px-4 py-3 text-sm font-normal text-foreground"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={rePassword}
            onChange={(e) => {
              setRePassword(e.target.value);
              setFieldErrors((current) => ({ ...current, rePassword: "" }));
            }}
          />
        </FormField>
        {loading ? (
          <Loader />
        ) : (
          <Button
            className="mt-2 h-auto min-h-12 rounded-xl px-5 py-3.5 font-bold shadow-sm hover:-translate-y-0.5 hover:shadow-md"
            size="lg"
            type="submit"
          >
            {t("auth.signup")}
          </Button>
        )}
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t("auth.hasAccount")}{" "}
        <Link className="font-bold text-primary hover:underline" href="/signin">
          {t("auth.signin")}
        </Link>
      </p>
    </Card>
  );
}

export default SignUpPage;
