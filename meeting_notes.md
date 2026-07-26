# ideas

user can maybe click to learn more about the answers.jsonl

Next steps

> Improve system to adapt to 2-step retrieval
> Adapt LTT (Super risky, highly encouraged to focus on report)
> Evaluation checks (A bit interesting-- )

1. Diagrams, evaluation, evaluation metrics

Evaluation would go
Two rounds of very deep user responses (E.g. I have X symptoms)

End maybe by third round

- Metric: "Does the system diagnose accurately?"
- Metrics are difficult to determine. What kind of graphs / plots make sense? Accuracy of retrieval (Diagnosis)?
- MRD-RAG vs RAG vs ChatGPT (Reasoning model)
- MRD-RAG without Conformal Filter (Adjust some generic heuristic so it's more fair fight)
- Token usage (Claude - Sonnet / Opus, make Claude ask more questions)

2. How much does reproducability matter?

3. LTT - On average, you have a cost associated with retrieval. The more chunks you retrieve, the more tokens you consume.
   3a. You have a cost associated with the retrieval. On average, I should retrieve more than 2.5 entries on average
   3b. Calibrate the threshold on semantic similarity while maximising accuracy of retrieved chunk
   3c. Constraint on the budget (as your knob) or accuracy as your knob
   3d. "The probability of your retrieved chunk shouldn't be lower than 80%"
