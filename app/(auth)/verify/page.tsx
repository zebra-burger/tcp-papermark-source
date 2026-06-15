import { Metadata } from "next";
import Link from "next/link";

import NotFound from "@/pages/404";

import { generateChecksum } from "@/lib/utils/generate-checksum";

import { Button } from "@/components/ui/button";

const data = {
  description: "Verify login to The Clarity Practice",
  title: "Verify | The Clarity Practice",
  url: "/verify",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://docs.theclaritypractice.asia"),
  title: data.title,
  description: data.description,
  openGraph: {
    title: data.title,
    description: data.description,
    url: data.url,
    siteName: "The Clarity Practice",
    images: [
      {
        url: "/_static/meta-image.png",
        width: 800,
        height: 600,
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: data.title,
    description: data.description,
    images: ["/_static/meta-image.png"],
  },
};

export default function VerifyPage({
  searchParams,
}: {
  searchParams: { verification_url?: string; checksum?: string };
}) {
  const { verification_url, checksum } = searchParams;

  if (!verification_url || !checksum) {
    return <NotFound />;
  }

  // Server-side validation
  const isValidVerificationUrl = (url: string, checksum: string): boolean => {
    try {
      const urlObj = new URL(url);
      if (urlObj.origin !== process.env.NEXTAUTH_URL) return false;
      const expectedChecksum = generateChecksum(url);
      return checksum === expectedChecksum;
    } catch {
      return false;
    }
  };

  if (!isValidVerificationUrl(verification_url, checksum)) {
    return <NotFound />;
  }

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
        <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-lg sm:p-10">
          <h1
            className="text-3xl text-[#1A1A18]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Confirm your sign-in
          </h1>
          <p className="mt-2 text-sm text-[#1A1A18]/70">
            Click the button below to finish signing in to The Clarity Practice.
          </p>

          <div className="mt-8">
            <Link href={verification_url}>
              <Button className="w-full bg-[#3E6259] text-white transition-colors hover:bg-[#345249]">
                Sign in to The Clarity Practice
              </Button>
            </Link>
          </div>

          <p className="mt-8 text-xs text-[#1A1A18]/50">
            Access is restricted to authorised The Clarity Practice team members
            and invited clients.
          </p>
        </div>
      </main>
    </div>
  );
}
