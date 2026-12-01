import { randomBytes } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { hashPassword, isValidNigerianPhone, issueTokenPair, sanitizeUser, setAuthCookies } from '@/lib/auth-helpers';
import { getSupabase, type DbUser, type UserRole } from '@/lib/supabase';

const InputSchema = z.object({
  credential: z.string().min(1).max(10_000),
  intent: z.enum(['signin', 'signup']),
  role: z.enum(['renter', 'owner']).optional(),
  phone: z.string().optional(),
});

const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export async function POST(request: NextRequest) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json({ error: 'Google sign-in is not configured. Please use email and password.' }, { status: 503 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const parsed = InputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid Google sign-in request.' }, { status: 400 });
  }

  try {
    const { payload } = await jwtVerify(parsed.data.credential, GOOGLE_JWKS, {
      issuer: ['accounts.google.com', 'https://accounts.google.com'],
      audience: clientId,
    });
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    const fullName = typeof payload.name === 'string' ? payload.name.trim().slice(0, 100) : '';
    const emailIsAuthoritative = email.endsWith('@gmail.com') || typeof payload.hd === 'string';

    if (!email || payload.email_verified !== true || !emailIsAuthoritative) {
      return NextResponse.json({ error: 'This Google account cannot be used to verify its email address.' }, { status: 401 });
    }

    const supabase = getSupabase();
    const { data: rawUser, error: lookupError } = await supabase
      .from('users')
      .select()
      .eq('email', email)
      .maybeSingle();

    if (lookupError) {
      console.error('[google-auth] User lookup error:', lookupError);
      return NextResponse.json({ error: 'Unable to sign in right now. Please try again.' }, { status: 500 });
    }

    let user: DbUser;
    if (rawUser) {
      user = rawUser as unknown as DbUser;
      if (!user.is_active) {
        return NextResponse.json({ error: 'Your account has been suspended. Please contact support.' }, { status: 403 });
      }
      if (!user.is_email_verified) {
        const { data: updated, error: updateError } = await supabase
          .from('users')
          .update({ is_email_verified: true })
          .eq('id', user.id)
          .select()
          .single();
        if (updateError || !updated) {
          console.error('[google-auth] Email verification update error:', updateError);
          return NextResponse.json({ error: 'Unable to verify your email right now. Please try again.' }, { status: 500 });
        }
        user = updated as unknown as DbUser;
      }
    } else {
      if (parsed.data.intent !== 'signup') {
        return NextResponse.json({ error: 'No account was found for this Google email. Create an account first.' }, { status: 404 });
      }
      if (!parsed.data.role || !parsed.data.phone || !isValidNigerianPhone(parsed.data.phone)) {
        return NextResponse.json({ error: 'Choose an account type and enter a valid Nigerian phone number to create your account.' }, { status: 422 });
      }

      const password_hash = await hashPassword(randomBytes(48).toString('base64url'));
      const role = parsed.data.role as UserRole;
      const { data: created, error: createError } = await supabase
        .from('users')
        .insert({
          full_name: fullName || email.split('@')[0],
          email,
          phone: parsed.data.phone,
          password_hash,
          role: [role],
          is_email_verified: true,
          verification_status: 'unverified',
          is_active: true,
          profile_photo: typeof payload.picture === 'string' ? payload.picture : null,
        })
        .select()
        .single();

      if (createError || !created) {
        console.error('[google-auth] User creation error:', createError);
        const conflict = createError?.code === '23505';
        return NextResponse.json({ error: conflict ? 'An account with this phone number already exists.' : 'Unable to create your account. Please try again.' }, { status: conflict ? 409 : 500 });
      }
      user = created as unknown as DbUser;
    }

    const { accessToken, refreshToken } = await issueTokenPair(user);
    const response = NextResponse.json({ message: 'Signed in with Google.', user: sanitizeUser(user) });
    return setAuthCookies(response, accessToken, refreshToken);
  } catch (error) {
    console.error('[google-auth] Google credential verification failed:', error);
    return NextResponse.json({ error: 'Google sign-in could not be verified. Please try again.' }, { status: 401 });
  }
}
