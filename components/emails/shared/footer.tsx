import { Hr, Section, Text } from "@react-email/components";

export const Footer = ({
  withAddress = false,
  footerText = "This is an automated message from The Clarity Practice. This inbox is not monitored — for help, contact hello@theclaritypractice.asia.",
}: {
  withAddress?: boolean;
  footerText?: string | React.ReactNode;
}) => {
  return (
    <>
      <Hr />
      <Section className="text-gray-400">
        <Text className="text-xs">
          © {new Date().getFullYear()} The Clarity Practice PTE. LTD. All rights
          reserved.{" "}
          {withAddress && (
            <>
              <br />
              Singapore
            </>
          )}
        </Text>
        <Text className="text-xs">{footerText}</Text>
      </Section>
    </>
  );
};
