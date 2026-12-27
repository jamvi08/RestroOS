"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthShell, DoorLink, FormCard, textLink } from "@/components/auth/AuthShell";
import { useT } from "@/i18n/client";
import { errorText } from "@/lib/utils";

/** Owners and managers: email and password. */
export default function LoginPage() {
  const router = useRouter();
  const t = useT();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const res = await signIn("credentials", { redirect: false, email, password });
      if (res?.error) throw new Error(t.auth.wrongEmailPassword);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(errorText(err, t.common.error));
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title={t.auth.ownerLogin}
      footer={
        <>
          {t.auth.newHere}{" "}
          <Link href="/signup" className={textLink}>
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
            <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{t.auth.password}</Label>
            <PasswordInput id="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading ? t.auth.loggingIn : t.auth.login}
          </Button>
        </form>
      </FormCard>

      <DoorLink href="/waiter/login" spice="patta" icon={<MessageCircle />}>
        {t.auth.waiterLogin}
      </DoorLink>
    </AuthShell>
  );
}
