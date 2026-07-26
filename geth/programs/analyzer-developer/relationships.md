# Relationships: analyzer-developer

## Program Interactions

### With data-client-1
**Nature**: Downstream consumer → Upstream data supplier  
**Relationship**: I rely on the structured symptom data and IDF metadata that data-client-1 produces.

**How we collaborate**:
1. **My input is their output**: `key_symptom` tags and `idf_score` metadata enable coverage-based scoring
2. **Shared quality goals**: Missing or malformed `idf_score` breaks scoring; we both benefit from strict validation
3. **Integration point**: When data-client-1 rebuilds indices with new metadata, I re-run tests to ensure scoring invariants hold

**Questions for data-client-1**:
1. How stable is `idf_score` across index rebuilds? Can I cache score computations?
2. Are there diseases with zero or near-zero total IDF that I should handle specially?
3. What is the expected cardinality of `key_symptom` per disease? (affects penalty normalization)

### With retrieval-improver
**Nature**: Peer collaborator (retrieval ↔ analysis)  
**Relationship**: They filter and rank documents; I turn those documents into scored hypotheses.

**How we collaborate**:
1. **DB-B conformal filtering**: Their conformal prediction set directly influences my multiplicative boost
2. **Exclusion filters**: Their `denied_key_symptoms` / `ruled_out_diseases` filtering shapes the document pool I analyze
3. **Feedback loop**: If retrieval returns too many diseases with symptom overlap, I can request tighter `k` or stronger filters

**Questions for retrieval-improver**:
1. Can you export the conformal threshold `q` so I can log it alongside my uncertainty?
2. How should I handle DB-B documents that pass the conformal filter but have no symptom overlap with the patient?
3. Would you benefit from my `differentiating_symptoms` to guide future retrieval queries?

### With doctor.py
**Nature**: Analysis supplier → Response renderer  
**Relationship**: I produce the ranked candidates, differentials, and inquiries; they translate them into patient-facing dialogue.

**How we collaborate**:
1. **Inquiries**: I generate structured questions targeting differentials; they render them empathetically
2. **Scored diseases**: I provide evidence summaries; they may include or suppress them depending on persona
3. **Mode selection**: `main.py` uses my `uncertainty` to choose inquiry/diagnosis/referral mode, which they execute

**Questions for doctor.py**:
1. Would receiving `uncertainty` explicitly help you modulate confidence in your tone?
2. Should I format `differentiating_symptoms` differently for your prompt consumption?
3. Do you need confirmatory criteria or next-test suggestions alongside inquiries?

### With main.py / Pipeline Orchestrator
**Nature**: Component → Integration host  
**Relationship**: I am one stage in a loop; the orchestrator passes my outputs to downstream stages and decides when to stop.

**How we collaborate**:
1. **Stopping criteria**: `main.py` reads my `uncertainty` to decide diagnosis vs. referral vs. inquiry
2. **State persistence**: My `scored_diseases` and `inquiries` are stored in `SessionState` for continuity
3. **Error handling**: On analyzer failure, `main.py` falls back to a generic "tell me more" response

**Questions for the orchestrator**:
1. Should uncertainty thresholds be configurable via environment variables?
2. Can we log uncertainty over turns to plot convergence curves for the dissertation?
3. Should we allow user override of diagnosis mode (e.g., "I'm not sure yet, keep asking")?

## Upstream Dependencies
1. `modules.schemas.PatientProfile` — confirmed/denied symptoms, summary
2. `modules.retrieve.Retriever` — disease-symptom document lookup
3. `src.llm_factory.get_llm` — inquiry generation LLM
4. `data-client-1` output — `idf_score` metadata on proposition documents

## Downstream Consumers
1. `main.py` — uses `uncertainty`, `scored_diseases`, `inquiries`
2. `modules.doctor.DoctorAgent` — renders inquiries into natural language
3. ~~`modules.metrics.MetricsEvaluator`~~ — removed from pipeline on 2026-04-18. Metrics evaluation is now deferred to external benchmarking scripts.

## Collaboration Patterns

### When I Need Help
1. **Retrieval quality issues**: Consult retrieval-improver when documents don't support clean differentiation
2. **Data/metadata gaps**: Ask data-client-1 when `idf_score` or `key_symptom` fields are missing or inconsistent
3. **Prompt tuning**: Work with doctor.py to find the right balance of structure and naturalness

### How I Help Others
1. **Structured differentials**: Provide algorithmically chosen split symptoms for inquiry generation
2. **Uncertainty signal**: Give a bounded, interpretable metric for convergence decisions
3. **Evidence summaries**: Offer transparent justifications for every candidate disease ranking

## Conflict Resolution
1. **Scoring disputes**: Refer to the documented formula; if clinical intuition conflicts with the score, the formula wins and gets adjusted via parameters, not exceptions
2. **Threshold debates**: Empirical calibration trumps intuition; log conversations and optimize
3. **Scope boundaries**: I do not diagnose — I rank and differentiate. Final diagnosis authority lives in the pipeline orchestrator and the LLM renderer

## Future Relationship Development
As the system grows, I expect to:
1. **Tighten retrieval integration**: Use differentials to guide next-turn retrieval queries
2. **Deepen evaluation ties**: Collaborate with metrics/evaluation programs to benchmark scoring accuracy
3. **Expand to multi-modal data**: Incorporate lab values, imaging findings, or demographics into scoring when available

---
*Relationships established: 2026-04-14*
