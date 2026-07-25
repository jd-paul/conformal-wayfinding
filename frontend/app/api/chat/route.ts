import { NextRequest, NextResponse } from "next/server";
import { mockChatResponse } from "@/lib/mock-backend";

const BACKEND = process.env.BACKEND_URL ?? "http://localhost:8000";
const USE_MOCK = process.env.MOCK_BACKEND === "true";

console.log(`[API /chat] MOCK_BACKEND=${process.env.MOCK_BACKEND}, USE_MOCK=${USE_MOCK}`);

export async function POST(req: NextRequest) {
  const body = await req.json();

  if (USE_MOCK) {
    const data = await mockChatResponse(body.session_id, body.message);
    return NextResponse.json(data);
  }

  let res: Response;
  try {
    res = await fetch(`${BACKEND}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return NextResponse.json(
      { error: "Backend unavailable — is the Python server running?" },
      { status: 503 },
    );
  }

  const data = await res.json();
  console.log("[API /chat] backend response keys:", Object.keys(data));
  console.log("[API /chat] scored_diseases count:", data.scored_diseases?.length);
  console.log("[API /chat] patient_profile keys:", data.patient_profile ? Object.keys(data.patient_profile) : "none");
  return NextResponse.json(data, { status: res.status });
}
