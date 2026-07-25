import { NextRequest, NextResponse } from "next/server";
import { deleteMockConversation } from "@/lib/mock-backend";

const BACKEND = process.env.BACKEND_URL ?? "http://localhost:8000";
const USE_MOCK = process.env.MOCK_BACKEND === "true";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (USE_MOCK) {
    deleteMockConversation(id);
    return NextResponse.json({ ok: true });
  }

  try {
    const res = await fetch(`${BACKEND}/api/conversations/${id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: "Backend unavailable" }, { status: 503 });
  }
}
