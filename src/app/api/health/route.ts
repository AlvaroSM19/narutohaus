export const dynamic = 'force-dynamic';

export async function GET() {
  return new Response(
    JSON.stringify({
      status: 'ok',
      time: new Date().toISOString(),
      commit: process.env.GIT_SHA || null,
    }),
    { status: 200, headers: { 'content-type': 'application/json' } }
  );
}
