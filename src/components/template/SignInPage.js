"use client";

import { signIn } from "next-auth/react";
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

function SignInPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const router = useRouter();

  const signinHandler = async (e) => {
    e.preventDefault();

    const errors = {};
    if (!isValidEmail(email)) errors.email = "auth.invalidEmail";
    if (!password) errors.password = "auth.passwordRequired";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res.error) {
        toast.error(t("auth.signinError"));
      } else {
        router.push("/");
      }
    } catch {
      toast.error(t("auth.signinError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      as="section"
      className="mx-auto max-w-md gap-0 rounded-3xl border border-border bg-surface p-6 shadow-lg shadow-black/5 sm:p-8"
    >
      <p className="text-sm font-bold text-primary">{t("auth.welcome")}</p>
      <h1 className="mb-6 mt-2 text-2xl font-black">{t("auth.signinTitle")}</h1>
      <form className="grid gap-4" noValidate onSubmit={signinHandler}>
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
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setFieldErrors((current) => ({ ...current, password: "" }));
            }}
          />
        </FormField>
        <Link
          className="justify-self-start text-sm font-semibold text-primary hover:underline"
          href="/forgot-password"
        >
          {t("auth.forgotPasswordLink")}
        </Link>
        {loading ? (
          <Loader />
        ) : (
          <Button
            className="mt-2 h-auto min-h-12 rounded-xl px-5 py-3.5 font-bold shadow-sm hover:-translate-y-0.5 hover:shadow-md"
            size="lg"
            type="submit"
          >
            {t("auth.signin")}
          </Button>
        )}
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t("auth.noAccount")}{" "}
        <Link className="font-bold text-primary hover:underline" href="/signup">
          {t("auth.signup")}
        </Link>
      </p>
    </Card>
  );
}

export default SignInPage;
