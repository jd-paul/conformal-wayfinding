# Session Log: Dissertation Chapter Drafting — CP Background, RAG, Ch.3

**Date:** 2026-04-20  
**Program:** General Geth (dissertation-writing runtime)  
**Engineer:** JP  
**Description:** Background chapter conformal prediction section, RAG section refinement, and Chapter 3 System Design & Architecture

---

## What We Were Doing

JP needed to advance three sections of his dissertation:
1. A new **Conformal Prediction** theory section for Chapter 2 (Background)
2. A refined **RAG architectures** section (Naive RAG → Conformal RAG → MRD-RAG) with middle-ground tone
3. A complete **Chapter 3: System Design & Architecture** covering requirements, data pipeline, system modules, and frontend

## What We Did

### Deliverable 1: Conformal Prediction Background Section
- Wrote `background_conformal_prediction.tex` (~14KB)
- Structure: Foundations & Guarantees → Established Applications → CP Meets LLMs → The Research Gap
- Key narrative: CP is mature in structured prediction (classification, regression, medical imaging) but rarely applied to LLM *retrieval layers*; most work targets generation/output filtering. This gap motivates the project.
- Citations added: Vovk et al. (2005), Shafer & Vok (2008), Romano et al. (2020, 2019), TRAQ (Li et al.), Conformal-RAG (SIGIR 2025), ConfAgents (2025), Abbasi-Yadkori et al. (2024), Su et al. (2024)
- Web research performed into CP+LLM literature to identify the rarity of retrieval-layer CP

### Deliverable 2: RAG Section (Middle Ground)
- Original text saved to `background_rag_current.tex`
- Heavily academic rewrite saved to `background_rag_improved.tex`
- **Middle-ground version** saved to `background_rag_middleground.tex` (adopted)
- Kept JP's sentence structures and examples (Type 1/2 Diabetes, 0.99→0.72 CONFLARE illustration)
- Fixed technical issues: cosine similarity definition, CONFLARE quantile explanation, removed "naive/naively" repetition
- Added missing foundational citations (Lewis et al. 2020, MedQuAD, Bommasani et al., Kandpal et al.)
- Added explicit research-gap closing paragraph linking MRD-RAG + CONFLARE as the project's contribution

### Deliverable 3: Chapter 3 — System Design & Architecture
- Wrote `ch3_system_design.tex` (~28KB, 326 lines)
- Structure:
  - §3.1 Requirements & Design Rationale (functional reqs FR-1–FR-5, user interaction, clinical use case, safety constraints)
  - §3.2 Data Pipeline (MedQuAD → preprocessing → dual DB → BioClinical-ModernBERT → ChromaDB)
  - §3.3 System Architecture (Process → Retrieve → Analyze → Doctor, with detailed submodule explanations)
  - §3.4 Frontend & Visualisation (chat UI, DDx graph, CP metrics panel)
- Technical accuracy verified against actual codebase:
  - DB-A: 30,793 propositions, DB-B: 9,558 summaries
  - CP thresholds: 0.9795 / 0.9818 / 0.9832
  - Analyzer: 70/30 clinical-fit blend, uncertainty formula (gap 50%, top 30%, viable 20%), DB-B −30% multiplier
  - Process module: two-phase design (LLM integration + deterministic sanitisation)
  - Doctor module: three modes, tone adaptation, <thinking> blocks

### Deliverable 4: UI Figures & LaTeX Integration
- Reviewed actual UI screenshots (`ui_1.png` and `ui_graph_view.png`) to ensure text matched real interface
- Rewrote §3.1.2 (User Interaction Model) to describe dark-themed chat interface, sidebar, CP badges, Show thinking dropdown, token counter
- Provided figure import code for both images with correct Overleaf paths (`Images/ui_1.png`, `Images/ui_graph_view.png`)
- Fixed §3.4.1 to remove incorrect "split-pane" claim; now describes full-width chat with separate visualisation view

## What the Next Geth Needs to Know

1. **Three new `.tex` files are live** in the project root:
   - `background_conformal_prediction.tex` — drop into Ch.2 before the RAG section
   - `background_rag_middleground.tex` — replaces the existing RAG section in Ch.2
   - `ch3_system_design.tex` — Chapter 3, ready for Overleaf

2. **Image paths in Overleaf:** `Images/ui_1.png` (chat UI) and `Images/ui_graph_view.png` (graph view). Both require `\usepackage{graphicx}` and `\usepackage{float}` for `[H]` placement.

3. **Cross-reference dependency:** `ch3_system_design.tex` references `Section~\ref{subsubsec:conflare}` in its closing paragraph. Ensure the CONFLARE subsection label in the RAG section matches exactly.

4. **Citation keys used** that may need adding to `references.bib`:
   - `vovk2005algorithmic`, `shafer2008tutorial`, `romano2020classification`, `romano2019conformalized`
   - `li2024traq`, `feng2025conformalrag`, `zhou2025confagents`
   - `abbasi2024mitigating`, `su2024api`
   - `lewis2020retrieval`, `ben2019medquad`, `bommasani2021opportunities`, `kandpal2023large`

## Corrections Absorbed

- **HTML entity leak:** A `<span class="katex">` tag leaked into the LaTeX in §3.4.3 during file generation. Caught and fixed before handoff.
- **UI description mismatch:** Original §3.1.2 and §3.4.1 assumed a split-pane chat+graph layout visible simultaneously. The actual UI (confirmed via screenshot) is a full-width chat interface with the graph as a separate auditor-facing view. Descriptions corrected.
- **CONFLARE quantile explanation:** JP's original 0.99→0.72 example was kept but anchored with the formal `ceil((1-α)(n+1))`-th smallest formula to prevent mathematical ambiguity.
- **Cosine similarity definition:** Corrected from "calculates the angle" to "computes the dot product of normalised vectors."

## Files Created / Modified

### New
- `background_conformal_prediction.tex`
- `background_rag_current.tex`
- `background_rag_improved.tex`
- `background_rag_middleground.tex`
- `ch3_system_design.tex`
- `geth/geth-memory/2026-04-20-jp-dissertation-chapter-drafting.md`

---

**Memory solidified:** 2026-04-20 by dissertation-writing runtime  
**Next program should know:** The CP background section establishes the research gap (CP rarely used at LLM retrieval layer). The RAG middle-ground section bridges theory to CONFLARE. Chapter 3 is implementation-ready and references actual codebase values. All cross-references and citation keys are listed above.
