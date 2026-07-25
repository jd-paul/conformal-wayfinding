export interface MockMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  thinking?: string;
}

export interface MockConversation {
  id: string;
  title: string;
  updatedAt: string;
  messageCount: number;
  preview: string;
  pinned: boolean;
  folder: string;
  messages: MockMessage[];
  domain: string | null;
  tokensTotal?: number;
  tokensInput?: number;
  tokensOutput?: number;
}

const now = Date.now();

let mockConversations: MockConversation[] = [
  {
    id: "mock-old",
    title: "Older Chat",
    updatedAt: new Date(now - 86400000 * 2).toISOString(),
    messageCount: 2,
    preview: "Previous discussion...",
    pinned: false,
    folder: "Work Projects",
    messages: [
      {
        id: "m1",
        role: "user",
        content: "Hi, I have a question about symptoms.",
        createdAt: new Date(now - 86400000 * 2).toISOString(),
      },
      {
        id: "m2",
        role: "assistant",
        content:
          "Hello! I'm here to help. What symptoms are you experiencing?",
        createdAt: new Date(now - 86400000 * 2 + 60000).toISOString(),
      },
    ],
    domain: null,
  },
  {
    id: "mock-middle",
    title: "Middle Chat",
    updatedAt: new Date(now - 3600000).toISOString(),
    messageCount: 1,
    preview: "Testing features...",
    pinned: false,
    folder: "Work Projects",
    messages: [
      {
        id: "m3",
        role: "user",
        content: "Can you help me understand this?",
        createdAt: new Date(now - 3600000).toISOString(),
      },
    ],
    domain: null,
  },
  {
    id: "mock-recent",
    title: "Recent Chat",
    updatedAt: new Date(now - 60000).toISOString(),
    messageCount: 2,
    preview: "Latest conversation...",
    pinned: false,
    folder: "Work Projects",
    messages: [
      {
        id: "m4",
        role: "user",
        content: "What is glaucoma?",
        createdAt: new Date(now - 60000).toISOString(),
      },
      {
        id: "m5",
        role: "assistant",
        content:
          "Glaucoma is a group of eye conditions that damage the optic nerve, often caused by abnormally high pressure in your eye.",
        createdAt: new Date(now - 50000).toISOString(),
      },
    ],
    domain: null,
  },
];

export function getMockConversations(): MockConversation[] {
  return mockConversations;
}

export function updateMockConversation(
  id: string,
  updates: Partial<MockConversation>
): MockConversation | undefined {
  let updated: MockConversation | undefined;
  mockConversations = mockConversations.map((c) => {
    if (c.id !== id) return c;
    updated = { ...c, ...updates };
    return updated;
  });
  return updated;
}

export function deleteMockConversation(id: string): void {
  mockConversations = mockConversations.filter((c) => c.id !== id);
}

export function addMockConversation(conv: MockConversation): void {
  mockConversations.unshift(conv);
}

export async function mockChatResponse(
  _sessionId: string,
  message: string,
): Promise<{
  response: string;
  thinking: string;
  tokens_total: number;
  tokens_input: number;
  tokens_output: number;
  turn: number;
  uncertainty: number;
  mode: string;
  candidate_count: number;
  db_b_count: number;
  scored_diseases: any[];
  patient_profile: Record<string, any>;
}> {
  await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));

  const responses = [
    `I received your message: "${message}". This is a mock response for UI testing. You can verify that sidebar ordering works by checking if this conversation jumps to the top.`,
    `Mock reply to "${message}". The assistant messages should now appear unbounded without a background box, while user messages keep their white bubbles.`,
    `Processing "${message}"... Here's a simulated response. Try chatting in the "Older Chat" — it should move to the top of the sidebar list.`,
  ];

  const response = responses[Math.floor(Math.random() * responses.length)];

  return {
    response,
    thinking: `1. Received user message: "${message}"\n2. Generating mock response\n3. Returning test payload for UI validation`,
    tokens_total: Math.floor(Math.random() * 400) + 80,
    tokens_input: Math.floor(message.length / 4) + 20,
    tokens_output: Math.floor(Math.random() * 150) + 40,
    turn: 1,
    uncertainty: 0.85,
    mode: "inquiry",
    candidate_count: 3,
    db_b_count: 2,
    scored_diseases: [
      {
        name: "Migraine",
        score: 0.72,
        matching_symptoms: ["Throbbing pain", "Photophobia", "Nausea"],
        denied_symptoms: ["Fever", "Neck stiffness"],
        evidence_summary: "Strong match for migraine based on symptom profile.",
        db_b_present: true,
        symptom_coverage: 0.6,
      },
      {
        name: "Tension Headache",
        score: 0.45,
        matching_symptoms: ["Bilateral pressure", "Stress trigger"],
        denied_symptoms: ["Photophobia", "Nausea"],
        evidence_summary: "Possible tension-type headache, less likely.",
        db_b_present: true,
        symptom_coverage: 0.4,
      },
      {
        name: "Cluster Headache",
        score: 0.2,
        matching_symptoms: ["Periorbital pain"],
        denied_symptoms: ["Tearing", "Nasal congestion"],
        evidence_summary: "Weak match, unlikely given current symptoms.",
        db_b_present: false,
        symptom_coverage: 0.2,
      },
    ],
    patient_profile: {
      summary: `Patient reports: "${message}". Mock profile generated for UI testing.`,
      confirmed_propositional_symptoms: ["Headache", "Light sensitivity"],
      denied_propositional_symptoms: ["Fever", "Neck stiffness"],
      candidate_diseases: ["Migraine", "Tension Headache"],
      ruled_out_diseases: ["Meningitis"],
    },
  };
}
