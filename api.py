"""
FastAPI server for the Medical Wayfinding Agent.

Exposes the diagnostic pipeline over HTTP so the Next.js frontend
can interact with it through the existing proxy routes.
"""

from __future__ import annotations

import asyncio
import json
import os
import sys
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Ensure project root is on path so we can import modules
PROJECT_ROOT = Path(__file__).parent.resolve()
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from main import init_pipeline, process_turn, SessionState, Pipeline
from modules.analyze import DOMAIN_CONFIG
from modules.schemas import PatientProfile
from experiments.schemas import TurnSnapshot, ConformalSnapshot

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------

SESSIONS_DIR = PROJECT_ROOT / "data" / "sessions"
SESSIONS_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Pipeline Manager (domain-aware cache)
# ---------------------------------------------------------------------------

class PipelineManager:
    """Lazily builds and caches Pipeline instances per (domain, confidence)."""

    def __init__(self, default_confidence_input: str = "95%"):
        from modules.process import ProfileProcessor
        from modules.retrieve import Retriever
        from modules.analyze import Analyzer
        from modules.doctor import DoctorAgent
        from src.embeddings_utils import create_embeddings

        print("[PipelineManager] Initializing shared resources...")
        self._embeddings = create_embeddings()
        self._processor = ProfileProcessor()
        self._retriever = Retriever(embeddings=self._embeddings)
        self._default_confidence_input = default_confidence_input
        self._cache: Dict[tuple, Pipeline] = {}

    def get(self, domain: Optional[str] = None, confidence_input: Optional[str] = None) -> Pipeline:
        domain = domain.lower().strip() if domain else None
        if domain and domain not in DOMAIN_CONFIG:
            print(f"[PipelineManager] Unknown domain '{domain}', falling back to general.")
            domain = None

        confidence = confidence_input or self._default_confidence_input
        cache_key = (domain, confidence)

        if cache_key not in self._cache:
            print(f"[PipelineManager] Building pipeline for domain='{domain}', confidence='{confidence}'...")
            from modules.analyze import Analyzer
            from modules.doctor import DoctorAgent

            analyzer = Analyzer(
                retriever=self._retriever,
                domain=domain,
                embeddings=self._embeddings,
            )
            doctor = DoctorAgent(
                confidence_input=confidence,
                domain=domain,
            )
            self._cache[cache_key] = Pipeline(
                processor=self._processor,
                retriever=self._retriever,
                analyzer=analyzer,
                doctor=doctor,
                embeddings=self._embeddings,
                confidence_input=confidence,
                domain=domain,
                apply_conformal_filter=True,
            )
        return self._cache[cache_key]


# ---------------------------------------------------------------------------
# Persistent Session Models
# ---------------------------------------------------------------------------

class ConversationMeta(BaseModel):
    """Metadata exposed to the frontend for a session."""

    id: str
    title: str = "New Chat"
    updatedAt: str = Field(default_factory=lambda: datetime.now().isoformat())
    messageCount: int = 0
    preview: str = "Say hello to start..."
    pinned: bool = False
    folder: str = "Work Projects"
    messages: List[Dict[str, Any]] = Field(default_factory=list)
    domain: Optional[str] = None
    tokensTotal: int = 0
    tokensInput: int = 0
    tokensOutput: int = 0
    # Graph data (persisted so frontend can rebuild on refresh)
    turn: int = 0
    uncertainty: float = 1.0
    mode: str = "inquiry"
    candidateCount: int = 0
    dbBCount: int = 0
    scoredDiseases: List[Dict[str, Any]] = Field(default_factory=list)
    patientProfile: Dict[str, Any] = Field(default_factory=dict)
    confidenceInput: str = "95%"
    analysisHistory: List[Dict[str, Any]] = Field(default_factory=list)


class PersistentSessionState(BaseModel):
    """Subset of SessionState that is JSON-serializable and worth persisting."""

    # Identity
    session_id: str
    domain: Optional[str] = None

    # Patient data
    patient_profile: PatientProfile = Field(default_factory=PatientProfile)

    # Conversation
    dialogue_history: List[Dict[str, str]] = Field(default_factory=list)
    turn: int = 0

    # Metrics
    uncertainty_history: List[float] = Field(default_factory=list)

    # Stability tracking
    db_b_history: List[List[str]] = Field(default_factory=list)
    db_b_stable_turns: int = 0
    leader_history: List[str] = Field(default_factory=list)
    leader_stable_turns: int = 0
    gap_history: List[float] = Field(default_factory=list)
    gap_stable_turns: int = 0

    # Token tracking
    doctor_tokens_input: int = 0
    doctor_tokens_output: int = 0
    doctor_tokens_total: int = 0

    # Analysis results (needed to rebuild graph on backend restart)
    scored_diseases: List[Dict[str, Any]] = Field(default_factory=list)
    candidate_diseases: List[str] = Field(default_factory=list)
    inquiries: List[str] = Field(default_factory=list)
    mode: str = "inquiry"
    confidence_input: str = "95%"
    analysis_history: List[Dict[str, Any]] = Field(default_factory=list)

    # Experiment logging
    turn_snapshots: List[TurnSnapshot] = Field(default_factory=list)
    conformal_snapshots: List[ConformalSnapshot] = Field(default_factory=list)
    ground_truth_disease: Optional[str] = None


class SessionEntry(BaseModel):
    """Internal wrapper holding both runtime state and metadata."""

    state: PersistentSessionState
    meta: ConversationMeta

    def to_session_state(self) -> SessionState:
        """Rehydrate a full SessionState for the pipeline."""
        return SessionState(
            patient_profile=self.state.patient_profile,
            db_a_documents=[],
            db_b_documents=[],
            candidate_diseases=self.state.candidate_diseases,
            inquiries=self.state.inquiries,
            scored_diseases=self.state.scored_diseases,
            dialogue_history=self.state.dialogue_history,
            turn=self.state.turn,
            uncertainty_history=self.state.uncertainty_history,
            db_b_history=self.state.db_b_history,
            db_b_stable_turns=self.state.db_b_stable_turns,
            leader_history=self.state.leader_history,
            leader_stable_turns=self.state.leader_stable_turns,
            gap_history=self.state.gap_history,
            gap_stable_turns=self.state.gap_stable_turns,
            doctor_tokens_input=self.state.doctor_tokens_input,
            doctor_tokens_output=self.state.doctor_tokens_output,
            doctor_tokens_total=self.state.doctor_tokens_total,
            turn_snapshots=self.state.turn_snapshots,
            conformal_snapshots=self.state.conformal_snapshots,
            ground_truth_disease=self.state.ground_truth_disease,
        )

    @classmethod
    def from_session_state(
        cls,
        session_state: SessionState,
        meta: ConversationMeta,
        domain: Optional[str] = None,
        mode: str = "inquiry",
        confidence_input: Optional[str] = None,
    ) -> "SessionEntry":
        """Build a persistable entry from a runtime SessionState."""
        scored = []
        for d in session_state.scored_diseases:
            if hasattr(d, "model_dump"):
                scored.append(d.model_dump(mode="json"))
            elif isinstance(d, dict):
                scored.append(d)
        return cls(
            state=PersistentSessionState(
                session_id=meta.id,
                domain=domain,
                patient_profile=session_state.patient_profile,
                dialogue_history=session_state.dialogue_history,
                turn=session_state.turn,
                uncertainty_history=session_state.uncertainty_history,
                db_b_history=session_state.db_b_history,
                db_b_stable_turns=session_state.db_b_stable_turns,
                leader_history=session_state.leader_history,
                leader_stable_turns=session_state.leader_stable_turns,
                gap_history=session_state.gap_history,
                gap_stable_turns=session_state.gap_stable_turns,
                doctor_tokens_input=session_state.doctor_tokens_input,
                doctor_tokens_output=session_state.doctor_tokens_output,
                doctor_tokens_total=session_state.doctor_tokens_total,
                scored_diseases=scored,
                candidate_diseases=session_state.candidate_diseases,
                inquiries=session_state.inquiries,
                mode=mode,
                confidence_input=confidence_input or "95%",
                turn_snapshots=session_state.turn_snapshots,
                conformal_snapshots=session_state.conformal_snapshots,
                ground_truth_disease=session_state.ground_truth_disease,
            ),
            meta=meta,
        )


# ---------------------------------------------------------------------------
# Session Store
# ---------------------------------------------------------------------------

class SessionStore:
    """In-memory session store with JSON file persistence."""

    def __init__(self, directory: Path = SESSIONS_DIR):
        self._dir = directory
        self._sessions: Dict[str, SessionEntry] = {}
        self._lock = asyncio.Lock()
        self._load_all()

    # -- persistence helpers ------------------------------------------------

    def _path(self, session_id: str) -> Path:
        return self._dir / f"{session_id}.json"

    def _load_all(self) -> None:
        if not self._dir.exists():
            return
        for path in self._dir.glob("*.json"):
            try:
                with open(path, "r", encoding="utf-8") as f:
                    raw = json.load(f)
                entry = SessionEntry.model_validate(raw)
                self._sessions[entry.state.session_id] = entry
            except Exception as e:
                print(f"[SessionStore] Failed to load {path.name}: {e}")
        print(f"[SessionStore] Loaded {len(self._sessions)} session(s).")

    def _save(self, entry: SessionEntry) -> None:
        path = self._path(entry.state.session_id)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(entry.model_dump(mode="json"), f, indent=2, ensure_ascii=False)

    def _delete_file(self, session_id: str) -> None:
        path = self._path(session_id)
        if path.exists():
            path.unlink()

    # -- public API ---------------------------------------------------------

    async def create(self, session_id: Optional[str] = None, domain: Optional[str] = None, confidence_input: Optional[str] = None) -> SessionEntry:
        sid = session_id or str(uuid.uuid4())
        async with self._lock:
            if sid in self._sessions:
                raise HTTPException(status_code=409, detail="Session already exists")

            meta = ConversationMeta(
                id=sid,
                title="New Chat",
                updatedAt=datetime.now().isoformat(),
                preview="Say hello to start...",
                confidenceInput=confidence_input or "95%",
            )
            state = PersistentSessionState(
                session_id=sid,
                domain=domain,
                confidence_input=confidence_input or "95%",
            )
            entry = SessionEntry(state=state, meta=meta)
            self._sessions[sid] = entry
            self._save(entry)
            return entry

    async def get(self, session_id: str) -> SessionEntry:
        async with self._lock:
            entry = self._sessions.get(session_id)
            if not entry:
                raise HTTPException(status_code=404, detail="Session not found")
            return entry

    async def update_meta(self, session_id: str, **kwargs) -> ConversationMeta:
        async with self._lock:
            entry = self._sessions.get(session_id)
            if not entry:
                raise HTTPException(status_code=404, detail="Session not found")
            for key, value in kwargs.items():
                if hasattr(entry.meta, key):
                    setattr(entry.meta, key, value)
            entry.meta.updatedAt = datetime.now().isoformat()
            self._save(entry)
            return entry.meta

    async def delete(self, session_id: str) -> None:
        async with self._lock:
            if session_id in self._sessions:
                del self._sessions[session_id]
            self._delete_file(session_id)

    def _rebuild_messages(self, entry: SessionEntry) -> List[Dict[str, Any]]:
        """Rebuild frontend message format from dialogue_history."""
        messages = []
        for i, turn in enumerate(entry.state.dialogue_history):
            role = turn.get("role", "").lower()
            if role == "patient":
                frontend_role = "user"
            elif role == "doctor":
                frontend_role = "assistant"
            else:
                frontend_role = role
            msg = {
                "id": f"{entry.state.session_id}-msg-{i}",
                "role": frontend_role,
                "content": turn.get("content", ""),
                "createdAt": entry.meta.updatedAt,
            }
            if role == "doctor" and turn.get("thinking"):
                msg["thinking"] = turn["thinking"]
            messages.append(msg)
        return messages

    async def list_all(self) -> List[ConversationMeta]:
        async with self._lock:
            result = []
            for entry in self._sessions.values():
                meta = entry.meta.model_copy()
                meta.messages = self._rebuild_messages(entry)
                meta.messageCount = len(meta.messages)
                meta.domain = entry.state.domain
                meta.tokensTotal = entry.state.doctor_tokens_total
                meta.tokensInput = entry.state.doctor_tokens_input
                meta.tokensOutput = entry.state.doctor_tokens_output
                # Graph data
                meta.turn = entry.state.turn
                meta.uncertainty = entry.state.uncertainty_history[-1] if entry.state.uncertainty_history else 1.0
                meta.mode = entry.state.mode
                meta.candidateCount = len(entry.state.candidate_diseases)
                meta.dbBCount = len(
                    {
                        doc.metadata.get("focus_area")
                        for doc in entry.state.db_b_documents
                        if doc.metadata.get("focus_area")
                    }
                ) if hasattr(entry.state, "db_b_documents") else 0
                meta.scoredDiseases = entry.state.scored_diseases
                meta.patientProfile = entry.state.patient_profile.model_dump(mode="json")
                meta.analysisHistory = entry.state.analysis_history
                result.append(meta)
            return result

    async def run_simulation(
        self,
        session_id: str,
        disease: str,
        pipeline_manager: PipelineManager,
        persona: str = "accurate",
        max_turns: int = 6,
    ) -> Dict[str, Any]:
        """Run an automated patient simulation and return conversation metadata."""
        from test_main import DiseaseResearcher, PatientAgent

        # Ensure session exists
        entry = await self.get(session_id)
        entry.state.ground_truth_disease = disease
        self._save(entry)

        # Research disease (blocking DB + potential LLM calls → thread pool)
        disease_context = await asyncio.to_thread(
            DiseaseResearcher.fetch_summary,
            disease,
            embeddings=pipeline_manager._embeddings,
        )

        # Create patient agent and opening statement (LLM call → thread pool)
        patient = await asyncio.to_thread(
            PatientAgent,
            disease_name=disease,
            disease_context=disease_context,
            persona=persona,
        )
        patient_message = await asyncio.to_thread(patient.opening_statement)

        for turn in range(1, max_turns + 1):
            result = await self.run_turn(session_id, patient_message, pipeline_manager)

            if result["mode"] in ("diagnosis", "referral"):
                break
            if result["mode"] == "error":
                break

            # Get updated dialogue history for patient response
            entry = await self.get(session_id)
            patient_message = await asyncio.to_thread(
                patient.respond,
                entry.state.dialogue_history,
                result["response"],
            )

        # Build and return final metadata (mirrors list_all() single-entry logic)
        final_entry = await self.get(session_id)
        meta = final_entry.meta.model_copy()
        meta.messages = self._rebuild_messages(final_entry)
        meta.messageCount = len(meta.messages)
        meta.domain = final_entry.state.domain
        meta.tokensTotal = final_entry.state.doctor_tokens_total
        meta.tokensInput = final_entry.state.doctor_tokens_input
        meta.tokensOutput = final_entry.state.doctor_tokens_output
        meta.turn = final_entry.state.turn
        meta.uncertainty = (
            final_entry.state.uncertainty_history[-1]
            if final_entry.state.uncertainty_history
            else 1.0
        )
        meta.mode = final_entry.state.mode
        meta.candidateCount = len(final_entry.state.candidate_diseases)
        meta.dbBCount = len(
            {
                doc.metadata.get("focus_area")
                for doc in final_entry.state.db_b_documents
                if doc.metadata.get("focus_area")
            }
        ) if hasattr(final_entry.state, "db_b_documents") else 0
        meta.scoredDiseases = final_entry.state.scored_diseases
        meta.patientProfile = final_entry.state.patient_profile.model_dump(mode="json")
        meta.analysisHistory = final_entry.state.analysis_history
        return meta.model_dump(mode="json")

    async def run_simulation_stream(
        self,
        session_id: str,
        disease: str,
        pipeline_manager: PipelineManager,
        persona: str = "accurate",
        max_turns: int = 6,
    ):
        """Run an automated patient simulation and yield SSE events."""
        from test_main import DiseaseResearcher, PatientAgent

        # Ensure session exists
        entry = await self.get(session_id)
        entry.state.ground_truth_disease = disease
        self._save(entry)

        # Research disease (blocking DB + potential LLM calls → thread pool)
        disease_context = await asyncio.to_thread(
            DiseaseResearcher.fetch_summary,
            disease,
            embeddings=pipeline_manager._embeddings,
        )

        # Create patient agent and opening statement (LLM call → thread pool)
        patient = await asyncio.to_thread(
            PatientAgent,
            disease_name=disease,
            disease_context=disease_context,
            persona=persona,
        )
        patient_message = await asyncio.to_thread(patient.opening_statement)

        yield {"event": "patient", "data": {"message": patient_message, "turn": 0}}

        for turn in range(1, max_turns + 1):
            result = await self.run_turn(session_id, patient_message, pipeline_manager)

            yield {"event": "doctor", "data": result}

            if result["mode"] in ("diagnosis", "referral"):
                break
            if result["mode"] == "error":
                break

            # Get updated dialogue history for patient response
            entry = await self.get(session_id)
            patient_message = await asyncio.to_thread(
                patient.respond,
                entry.state.dialogue_history,
                result["response"],
            )
            yield {"event": "patient", "data": {"message": patient_message, "turn": turn}}

        # Build and return final metadata
        final_entry = await self.get(session_id)
        meta = final_entry.meta.model_copy()
        meta.messages = self._rebuild_messages(final_entry)
        meta.messageCount = len(meta.messages)
        meta.domain = final_entry.state.domain
        meta.tokensTotal = final_entry.state.doctor_tokens_total
        meta.tokensInput = final_entry.state.doctor_tokens_input
        meta.tokensOutput = final_entry.state.doctor_tokens_output
        meta.turn = final_entry.state.turn
        meta.uncertainty = (
            final_entry.state.uncertainty_history[-1]
            if final_entry.state.uncertainty_history
            else 1.0
        )
        meta.mode = final_entry.state.mode
        meta.candidateCount = len(final_entry.state.candidate_diseases)
        meta.dbBCount = len(
            {
                doc.metadata.get("focus_area")
                for doc in final_entry.state.db_b_documents
                if doc.metadata.get("focus_area")
            }
        ) if hasattr(final_entry.state, "db_b_documents") else 0
        meta.scoredDiseases = final_entry.state.scored_diseases
        meta.patientProfile = final_entry.state.patient_profile.model_dump(mode="json")
        meta.analysisHistory = final_entry.state.analysis_history
        yield {"event": "done", "data": meta.model_dump(mode="json")}

    async def run_turn(
        self,
        session_id: str,
        message: str,
        pipeline_manager: PipelineManager,
    ) -> Dict[str, Any]:
        async with self._lock:
            entry = self._sessions.get(session_id)
            if not entry:
                raise HTTPException(status_code=404, detail="Session not found")

            # Rehydrate runtime state
            runtime_state = entry.to_session_state()

            # Resolve domain and pipeline
            domain = entry.state.domain
            confidence_input = entry.state.confidence_input
            pipeline = pipeline_manager.get(domain=domain, confidence_input=confidence_input)

            # Process the turn (this is blocking/CPU-intensive; run in thread pool)
            result = await asyncio.to_thread(
                process_turn, runtime_state, message, pipeline, verbose=False
            )

            # Update metadata from the turn
            meta = entry.meta
            meta.messageCount = len(runtime_state.dialogue_history)
            meta.preview = (message[:80] if message else meta.preview)
            meta.updatedAt = datetime.now().isoformat()

            # Auto-title on first user message
            if meta.title == "New Chat" and runtime_state.turn == 1:
                meta.title = message[:40] + "..." if len(message) > 40 else message
                if not meta.title:
                    meta.title = "New Chat"

            # Persist updated state
            updated_entry = SessionEntry.from_session_state(
                runtime_state, meta, domain=entry.state.domain, mode=result.get("mode", "inquiry"),
                confidence_input=entry.state.confidence_input,
            )
            # Build response
            analysis_result = result.get("analysis_result")
            scored_diseases = []
            if analysis_result and hasattr(analysis_result, "scored_diseases"):
                for d in analysis_result.scored_diseases[:10]:
                    scored_diseases.append(
                        {
                            "name": d.name,
                            "score": round(d.score, 3),
                            "matching_symptoms": d.matching_symptoms[:5],
                            "denied_symptoms": d.denied_symptoms[:5],
                            "evidence_summary": d.evidence_summary,
                            "db_b_present": d.db_b_present,
                            "symptom_coverage": round(d.symptom_coverage, 3),
                        }
                    )

            patient_profile = runtime_state.patient_profile.model_dump(mode="json")

            # Conformal prediction metrics from this turn
            conformal_snapshot = result.get("conformal_snapshot")
            cp_metrics = {}
            if conformal_snapshot:
                cp_metrics = {
                    "alpha": round(conformal_snapshot.alpha, 4),
                    "nominal_coverage": round(conformal_snapshot.nominal_coverage, 2),
                    "q_hat": round(conformal_snapshot.q_hat, 4),
                    "db_b_raw_count": conformal_snapshot.db_b_raw_count,
                    "db_b_filtered_count": conformal_snapshot.db_b_filtered_count,
                }

            # Carry over previous analysis history and append this turn
            updated_entry.state.analysis_history = list(entry.state.analysis_history)
            analysis_entry = {
                "turn": runtime_state.turn,
                "scored_diseases": scored_diseases,
                "patient_profile": patient_profile,
                "uncertainty": getattr(analysis_result, "uncertainty", 1.0) if analysis_result else 1.0,
                "mode": result.get("mode", "inquiry"),
                "candidate_count": len(runtime_state.candidate_diseases),
                "db_b_count": len(
                    {
                        doc.metadata.get("focus_area")
                        for doc in runtime_state.db_b_documents
                        if doc.metadata.get("focus_area")
                    }
                ),
                **cp_metrics,
            }
            updated_entry.state.analysis_history.append(analysis_entry)
            self._sessions[session_id] = updated_entry
            self._save(updated_entry)

            return {
                "response": result.get("response", ""),
                "mode": result.get("mode", "inquiry"),
                "thinking": result.get("thinking", ""),
                "tokens_total": runtime_state.doctor_tokens_total,
                "tokens_input": runtime_state.doctor_tokens_input,
                "tokens_output": runtime_state.doctor_tokens_output,
                "turn": runtime_state.turn,
                "uncertainty": getattr(analysis_result, "uncertainty", 1.0) if analysis_result else 1.0,
                "candidate_count": len(runtime_state.candidate_diseases),
                "db_b_count": len(
                    {
                        doc.metadata.get("focus_area")
                        for doc in runtime_state.db_b_documents
                        if doc.metadata.get("focus_area")
                    }
                ),
                "scored_diseases": scored_diseases,
                "patient_profile": patient_profile,
                "confidence_input": confidence_input,
                **cp_metrics,
            }


# ---------------------------------------------------------------------------
# FastAPI App
# ---------------------------------------------------------------------------

pipeline_manager: PipelineManager
session_store: SessionStore


@asynccontextmanager
async def lifespan(app: FastAPI):
    global pipeline_manager, session_store
    print("[Lifespan] Initializing pipeline manager...")
    pipeline_manager = PipelineManager(default_confidence_input="95%")
    print("[Lifespan] Loading session store...")
    session_store = SessionStore()
    print("[Lifespan] Ready.")
    yield
    print("[Lifespan] Shutting down.")


app = FastAPI(title="Medical Wayfinding API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request / Response Models
# ---------------------------------------------------------------------------

class ChatRequest(BaseModel):
    session_id: str
    message: str


class ChatResponse(BaseModel):
    response: str
    mode: str
    thinking: str
    tokens_total: int
    tokens_input: int
    tokens_output: int
    turn: int
    uncertainty: float = 1.0
    candidate_count: int = 0
    db_b_count: int = 0
    scored_diseases: List[Dict[str, Any]] = Field(default_factory=list)
    patient_profile: Dict[str, Any] = Field(default_factory=dict)
    confidence_input: str = "95%"
    alpha: Optional[float] = None
    nominal_coverage: Optional[float] = None
    q_hat: Optional[float] = None
    db_b_raw_count: Optional[int] = None
    db_b_filtered_count: Optional[int] = None


class ResetRequest(BaseModel):
    session_id: Optional[str] = None
    domain: Optional[str] = None
    confidence_input: Optional[str] = "95%"


class ResetResponse(BaseModel):
    ok: bool
    session_id: str
    domain: Optional[str] = None


class UpdateConversationRequest(BaseModel):
    id: str
    title: Optional[str] = None
    pinned: Optional[bool] = None
    folder: Optional[str] = None


class SimulateRequest(BaseModel):
    session_id: str
    disease: str
    domain: Optional[str] = None
    confidence_input: Optional[str] = "95%"
    persona: Optional[str] = "accurate"
    max_turns: Optional[int] = 6


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.post("/api/reset", response_model=ResetResponse)
async def reset(req: ResetRequest):
    """Create a new session."""
    entry = await session_store.create(
        session_id=req.session_id,
        domain=req.domain,
        confidence_input=req.confidence_input,
    )
    return ResetResponse(
        ok=True,
        session_id=entry.state.session_id,
        domain=entry.state.domain,
    )


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """Process one conversational turn."""
    try:
        result = await session_store.run_turn(
            session_id=req.session_id,
            message=req.message,
            pipeline_manager=pipeline_manager,
        )
        return ChatResponse(**result)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/conversations")
async def list_conversations() -> List[ConversationMeta]:
    """List all sessions."""
    return await session_store.list_all()


@app.put("/api/conversations")
async def update_conversation(req: UpdateConversationRequest):
    """Update session metadata."""
    updates = req.model_dump(exclude={"id"}, exclude_none=True)
    meta = await session_store.update_meta(req.id, **updates)
    return {"ok": True, "meta": meta}


@app.delete("/api/conversations/{session_id}")
async def delete_conversation(session_id: str):
    """Delete a session."""
    await session_store.delete(session_id)
    return {"ok": True}


@app.post("/api/simulate")
async def simulate(req: SimulateRequest):
    """Run an automated patient simulation for a disease."""
    try:
        # Ensure session exists
        if req.session_id not in session_store._sessions:
            await session_store.create(
                session_id=req.session_id,
                domain=req.domain,
                confidence_input=req.confidence_input,
            )

        result = await session_store.run_simulation(
            session_id=req.session_id,
            disease=req.disease,
            pipeline_manager=pipeline_manager,
            persona=req.persona or "accurate",
            max_turns=req.max_turns or 6,
        )
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/simulate/stream")
async def simulate_stream(req: SimulateRequest):
    """Run an automated patient simulation with SSE streaming."""
    try:
        # Ensure session exists
        if req.session_id not in session_store._sessions:
            await session_store.create(
                session_id=req.session_id,
                domain=req.domain,
                confidence_input=req.confidence_input,
            )

        async def event_generator():
            async for event in session_store.run_simulation_stream(
                session_id=req.session_id,
                disease=req.disease,
                pipeline_manager=pipeline_manager,
                persona=req.persona or "accurate",
                max_turns=req.max_turns or 6,
            ):
                yield f"event: {event['event']}\ndata: {json.dumps(event['data'])}\n\n"

        return StreamingResponse(
            event_generator(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
            },
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/health")
async def health():
    return {"status": "ok", "sessions": len(session_store._sessions)}
