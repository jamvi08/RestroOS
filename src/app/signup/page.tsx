"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { AuthShell, FormCard } from "@/components/auth/AuthShell";
import { useT } from "@/i18n/client";

export default function SignupPage() {
  const router = useRouter();
  const t = useT();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || t.common.error);
      }

      // Login the user automatically
      const res = await signIn("credentials", {
        redirect: false,
        email: data.email,
        password: data.password,
      });

      if (res?.error) {
        throw new Error(res.error);
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title={t.auth.register}
      backLabel={t.common.back}
      footer={
        <>
          {t.auth.haveAccount}{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            {t.auth.login}
          </Link>
        </>
      }
    >

      <FormCard>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {error && <Notice>{error}</Notice>}

          <div className="space-y-2">
            <Label htmlFor="restaurantName">{t.auth.restaurantName}</Label>
            <Input id="restaurantName" name="restaurantName" placeholder="Sharma Dhaba" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ownerName">{t.auth.yourName}</Label>
            <Input id="ownerName" name="ownerName" autoComplete="name" placeholder="Ramesh Sharma" required />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="phone">{t.auth.phone}</Label>
              <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t.auth.email}</Label>
              <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">{t.auth.address}</Label>
            <Input id="address" name="address" autoComplete="street-address" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t.auth.createPassword}</Label>
            <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading ? t.auth.creating : t.auth.create}
          </Button>
        </form>
      </FormCard>
    </AuthShell>
  );
}
