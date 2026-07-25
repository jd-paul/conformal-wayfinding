import { NextRequest, NextResponse } from "next/server";

const BACKEND = process.env.BACKEND_URL ?? "http://localhost:8000";
const USE_MOCK = process.env.MOCK_BACKEND === "true";

export async function POST(req: NextRequest) {
  const body = await req.json();

  if (USE_MOCK) {
    // Return a mock simulation result after a delay
    await new Promise((r) => setTimeout(r, 2000));
    return NextResponse.json({
      id: body.session_id,
      title: `Sim: ${body.disease}`,
      updatedAt: new Date().toISOString(),
      messageCount: 4,
      preview: "I've been experiencing some symptoms...",
      pinned: false,
      folder: "Work Projects",
      messages: [
        {
          id: "sim-1",
          role: "user",
          content: "I've been experiencing some symptoms that worry me.",
          createdAt: new Date(Date.now() - 120000).toISOString(),
        },
        {
          id: "sim-2",
          role: "assistant",
          content: "I'm sorry to hear that. Can you tell me more about what you're experiencing?",
          thinking: "1. Patient reports symptoms.\n2. Need to gather more information.",
          createdAt: new Date(Date.now() - 110000).toISOString(),
        },
        {
          id: "sim-3",
          role: "user",
          content: "I have blurry vision and headaches, especially at night.",
          createdAt: new Date(Date.now() - 100000).toISOString(),
        },
        {
          id: "sim-4",
          role: "assistant",
          content: "Thank you for sharing. Based on your symptoms, we should explore potential eye conditions. When did these symptoms start?",
          thinking: "1. Symptoms suggest ophthalmology domain.\n2. Need onset timeline.",
          createdAt: new Date(Date.now() - 90000).toISOString(),
        },
      ],
      domain: body.domain,
      confidenceInput: body.confidence_input || "95%",
      turn: 2,
      uncertainty: 0.72,
      mode: "inquiry",
      candidateCount: 3,
      dbBCount: 2,
      scoredDiseases: [
        {
          name: body.disease,
          score: 0.68,
          matching_symptoms: ["Blurred vision", "Headache"],
          denied_symptoms: [],
          evidence_summary: "Strong symptom overlap.",
          db_b_present: true,
          symptom_coverage: 0.5,
        },
      ],
      patientProfile: {
        summary: `Simulated patient with ${body.disease}.`,
        confirmed_propositional_symptoms: ["Blurred vision", "Headache"],
        denied_propositional_symptoms: [],
        candidate_diseases: [body.disease],
        ruled_out_diseases: [],
      },
      analysisHistory: [],
    });
  }

  try {
    const res = await fetch(`${BACKEND}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Backend unavailable — is the Python server running?" },
      { status: 503 },
    );
  }
}
