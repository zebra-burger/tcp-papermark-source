import { Metadata } from "next";

import RegisterClient from "./page-client";

const data = {
  description: "Sign up for The Clarity Practice",
  title: "Sign up | The Clarity Practice",
  url: "/register",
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

export default function RegisterPage() {
  return <RegisterClient />;
}
