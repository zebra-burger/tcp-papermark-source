// Passkey support via Hanko is not configured on this deployment.
// Exporting null so routes that import this module don't throw at load time.
// The passkey API routes guard against null before calling any methods.

import { tenant } from "@teamhanko/passkeys-next-auth-provider";

const hanko =
  process.env.HANKO_API_KEY && process.env.NEXT_PUBLIC_HANKO_TENANT_ID
    ? tenant({
        apiKey: process.env.HANKO_API_KEY,
        tenantId: process.env.NEXT_PUBLIC_HANKO_TENANT_ID,
      })
    : null;

export default hanko;
