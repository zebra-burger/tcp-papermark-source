"use client";

import { useSearchParams } from "next/navigation";

import { Suspense, useState } from "react";

import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { z } from "zod";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function LoginForm() {
  const searchParams = useSearchParams();
  const rawNext = searchParams?.get("next") ?? null;
  const next = rawNext ? decodeURIComponent(rawNext) : undefined;

  const [clickedEmail, setClickedEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [emailButtonText, setEmailButtonText] = useState("Continue with Email");

  const emailSchema = z
    .string()
    .trim()
    .toLowerCase()
    .min(3, { message: "Please enter a valid email." })
    .email({ message: "Please enter a valid email." });

  const emailValidation = emailSchema.safeParse(email);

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
              Sign in
            </h1>
            <p className="text-sm text-[#1A1A18]/70">
              Enter your email and we&apos;ll send you a secure sign-in link.
            </p>
          </div>

          <form
            className="mt-8 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!emailValidation.success) {
                toast.error(emailValidation.error.errors[0].message);
                return;
              }
              setClickedEmail(true);
              signIn("email", {
                email: emailValidation.data,
                redirect: false,
                ...(next && next.length > 0 ? { callbackUrl: next } : {}),
              }).then((res) => {
                if (res?.ok && !res?.error) {
                  setEmail("");
                  setEmailButtonText("Email sent — check your inbox!");
                  toast.success("Email sent — check your inbox!");
                } else {
                  setEmailButtonText("Error sending email — try again?");
                  toast.error("Error sending email — try again?");
                }
                setClickedEmail(false);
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
              disabled={clickedEmail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={cn(
                "flex h-10 w-full rounded-md border-0 bg-white px-3 py-2 text-sm text-gray-900 ring-1 transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A89F68] disabled:cursor-not-allowed disabled:opacity-50",
                email.length > 0 && !emailValidation.success
                  ? "ring-red-500"
                  : "ring-gray-200",
              )}
            />
            <Button
              type="submit"
              loading={clickedEmail}
              disabled={!emailValidation.success || clickedEmail}
              className="w-full bg-[#3E6259] text-white hover:bg-[#345249]"
            >
              {emailButtonText}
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

export default function Login() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
