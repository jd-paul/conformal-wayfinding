import { NextRequest, NextResponse } from "next/server";

const BACKEND = process.env.BACKEND_URL ?? "http://localhost:8000";
const USE_MOCK = process.env.MOCK_BACKEND === "true";

export async function POST(req: NextRequest) {
  const body = await req.json();

  if (USE_MOCK) {
    return NextResponse.json({ ok: true, session_id: body.session_id });
  }

  try {
    const res = await fetch(`${BACKEND}/api/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    // Non-critical — backend may not be running yet when a new chat is created.
    return NextResponse.json({ ok: true });
  }
}
