import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { validateAdminPassword, createSession } from '@/lib/auth';

const loginSchema = z.object({
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = loginSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: 'Password is required.' },
        { status: 400 }
      );
    }

    const { password } = result.data;

    if (!validateAdminPassword(password)) {
      return NextResponse.json(
        { success: false, message: 'Invalid password.' },
        { status: 401 }
      );
    }

    const sessionId = await createSession();

    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
    });

    response.cookies.set('admin_session', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Admin login error:', error);
    if (error instanceof Error && error.message.includes('Missing Upstash Redis env')) {
      return NextResponse.json(
        {
          success: false,
          message: 'Admin session storage is not configured. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in Vercel.',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { success: false, message: 'Could not create an admin session. Check the Redis connection and Vercel function logs.' },
      { status: 500 }
    );
  }
}
