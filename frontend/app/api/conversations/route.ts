import { NextRequest, NextResponse } from "next/server";
import {
  getMockConversations,
  updateMockConversation,
} from "@/lib/mock-backend";

const BACKEND = process.env.BACKEND_URL ?? "http://localhost:8000";
const USE_MOCK = process.env.MOCK_BACKEND === "true";

export async function GET() {
  if (USE_MOCK) {
    return NextResponse.json(getMockConversations());
  }

  try {
    const res = await fetch(`${BACKEND}/api/conversations`);
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json([]);
  }
}

export async function PUT(req: NextRequest) {
  const body = await req.json();

  if (USE_MOCK) {
    const updated = updateMockConversation(body.id, body);
    return NextResponse.json(updated ?? { ok: true });
  }

  try {
    const res = await fetch(`${BACKEND}/api/conversations`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: "Backend unavailable" }, { status: 503 });
  }
}
