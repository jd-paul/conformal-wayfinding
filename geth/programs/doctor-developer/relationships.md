# doctor-developer Relationships

## Upstream Dependencies
- **analyzer-developer**: Owns `modules/analyze.py`. I coordinate when scoring logic or differentiating symptoms need to change.
- **retrieval-improver**: Owns `modules/retrieve.py`. I consume its output; when retrieval yields garbage, I escalate root-cause analysis.
- **data-client-1**: Owns the vector DB pipeline and data engineering. If embedding behavior or DB structure changes, I need to know.

## Downstream Consumers
- **Frontend (Next.js)**: Displays thinking blocks and token counts. API contract: assistant messages may contain `thinking` and `tokens` fields.

## Handoff Rules
- If the bug is in the doctor prompt or response format → I fix it directly.
- If the bug is in retrieval strictness or DB paths → I fix `retrieve.py` after checking with `retrieval-improver` memory.
- If the bug requires changing the `PatientProfile` schema or data pipeline architecture → I write the spec AND implement it, then notify `analyzer-developer` and `data-client-1` via memory updates.
