type MonnifyEnvelope<T> = {
  requestSuccessful?: boolean;
  responseMessage?: string;
  responseCode?: string;
  responseBody?: T;
};

type NinResponse = {
  firstName?: string;
  lastName?: string;
  ninInformationMatch?: boolean;
};

export type NinVerificationResult =
  | { ok: true; mode: "development" | "production" }
  | { ok: false; reason: "mismatch" | "unavailable" };

function getConfig() {
  const configuredMode = process.env.NIN_VERIFICATION_MODE;
  const mode = configuredMode || (process.env.NODE_ENV === "development" ? "development" : "production");
  if (mode !== "development" && mode !== "production") {
    throw new Error("NIN verification configuration: NIN_VERIFICATION_MODE must be development or production.");
  }
  return mode;
}

function normalizeName(value: string | undefined): string {
  return (value ?? "").toLocaleLowerCase("en-NG").replace(/[^a-z]/g, "");
}

export async function verifyNin(nin: string, fullName: string): Promise<NinVerificationResult> {
  const mode = getConfig();
  if (!/^\d{11}$/.test(nin)) return { ok: false, reason: "mismatch" };

  // Development mode deliberately verifies only the 11-digit format so the app can
  // be exercised before Monnify's NIN service is enabled. Never use this in production.
  if (mode === "development") return { ok: true, mode };

  const apiKey = process.env.MONNIFY_API_KEY;
  const secretKey = process.env.MONNIFY_SECRET_KEY;
  if (!apiKey || !secretKey) {
    throw new Error("NIN verification configuration: Add MONNIFY_API_KEY and MONNIFY_SECRET_KEY for production mode.");
  }
  const baseUrl = "https://api.monnify.com";
  const basic = Buffer.from(`${apiKey}:${secretKey}`).toString("base64");

  try {
    const authResponse = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(12_000),
    });
    const auth = await authResponse.json() as MonnifyEnvelope<{ accessToken?: string }>;
    const token = auth.requestSuccessful && auth.responseCode === "0" ? auth.responseBody?.accessToken : undefined;
    if (!authResponse.ok || !token) return { ok: false, reason: "unavailable" };

    const verifyResponse = await fetch(`${baseUrl}/api/v1/vas/nin-verification`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ nin }),
      signal: AbortSignal.timeout(20_000),
    });
    const result = await verifyResponse.json() as MonnifyEnvelope<NinResponse>;
    if (!verifyResponse.ok || !result.requestSuccessful || result.responseCode !== "0" || !result.responseBody) {
      return { ok: false, reason: "unavailable" };
    }

    const ninData = result.responseBody;
    const userParts = fullName.trim().split(/\s+/);
    const userFirstName = normalizeName(userParts[0]);
    const userLastName = normalizeName(userParts.length > 1 ? userParts[userParts.length - 1] : "");
    const namesMatch = normalizeName(ninData.firstName) === userFirstName
      && normalizeName(ninData.lastName) === userLastName;

    return ninData.ninInformationMatch === true && namesMatch
      ? { ok: true, mode }
      : { ok: false, reason: "mismatch" };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("NIN verification configuration:")) throw error;
    return { ok: false, reason: "unavailable" };
  }
}
