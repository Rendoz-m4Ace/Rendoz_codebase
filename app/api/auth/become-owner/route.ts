import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabase, type DbUser } from "@/lib/supabase";
import {
  sanitizeUser,
  issueTokenPair,
  setAuthCookies,
  getAccessTokenFromCookies,
} from "@/lib/auth-helpers";
import { verifyAccessToken } from "@/lib/jwt";
import { verifyNin } from "@/lib/monnify";

// ── Validation schema ────────────────────────────────────────────────────────

const BecomeOwnerSchema = z.object({
  nin: z
    .string()
    .length(11, "NIN must be exactly 11 digits")
    .regex(/^\d{11}$/, "NIN must contain only digits")
    .optional(),
  location: z
    .string()
    .min(2, "Location must be at least 2 characters")
    .max(100, "Location is too long")
    .trim()
    .optional(),
});

// ── Handler ──────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    // Require authentication
    const accessToken = await getAccessTokenFromCookies();
    if (!accessToken) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const payload = await verifyAccessToken(accessToken);
    if (!payload) {
      return NextResponse.json(
        { error: "Session expired. Please log in again." },
        { status: 401 }
      );
    }

    // Require email verification
    if (!payload.is_email_verified) {
      return NextResponse.json(
        { error: "Please verify your email address before listing assets." },
        { status: 403 }
      );
    }

    // Parse optional body
    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      // Empty body is fine — nin and location are optional
    }

    const parsed = BecomeOwnerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 422 }
      );
    }

    const { nin, location } = parsed.data;
    const supabase = getSupabase();

    // Fetch current user
    const { data: rawUser, error: fetchError } = await supabase
      .from("users")
      .select()
      .eq("id", payload.sub)
      .eq("is_active", true)
      .single();

    if (fetchError || !rawUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const user = rawUser as unknown as DbUser;

    let ninVerified = false;
    let ninMode: "development" | "production" | null = null;
    if (nin) {
      const verification = await verifyNin(nin, user.full_name);
      if (!verification.ok) {
        return NextResponse.json(
          { error: verification.reason === "mismatch"
            ? "The NIN details do not match the name on your account. Check your details and try again."
            : "NIN verification is temporarily unavailable. Please try again later." },
          { status: verification.reason === "mismatch" ? 422 : 503 }
        );
      }
      ninVerified = true;
      ninMode = verification.mode;
    }

    // Build update payload
    const updateData: Record<string, unknown> = {
      role: user.role.includes("owner") ? user.role : [...user.role, "owner"],
    };

    if (nin) {
      updateData.nin = nin;
      updateData.nin_submitted_at = new Date().toISOString();
      updateData.verification_status = ninVerified ? "verified" : "pending";
    }

    if (location) {
      updateData.location = location;
    }

    // Update user
    const { data: rawUpdated, error: updateError } = await supabase
      .from("users")
      .update(updateData)
      .eq("id", user.id)
      .select()
      .single();

    if (updateError || !rawUpdated) {
      console.error("[become-owner] Update error:", updateError);
      return NextResponse.json(
        { error: "Failed to update account. Please try again." },
        { status: 500 }
      );
    }

    const updatedUser = rawUpdated as unknown as DbUser;

    // Re-issue tokens so "owner" role is in the JWT
    const { accessToken: newAccess, refreshToken: newRefresh } =
      await issueTokenPair(updatedUser);

    const response = NextResponse.json(
      {
        message: nin
          ? ninMode === "development"
            ? "The 11-digit NIN format was accepted in development mode. Owner profile unlocked for testing."
            : "Your NIN was verified by Monnify and saved to your owner account."
          : "Owner account activated.",
        user: sanitizeUser(updatedUser),
      },
      { status: 200 }
    );

    return setAuthCookies(response, newAccess, newRefresh);
  } catch (err) {
    console.error("[become-owner] Unexpected error:", err);
    if (err instanceof Error && err.message.startsWith("NIN verification configuration:")) {
      return NextResponse.json(
        { error: err.message.replace("NIN verification configuration: ", "") },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
