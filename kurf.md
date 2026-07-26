# Application Responses — LTT-Based LLM Routing Research Fellowship

> **Note:** Q1 and Q3 have been rewritten to address the feedback discussed. Q2 is preserved from your draft with a minor grammar correction.

---

## 1. What sparked your interest in this particular project? Why would you like to become a research fellow on this project?
*(150–300 words)*

Having just spent my third year building a Conformal Prediction-enhanced RAG system for my dissertation, I am drawn to this project because it represents the natural next step in my exploration of statistically rigorous AI. My dissertation work involved calibrating thresholds on held-out data to guarantee coverage—experience that maps directly onto the LTT framework your project employs. I want to become a research fellow because I am eager to move from single-model guarantees to the richer problem of routing: deciding not just whether one model is confident enough, but which model in a portfolio is the cheapest safe choice.

What excites me most is the understated difficulty of the calibration step itself. LTT must control risk without becoming so conservative that it defaults to the expensive model every time. Balancing formal user-defined guarantees—such as matching the best model 90% of the time—with real cost savings requires careful experimental design around scoring functions and threshold selection. I am particularly interested in how NLP-based classifiers can serve as scoring functions and how the calibration pipeline generalises across diverse query distributions. This fellowship offers the perfect environment to deepen my understanding of statistical risk control while contributing to a publishable, principled routing system.

---

## 2. What are your previous experiences (roles, initiatives, achievements, skills, attributes, or qualifications) that make you a perfect candidate for this particular project?
*(150–300 words)*

My dissertation, a Medical Wayfinding Agent built on a Conformal Prediction-enhanced RAG architecture, has given me direct, hands-on experience with the statistical risk-controlling frameworks central to this project. I engineered a retrieval layer that calibrates conformal thresholds on held-out data to guarantee 95% coverage of true matches, then routes patient queries through an evidence-based scoring system that iteratively narrows diagnoses. This mirrors the LTT calibration and routing logic this research study is developing: I have already built the scoring functions, evaluation datasets, and threshold calibration pipelines described in the fellowship, and I am comfortable with the statistical guarantees involved.

Complementing this, I developed Resume IQ, an NLP classification pipeline in Python using scikit-learn, spaCy, and NLTK. I trained models on 2,000+ self-annotated examples, validated them with k-fold cross-validation, and used L1 regularisation to control variance. This experience translates directly to building robust scoring functions for LLM routing.

At MedibleGo, I implemented a production Python RAG pipeline using OpenAI APIs, giving me practical familiarity with querying, evaluating, and managing costs across different language models.

I have also completed the Stanford Machine Learning Specialisation and IBM Data Science Professional certificates, so I am comfortable with the underlying mathematics. Combined with my scientific Python skills and my experience writing up dissertation research, I am prepared to contribute across the full study, from LTT calibration and routing implementation to the academic paper.

https://github.com/jd-paul

---

## 3. How would becoming an undergraduate research fellow help your future academic and/or career journey?
*(150–300 words)*

This fellowship would be a decisive step toward my goal of pursuing research-engineering roles and eventually graduate study in reliable machine learning systems. While my dissertation introduced me to conformal prediction, this project would force me to engage more deeply with the trade-offs that matter in production: balancing safety and efficiency so the router does not default to the most expensive model out of excessive caution. I want to learn how to translate statistical guarantees into cost-saving infrastructure, and how to evaluate such systems beyond aggregate accuracy toward worst-case risk control.

I am especially motivated by the breadth of research skills on offer. Designing reproducible calibration experiments, building scoring functions that generalise across query types, managing computational workflows, and writing up results for an academic paper are exactly the competencies I need to develop. The opportunity to work closely with Dr. Paoletti and Mr. Pona and contribute to a real code repository and publication would give me an authentic research lifecycle experience that coursework alone cannot replicate. Ultimately, I want to build decision systems that adapt their confidence thresholds under distribution shift, and this project—grounded in LTT’s finite-sample guarantees—provides the ideal theoretical and practical foundation for that trajectory.
