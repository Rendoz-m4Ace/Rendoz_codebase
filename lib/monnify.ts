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
  | { ok: true }
  | { ok: false; reason: "mismatch" | "unavailable" };

function getConfig() {
  const apiKey = process.env.MONNIFY_API_KEY;
  const secretKey = process.env.MONNIFY_SECRET_KEY;
  const baseUrl = (process.env.MONNIFY_BASE_URL || "https://sandbox.monnify.com").replace(/\/$/, "");
  if (!apiKey || !secretKey) throw new Error("Monnify NIN verification is not configured.");
  if (baseUrl !== "https://sandbox.monnify.com" && baseUrl !== "https://api.monnify.com") {
    throw new Error("MONNIFY_BASE_URL must be Monnify's sandbox or live API URL.");
  }
  return { apiKey, secretKey, baseUrl };
}

function normalizeName(value: string | undefined): string {
  return (value ?? "").toLocaleLowerCase("en-NG").replace(/[^a-z]/g, "");
}

export async function verifyMonnifyNin(nin: string, fullName: string): Promise<NinVerificationResult> {
  const { apiKey, secretKey, baseUrl } = getConfig();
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
      ? { ok: true }
      : { ok: false, reason: "mismatch" };
  } catch (error) {
    if (error instanceof Error && error.message.includes("Monnify NIN verification is not configured")) throw error;
    return { ok: false, reason: "unavailable" };
  }
}
