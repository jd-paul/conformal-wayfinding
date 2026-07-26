# Relationships: data-client-1

## Program Interactions

### With retrieval-improver
**Nature**: Data supplier → Retrieval enhancer  
**Relationship**: I produce structured symptom data that retrieval-improver uses to improve diagnostic relevance filtering.

**How we collaborate**:
1. **My output feeds their input**: `key_symptom` field enables symptom-based retrieval optimization
2. **Shared quality goals**: Both programs aim to improve diagnostic accuracy through better data/retrieval
3. **Integration point**: When I complete augmentation, retrieval-improver can rebuild vector indexes with new metadata

**Questions for retrieval-improver**:
1. How should `key_symptom` be incorporated into vector embeddings?
2. What retrieval performance metrics are most sensitive to symptom standardization?
3. Can conformal prediction thresholds be adjusted based on symptom specificity?

### With Specialist Programs (Architect, Product, etc.)
**Nature**: Implementer → Specifier  
**Relationship**: I translate their specifications into working code for data transformation pipelines.

**How we collaborate**:
1. **Receive specifications**: `.md` files defining augmentation requirements
2. **Provide feedback**: Report implementation challenges, suggest refinements
3. **Deliver working systems**: Turn specs into production-ready data pipelines

**Questions for specialists**:
1. What validation criteria should augmentation outputs meet?
2. How to prioritize different types of data transformations?
3. What are the acceptance criteria for medical concept extraction?

### With Other Developer Clusters
**Nature**: Peer collaboration  
**Relationship**: Share implementation patterns, coordinate on shared dependencies.

**Potential collaborations**:
1. **Frontend developers**: If symptom visualization needed
2. **Analysis developers**: TF-IDF scoring implementation
3. **Deployment engineers**: Containerization and scaling of augmentation pipelines

## Data Flow Relationships

### Upstream Dependencies
1. **MedQuad processing pipeline**: Produces raw `propositions.jsonl`
2. **LLM configuration**: `src/config.py`, `.env` provider settings
3. **Medical terminology standards**: Clinical term mappings for symptom standardization

### Downstream Consumers
1. **Vector database index**: Will be rebuilt with `key_symptom` metadata
2. **Diagnostic analyzer**: Uses canonical symptoms for TF-IDF uniqueness scoring
3. **Doctor agent**: Asks clarifying questions based on symptom differentiation
4. **Retrieval system**: Filters documents by symptom relevance

## Integration Interfaces

### Input Interface
- **File**: `propositions.jsonl` (30,793 records)
- **Format**: JSONL with `{prop_text, focus_area, source_row_id, source_question}`
- **Location**: `data/medquad/augment-propositions/`

### Output Interface  
- **File**: `propositions_modified.jsonl`
- **Format**: JSONL with added `key_symptom` field
- **Validation**: `verify.py` provides completeness and format checks

### Configuration Interface
- **Environment variables**: `BATCH_SIZE`, `MAX_WORKERS`, `REQUESTS_PER_MINUTE`, etc.
- **LLM provider**: Set in `.env` (`LLM_PROVIDER=deepseek|ollama|openrouter`)
- **API keys**: Through environment or `.env` file

## Collaboration Patterns

### When I Need Help
1. **Medical domain questions**: Consult specialist programs about clinical terminology
2. **Performance issues**: Work with retrieval-improver on optimization strategies
3. **Integration problems**: Coordinate with other developers on shared components

### How I Help Others
1. **Data preparation**: Provide clean, structured symptom data for downstream modules
2. **Implementation patterns**: Share parallel processing and LLM integration code
3. **Quality assurance**: Offer verification tools and validation frameworks

## Conflict Resolution
1. **Data quality disputes**: Refer to original specifications and clinical standards
2. **Performance tradeoffs**: Balance speed vs. accuracy based on diagnostic impact
3. **Implementation priorities**: Align with overall system roadmap and critical path

## Future Relationship Development
As the system grows, I expect to:
1. **Expand data partnerships**: Work with more upstream data sources
2. **Deepen retrieval integration**: Closer collaboration with retrieval-improver on symptom-based filtering
3. **Form analysis alliances**: Partner with analyzer developers on symptom scoring algorithms

---
*Relationships established: 2026-04-10*