"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { AuthShell, FormCard } from "@/components/auth/AuthShell";
import { useT } from "@/i18n/client";

export default function LoginPage() {
  const router = useRouter();
  const t = useT();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Owner / manager sign in with email + password
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        throw new Error(t.auth.wrongEmailPassword);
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
      title={t.auth.ownerLogin}
      backLabel={t.common.back}
      footer={
        <>
          {t.auth.newHere}{" "}
          <Link href="/signup" className="font-semibold text-primary hover:underline">
            {t.auth.registerLink}
          </Link>
        </>
      }
    >

      <FormCard>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {error && <Notice>{error}</Notice>}

          <div className="space-y-2">
            <Label htmlFor="email">{t.auth.email}</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t.auth.password}</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading ? t.auth.loggingIn : t.auth.login}
          </Button>
        </form>
      </FormCard>

      <Link
        href="/waiter/login"
        className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-success"
      >
        <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
          <MessageCircle className="size-6" />
        </span>
        <span className="flex-1 text-base font-semibold text-foreground">{t.auth.waiterLogin}</span>
        <ChevronRight className="size-5 text-muted-foreground" />
      </Link>
    </AuthShell>
  );
}
