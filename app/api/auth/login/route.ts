import { NextResponse } from 'next/server';
import { createAuthToken, COOKIE_NAME } from '@/lib/cookie';

export async function POST(req: Request) {
  const { password } = await req.json();

  if (!process.env.WEB_PASSWORD || password !== process.env.WEB_PASSWORD) {
    return new Response('Unauthorized', { status: 401 });
  }

  const token = await createAuthToken();
  const res = NextResponse.json({ ok: true });

  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });

  return res;
}
