"use client";

import { useSearchParams } from "next/navigation";

import { Suspense, useState } from "react";

import { signIn } from "next-auth/react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function RegisterForm() {
  const searchParams = useSearchParams();
  const rawNext = searchParams?.get("next") ?? null;
  const next = rawNext ? decodeURIComponent(rawNext) : undefined;
  const [email, setEmail] = useState("");
  const [clicked, setClicked] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#3E6259]">
      {/* White header with logo */}
      <header className="w-full bg-white px-6 py-4 shadow-sm">
        <img
          src="/_static/tcp-logo.svg"
          alt="The Clarity Practice"
          className="h-8 w-auto"
        />
      </header>

      {/* Green body with centred white card */}
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg sm:p-10">
          <div className="flex flex-col space-y-2">
            <h1
              className="text-3xl text-[#1A1A18]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Access The Clarity Practice
            </h1>
            <p className="text-sm text-[#1A1A18]/70">
              Enter your email to receive a secure sign-in link.
            </p>
          </div>

          <form
            className="mt-8 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setClicked(true);
              signIn("email", {
                email,
                redirect: false,
                ...(next && next.length > 0 ? { callbackUrl: next } : {}),
              }).then((res) => {
                if (res?.ok && !res?.error) {
                  setEmail("");
                  toast.success("Email sent — check your inbox!");
                } else {
                  toast.error("Error sending email — try again?");
                }
                setClicked(false);
              });
            }}
          >
            <Label className="sr-only" htmlFor="email">
              Email
            </Label>
            <Input
              id="email"
              placeholder="name@example.com"
              type="email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect="off"
              disabled={clicked}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={cn(
                "flex h-10 w-full rounded-md border-0 bg-white px-3 py-2 text-sm text-gray-900 ring-1 ring-gray-200 transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A89F68] disabled:cursor-not-allowed disabled:opacity-50",
              )}
            />
            <Button
              type="submit"
              loading={clicked}
              disabled={clicked}
              className="w-full bg-[#3E6259] text-white hover:bg-[#345249]"
            >
              Continue with Email
            </Button>
          </form>

          <p className="mt-8 text-xs text-[#1A1A18]/50">
            Access is restricted to authorised The Clarity Practice team members
            and invited clients.
          </p>
        </div>
      </main>
    </div>
  );
}

export default function Register() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
