import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabase, type DbUser } from "@/lib/supabase";
import { getAccessTokenFromCookies, sanitizeUser } from "@/lib/auth-helpers";
import { verifyAccessToken } from "@/lib/jwt";

const ProfileSchema = z.object({
  accountType: z.enum(["individual", "business"]),
  phone: z.string().max(30),
  whatsappNotifications: z.boolean(),
  photoUrl: z.string().max(2_000_000).nullable(),
  locationLabel: z.string().max(200),
  locationState: z.string().max(100),
  locationCity: z.string().max(100),
  locationStreet: z.string().max(200),
  locationInstructions: z.string().max(1000),
  // This value is always replaced with the server-side verification status below.
  ninVerified: z.boolean().optional(),
  payoutBankName: z.string().max(100),
  payoutAccountNumber: z.string().max(30),
  payoutAccountName: z.string().max(150),
  businessName: z.string().max(150),
  businessRegNumber: z.string().max(80),
  businessAddress: z.string().max(300),
});

export async function PUT(request: NextRequest) {
  try {
    const token = await getAccessTokenFromCookies();
    const payload = token ? await verifyAccessToken(token) : null;
    if (!payload) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const parsed = ProfileSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid profile." }, { status: 422 });

    const supabase = getSupabase();
    const { data, error } = await supabase.from("users").select().eq("id", payload.sub).eq("is_active", true).single();
    if (error || !data) return NextResponse.json({ error: "User not found." }, { status: 404 });
    const user = data as unknown as DbUser;
    if (!user.role.includes("owner")) return NextResponse.json({ error: "Owner account required." }, { status: 403 });

    const profile = { ...parsed.data, ninVerified: user.verification_status === "verified" };
    const profileCompleted = !!profile.phone && !!profile.locationLabel && !!profile.photoUrl
      && profile.ninVerified && !!profile.payoutBankName && !!profile.payoutAccountNumber;
    const { data: updated, error: updateError } = await supabase.from("users").update({
      profile,
      phone: profile.phone || user.phone,
      profile_photo: profile.photoUrl,
      location: profile.locationLabel || user.location,
      profile_completed: profileCompleted,
    }).eq("id", user.id).select().single();
    if (updateError || !updated) {
      console.error("[owner/profile] Save error:", updateError);
      return NextResponse.json({ error: "Could not save your owner profile. Please try again." }, { status: 500 });
    }
    return NextResponse.json({ user: sanitizeUser(updated as unknown as DbUser) });
  } catch (error) {
    console.error("[owner/profile] Unexpected error:", error);
    return NextResponse.json({ error: "Could not save your owner profile. Please try again." }, { status: 500 });
  }
}
