import React from "react";

import {
  Body,
  Button,
  Container,
  Head,
  Html,
  Img,
  Preview,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";

import { EMAIL_LOGO_URL as LOGO_URL } from "@/lib/constants";

import { Footer } from "./shared/footer";

interface WelcomeEmailProps {
  name: string | null | undefined;
}

const WelcomeEmail = ({ name }: WelcomeEmailProps) => {
  const previewText = `Welcome to The Clarity Practice — secure document sharing`;

  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Tailwind>
        <Body className="mx-auto my-auto bg-white font-sans">
          <Container className="mx-auto my-10 w-[465px] p-5">
            <Section className="mt-4">
              <Img
                src={LOGO_URL}
                width="200"
                height="63"
                alt="The Clarity Practice"
                className="mx-auto mb-8"
              />
            </Section>
            <Text className="text-sm">
              Thanks for signing up{name && `, ${name}`}!
            </Text>
            <Text className="text-sm">
              This is your secure home for sharing proposals and documents with
              clients — and knowing exactly when they&apos;re opened.
            </Text>
            <Text className="text-sm">
              Here are a few things you can do to get started:
            </Text>
            <ul className="list-inside list-disc text-sm">
              <li>Turn your proposals and documents into shareable links</li>
              <li>Create secure client data rooms</li>
              <li>Protect links with email verification, passwords or expiry</li>
              <li>Watch page-by-page engagement insights in real time</li>
            </ul>
            <Section className="my-8 text-center">
              <Button
                className="rounded text-center text-xs font-semibold text-white no-underline"
                href={`${process.env.NEXT_PUBLIC_BASE_URL}/welcome`}
                style={{ padding: "12px 20px", backgroundColor: "#3E6259" }}
              >
                Get Started
              </Button>
            </Section>

            <Section className="mt-4">
              <Text className="text-sm">
                If you have any questions or feedback, just reply to this email.
              </Text>
              <Text className="text-sm text-gray-400">The Clarity Practice</Text>
            </Section>
            <Footer />
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default WelcomeEmail;
