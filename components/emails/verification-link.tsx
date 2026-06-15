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

const VerificationLinkEmail = ({
  url = "https://docs.theclaritypractice.asia",
}: {
  url: string;
}) => {
  return (
    <Html>
      <Head />
      <Preview>Sign in to The Clarity Practice with a secure link</Preview>
      <Tailwind>
        <Body className="mx-auto my-auto bg-white font-sans">
          <Container className="mx-auto my-10 max-w-[500px] rounded border border-solid border-gray-200 px-10 py-5">
            <Section className="mt-4">
              <Img
                src={LOGO_URL}
                width="200"
                height="63"
                alt="The Clarity Practice"
                className="mx-auto mb-8"
              />
            </Section>
            <Text className="mx-0 my-7 p-0 text-center text-xl font-semibold text-black">
              Your sign-in link
            </Text>

            <Text className="text-sm leading-6 text-black">
              Please click the magic link below to sign in to your account.
            </Text>
            <Section className="my-8 text-center">
              <Button
                className="rounded text-center text-xs font-semibold text-white no-underline"
                href={url}
                style={{ padding: "12px 20px", backgroundColor: "#3E6259" }}
              >
                Sign in
              </Button>
            </Section>
            <Text className="text-sm leading-6 text-black">
              or copy and paste this URL into your browser:
            </Text>
            <Text className="max-w-sm flex-wrap break-words font-medium text-purple-600 no-underline">
              {url.replace(/^https?:\/\//, "")}
            </Text>
            <Footer />
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default VerificationLinkEmail;
