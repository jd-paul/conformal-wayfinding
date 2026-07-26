(.venv) PS C:\kSWE\dissertation> python .\test_main.py
Initializing pipeline...
Initializing Medical Wayfinding Agent...
No sentence-transformers model found with name thomas-sounack/BioClinical-ModernBERT-base. Creating a new one with mean pooling.
• Loading embeddings on CUDA... done.
• Initializing pipeline components...Retriever: Connected to collections: propositions, summaries
No sentence-transformers model found with name thomas-sounack/BioClinical-ModernBERT-base. Creating a new one with mean pooling.
done.
Researching Glaucoma from local DB...
Research summary:
Disease: Glaucoma

Summary:

- The patient presented with progressive vision loss, characterized by a gradual decline in peripheral and central vision. A comprehensive eye exam revealed increased intraocular pressure. The presence of optic nerve damage also pointed towards this condition. A family hi...

============================================================
AUTOMATED TEST: Glaucoma (accurate patient)
============================================================

Patient: Hello, doctor. I’ve been a bit worried about my eyesight lately. Over the past few months, I’ve noticed things around the edges seem a little blurry or dim, like I’m slowly losing the side vision. It doesn’t hurt at all, but it’s starting to make things like driving a bit more difficult.

────────────────────────── TURN 1 ──────────────────────────

[Process] Updating patient profile...
• Symptoms: 4 confirmed
Propositional: I have blurry or dim peripheral vision, I have difficulty driving due to vision changes, I have gradual onset of vision changes over months, I have painless vision changes
• Summary: Patient presents with a gradual onset of painless peripheral vision blurring/dim...
[Retrieve] Querying medical databases...
Retriever: Applied conformal filter with q=0.9795 (95%)
Retriever: Documents before filtering: 10
Retriever: Documents after filtering: 1
• DB-A (propositions): 79 documents
• DB-B (summaries): 1 documents
[Analyze] Identifying candidate diseases...
[Analyzer] Processing 79 DB-A docs, 1 DB-B docs
[Analyzer] Found 61 unique diseases
[Analyzer] Truncated to top 15 candidates
[Analyzer] Running LLM clinical ranking...
[Analyzer] Ranked 15 diseases
• Glaucoma: 0.900
• Retinitis Pigmentosa: 0.800
• Cataract: 0.500
• Diabetic Retinopathy: 0.400
• Pars Planitis: 0.300
[Analyzer] Uncertainty: 0.889
• Candidate diseases: 10
• Top candidates with scores: 1. Glaucoma: 0.900 (LLM clinical fit: 0.900. Perfect fit for the patient's presentation. The hallmark symptom of painless, progressive peripheral vision loss is explicitly matched. The gradual onset over months and functional impairment (difficulty driving) are classic for glaucoma. No contradictions exist.) 2. Retinitis Pigmentosa: 0.800 (LLM clinical fit: 0.800. Strong fit. The core symptom of progressive peripheral vision loss is a perfect match. The gradual onset and painless nature are consistent. The absence of reported night blindness (nyctalopia) is a minor omission, but it can be a later or less prominent symptom in some presentations.) 3. Cataract: 0.500 (LLM clinical fit: 0.500. Moderate fit. Cataracts cause gradual, painless vision deterioration. While they often cause generalized blur and glare, significant peripheral field loss is not a classic early feature. The patient's specific complaint of peripheral dimming is more suggestive of a retinal or optic nerve problem than a primarily media opacity.) 4. Diabetic Retinopathy: 0.400 (LLM clinical fit: 0.400. Moderate fit. Can cause progressive vision loss and is often painless. However, it typically presents with central blurring (from macular edema) or sudden floaters/vision loss (from vitreous hemorrhage), not isolated, gradual peripheral dimming. The absence of a stated diabetes history is a key omission, making it less likely.) 5. Pars Planitis: 0.300 (LLM clinical fit: 0.300. Poor fit. While it can cause progressive vision loss and floaters, it is a form of uveitis. The patient reports no pain, but pars planitis is often associated with inflammatory symptoms like floaters, which are denied in the summary ('Denied symptoms: None' but floaters not mentioned as present). The primary symptom of peripheral blurring is not a hallmark.)
• Questions prepared: 3
[Doctor] Generating response...
Doctor: Hello. Thank you for sharing that with me. It's completely understandable to be worried when you notice changes in your vision, especially when it starts to affect daily activities like driving. You've described the situation very clearly—a painless, gradual dimming of your side vision over several months.

To help us figure out what might be going on, I'd like to ask a couple of specific questions that can point us in the right direction.

First, do you have any family history of eye conditions, particularly glaucoma or retinitis pigmentosa?

And second, have you noticed any new difficulty with your night vision, like trouble driving in the dark, or needing much brighter light to read than you used to?

• Tokens (this turn): 1,312 (in: 1,170, out: 142)
• Tokens (cumulative): 1,312 (in: 1,170, out: 142)
[Metrics] Uncertainty: 0.89 | Candidates: 10 | Turn: 1
────────────────────────────────────────────────────────────

Patient: Yes, actually, my mother was diagnosed with glaucoma a few years ago. She's been managing it with eye drops. I don't know of any other family history of eye conditions like retinitis pigmentosa.

As for night vision, I haven't noticed a specific problem with seeing in the dark, but I have become more sensitive to bright lights, especially headlights at night—they seem to glare more than they used to. I haven't needed brighter light for reading, but I do find myself turning on more lamps in the room to feel like I have enough overall light.

────────────────────────── TURN 2 ──────────────────────────

[Process] Updating patient profile...
• Symptoms: 6 confirmed
Propositional: I have a family history of glaucoma, I have blurry or dim peripheral vision, I have difficulty driving due to vision changes, I have gradual onset of vision changes over months, I have increased sensitivity to bright lights/glare, I have painless vision changes
Denied: I have a family history of retinitis pigmentosa, I have difficulty with night vision, I need brighter light for reading  
 • Summary: Patient presents with a gradual onset of painless peripheral vision blurring/dim...
[Retrieve] Querying medical databases...
Retriever: Applied conformal filter with q=0.9795 (95%)
Retriever: Documents before filtering: 10
Retriever: Documents after filtering: 0
• DB-A (propositions): 64 documents
• DB-B (summaries): 0 documents
[Analyze] Identifying candidate diseases...
[Analyzer] Processing 64 DB-A docs, 0 DB-B docs
[Analyzer] Found 11 unique diseases
[Analyzer] Running LLM clinical ranking...
[Analyzer] Ranked 11 diseases
• Glaucoma: 0.950
• Retinitis Pigmentosa: 0.600
• Cataract: 0.500
• Age-Related Macular Degeneration: 0.200
• Pars Planitis: 0.200
[Analyzer] Uncertainty: 0.632
• Candidate diseases: 10
• Top candidates with scores: 1. Glaucoma: 0.950 (LLM clinical fit: 0.950. Perfect fit for the patient's presentation. Hallmark symptoms of painless, gradual peripheral vision loss and functional impairment (difficulty driving) are present. The family history of glaucoma is a major risk factor. Increased sensitivity to glare is a common complaint in glaucoma. No contradictions exist.) 2. Retinitis Pigmentosa: 0.600 (LLM clinical fit: 0.600. Moderate fit. The patient has progressive peripheral vision loss, which is a hallmark. However, the patient specifically denies difficulty with night vision and needing brighter light for reading, which are classic early symptoms. The denied family history also reduces the fit, though de novo cases occur.) 3. Cataract: 0.500 (LLM clinical fit: 0.500. Moderate fit. Symptoms of glare sensitivity and gradual, painless vision changes match. However, cataracts typically cause more generalized blurring and dimming of vision (often described as 'looking through a dirty window') rather than a specific peripheral field loss. The functional impairment could be consistent.) 4. Age-Related Macular Degeneration: 0.200 (LLM clinical fit: 0.200. Poor fit. AMD primarily affects central vision (causing scotoma, metamorphopsia), not peripheral vision. The patient's symptoms of peripheral blurring/dimming and difficulty with peripheral tasks like driving strongly contradict the central pathology of AMD. Only the 'painless' aspect matches.) 5. Pars Planitis: 0.200 (LLM clinical fit: 0.200. Poor fit. While it can cause progressive vision loss and blurring, pars planitis is an intermediate uveitis. It is typically associated with symptoms like floaters and inflammation, which are not mentioned. The painless, isolated peripheral field loss is not characteristic.)
• Questions prepared: 3
[Doctor] Generating response...
Doctor: Thank you for that detailed information. It's very helpful to know about your mother's glaucoma, as that is an important piece of family history. I also appreciate you clarifying the specifics about your light sensitivity—that you're noticing more glare from headlights at night, rather than a general difficulty seeing in the dark.

Based on what you've shared so far, we're looking at a few different possibilities for what could be causing this gradual change in your side vision. To help narrow things down, I'd like to ask a couple of more specific questions.

First, have you ever noticed any halos or rainbow-colored rings around lights, especially at night?

And second, have you experienced any episodes of sudden, severe eye pain, headache, nausea, or vomiting?

• Tokens (this turn): 1,711 (in: 1,558, out: 153)
• Tokens (cumulative): 3,023 (in: 2,728, out: 295)
[Metrics] Uncertainty: 0.63 | Candidates: 10 | Turn: 2
────────────────────────────────────────────────────────────

Patient: No, I haven't seen any halos or rainbow rings around lights. I've been paying more attention to lights at night because of the glare, but they just look bright and scattered, not with any colored rings.

And I haven't had any sudden pain or anything like that at all. My eyes haven't hurt, and I haven't had any severe headaches or felt sick to my stomach. The vision change has been very slow and completely painless from the start.

────────────────────────── TURN 3 ──────────────────────────

[Process] Updating patient profile...
• Symptoms: 6 confirmed
Propositional: I have a family history of glaucoma, I have blurry or dim peripheral vision, I have difficulty driving due to vision changes, I have gradual onset of vision changes over months, I have increased sensitivity to bright lights/glare, I have painless vision changes
Denied: I have a family history of retinitis pigmentosa, I have difficulty with night vision, I have experienced nausea, I have experienced severe headache, I have experienced sudden, severe eye pain, I have experienced vomiting, I have seen halos or rainbow-colored rings around lights, I need brighter light for reading
• Summary: Patient presents with a gradual onset of painless peripheral vision blurring/dim...
[Retrieve] Querying medical databases...
Retriever: Applied conformal filter with q=0.9795 (95%)
Retriever: Documents before filtering: 10
Retriever: Documents after filtering: 0
• DB-A (propositions): 60 documents
• DB-B (summaries): 0 documents
[Analyze] Identifying candidate diseases...
[Analyzer] Processing 60 DB-A docs, 0 DB-B docs
[Analyzer] Found 10 unique diseases
[Analyzer] Running LLM clinical ranking...
[Analyzer] Ranked 10 diseases
• Glaucoma: 0.950
• Retinitis Pigmentosa: 0.400
• Cataract: 0.350
• Age-Related Macular Degeneration: 0.200
• Pars Planitis: 0.150
[Analyzer] Uncertainty: 0.421
• Candidate diseases: 10
• Top candidates with scores: 1. Glaucoma: 0.950 (LLM clinical fit: 0.950. Perfect fit for primary open-angle glaucoma. Hallmark symptoms are present: painless, gradual peripheral vision loss causing functional impairment (driving difficulty), increased sensitivity to glare, and a strong family history. No contradictions; denied symptoms (sudden pain, halos, nausea) are typical of acute angle-closure glaucoma, not the chronic form.) 2. Retinitis Pigmentosa: 0.400 (LLM clinical fit: 0.400. Moderate fit due to overlapping features: progressive, painless peripheral vision loss and photophobia. However, key contradictions exist: patient denies specific difficulty with night vision (a hallmark) and denies a family history of RP. The functional impairment pattern is consistent, but the absence of nyctalopia and family history reduces the fit.) 3. Cataract: 0.350 (LLM clinical fit: 0.350. Poor to moderate fit. Matches include gradual, painless vision changes, glare sensitivity, and potential functional impairment. However, cataracts typically cause generalized blur and central vision issues, not isolated peripheral blurring/dimming. The symptom pattern is more specific for a retinal/optic nerve process.) 4. Age-Related Macular Degeneration: 0.200 (LLM clinical fit: 0.200. Poor fit. While it shares gradual, painless vision loss, AMD is a disease of central vision (macula), causing central scotoma and difficulty with tasks like reading. The patient's primary complaint is blurry/dim peripheral vision, which is contradictory to AMD's hallmark presentation.) 5. Pars Planitis: 0.150 (LLM clinical fit: 0.150. Poor fit. Can cause progressive vision loss and blur, but it is an intermediate uveitis. Key symptoms like floaters (from vitritis) are not reported. The presentation is typically more symptomatic with inflammation, and the isolated peripheral vision complaint is not characteristic.)
• Questions prepared: 3
[Doctor] Generating response...
Doctor: Thank you for clarifying that. It's very helpful to know you haven't seen any colored rings or experienced any pain or headaches. That paints a clearer picture of a slow, steady change.

Based on everything you've told me—the gradual loss of side vision, the sensitivity to glare, your family history, and the absence of pain or halos—one of the key possibilities we need to consider is glaucoma, specifically the chronic, slow-moving kind your mother has. It's a condition where pressure can build up in the eye and slowly damage the nerve responsible for peripheral vision, often without any pain.

To help us distinguish between this and other potential causes, I have a couple of specific questions.

First, when you're looking straight ahead, have you noticed any specific blank spots or missing patches in your side vision? For example, like a part of a person's face or a road sign seeming to disappear when you look at them directly?

Second, do you have any other medical conditions, such as diabetes or high blood pressure?

• Tokens (this turn): 2,095 (in: 1,888, out: 207)
• Tokens (cumulative): 5,118 (in: 4,616, out: 502)
[Metrics] Uncertainty: 0.42 | Candidates: 10 | Turn: 3
────────────────────────────────────────────────────────────

Patient: I haven't noticed specific blank spots or things disappearing, exactly. It's more like the whole outer area of what I can see has become dimmer and less detailed over the past several months. It's a general fading at the edges, so I might miss someone approaching from the side until they're right in front of me, but if I look directly at something, it seems complete.

I don't have diabetes, and my blood pressure has always been normal at my check-ups. I'm generally healthy otherwise, which is why this change in my vision has been so concerning to me.

────────────────────────── TURN 4 ──────────────────────────

[Process] Updating patient profile...
• Symptoms: 9 confirmed
Propositional: I have a family history of glaucoma, I have blurry or dim peripheral vision, I have difficulty driving due to vision changes, I have gradual onset of vision changes over months, I have increased sensitivity to bright lights/glare, I have no diabetes, I have no specific blank spots or missing patches in side vision, I have normal blood pressure, I have painless vision changes
Denied: I have a family history of retinitis pigmentosa, I have diabetes, I have difficulty with night vision, I have experienced nausea, I have experienced severe headache, I have experienced sudden, severe eye pain, I have experienced vomiting, I have high blood pressure, I have seen halos or rainbow-colored rings around lights, I need brighter light for reading
• Summary: Patient presents with a gradual onset of painless peripheral vision blurring/dim...
[Retrieve] Querying medical databases...
Retriever: Applied conformal filter with q=0.9795 (95%)
Retriever: Documents before filtering: 10
Retriever: Documents after filtering: 0
• DB-A (propositions): 66 documents
• DB-B (summaries): 0 documents
[Analyze] Identifying candidate diseases...
[Analyzer] Processing 66 DB-A docs, 0 DB-B docs
[Analyzer] Found 10 unique diseases
[Analyzer] Running LLM clinical ranking...
[Analyzer] Ranked 10 diseases
• Glaucoma: 0.950
• Retinitis Pigmentosa: 0.400
• Cataract: 0.300
• Acute Zonal Occult Outer Retinopathy: 0.100
• Age-Related Macular Degeneration: 0.100
[Analyzer] Uncertainty: 0.421
• Candidate diseases: 10
• Top candidates with scores: 1. Glaucoma: 0.950 (LLM clinical fit: 0.950. Perfect fit for primary open-angle glaucoma. Hallmark symptoms present: painless, gradual peripheral vision loss (described as blurry/dim), functional impairment (driving difficulty), and a strong family history. Increased sensitivity to glare is common. No contradictions: denies acute angle-closure symptoms (pain, halos, nausea). The presentation is classic for asymptomatic, progressive optic neuropathy.) 2. Retinitis Pigmentosa: 0.400 (LLM clinical fit: 0.400. Moderate fit due to overlapping features: progressive peripheral vision loss and photophobia. However, key contradictions: patient specifically denies difficulty with night vision (nyctalopia is a hallmark) and denies a family history of RP. The description of vision loss as a general dimming without specific scotomas is also less typical for RP's classic 'ring scotoma' pattern.) 3. Cataract: 0.300 (LLM clinical fit: 0.300. Poor fit. While cataracts can cause gradual, painless vision blurring and glare sensitivity, the primary deficit described is peripheral vision loss. Cataracts typically cause generalized blur or central visual degradation. The absence of reported need for brighter light for reading or changes in color perception are minor omissions, but the wrong pattern of vision loss (peripheral vs. central/generalized) is a major mismatch.) 4. Acute Zonal Occult Outer Retinopathy: 0.100 (LLM clinical fit: 0.100. Poor fit. AZOOR typically presents with acute or subacute onset of photopsias (flashing lights) and scotomas, often in young women. The patient describes a gradual, painless dimming over months and denies photopsia. The tempo and symptom profile do not match.) 5. Age-Related Macular Degeneration: 0.100 (LLM clinical fit: 0.100. Poor fit. Major anatomical contradiction. AMD is a disease of central vision (macula), causing central scotomas, metamorphopsia, and difficulty with tasks like reading. The patient's primary complaint is blurry/dim peripheral vision, which is not a feature of AMD. The 'painless' match is non-specific.)
• Questions prepared: 3
[Doctor] Generating response...

╭─ Doctor's Thinking ────────────────────────────────────╮
│ The patient's latest message provides crucial clarifyi │
│ │
│ This strongly reinforces Glaucoma (score 0.950) as the │
│ │
│ The diagnostic uncertainty is moderate (0.42), so we a │
│ │
│ Looking at the prioritized questions: │
│ 1. **Central vision changes (targeting AMD):** This i │
│ 2. **High intraocular pressure or optic nerve appeara │
│ 3. **Transient vision loss (targeting Multiple Sclero │
│ │
│ Therefore, the most important and efficient next step │
│ │
│ My response will: 1) Acknowledge and validate their de │
╰────────────────────────────────────────────────────────╯
Doctor: Thank you for that very clear description. It's extremely helpful to understand that it's a general dimming at the edges rather than specific missing patches. That detail, along with your family history and the painless, gradual nature of the change, is very telling.

It points us strongly toward one possibility in particular: a chronic form of glaucoma, similar to what your mother has. This type doesn't cause pain or halos, but instead very slowly affects the side vision, exactly as you've described. The increased glare sensitivity also fits with this picture.

To move from possibility toward confirmation, I need to ask two specific questions that will guide our next steps.

First, during any past eye exams, has a doctor ever mentioned that you have high pressure inside your eyes, or noted that the appearance of your optic nerve—the part at the back of the eye—looked unusual?

And second, while your main concern is your side vision, have you noticed any recent changes in your _central_ vision? For example, do straight lines, like door frames or lines of text, ever appear wavy or distorted to you?

• Tokens (this turn): 3,156 (in: 2,374, out: 782)
• Tokens (cumulative): 8,274 (in: 6,990, out: 1,284)
[Metrics] Uncertainty: 0.42 | Candidates: 10 | Turn: 4
────────────────────────────────────────────────────────────

Patient: I don't recall a doctor ever mentioning high pressure in my eyes or anything unusual about my optic nerve during past check-ups. My last comprehensive eye exam was a few years ago, and everything was said to be normal at that time.

As for my central vision, I haven't noticed any wavy lines or distortions. When I look directly at something, it still seems sharp and clear. The problem really is confined to the edges—it's like the world is slowly closing in from the sides, but what's right in front of me looks fine.

────────────────────────── TURN 5 ──────────────────────────

[Process] Updating patient profile...
• Symptoms: 12 confirmed
Propositional: I have a family history of glaucoma, I have blurry or dim peripheral vision, I have difficulty driving due to vision changes, I have gradual onset of vision changes over months, I have increased sensitivity to bright lights/glare, I have no changes in central vision, I have no diabetes, I have no history of high intraocular pressure, I have no history of unusual optic nerve appearance, I have no specific blank spots or missing patches in side vision, I have normal blood pressure, I have painless vision changes
Denied: I have a family history of retinitis pigmentosa, I have diabetes, I have difficulty with night vision, I have experienced nausea, I have experienced severe headache, I have experienced sudden, severe eye pain, I have experienced vomiting, I have high blood pressure, I have high intraocular pressure, I have seen halos or rainbow-colored rings around lights, I have unusual optic nerve appearance, I have wavy or distorted central vision, I need brighter light for reading
• Summary: Patient presents with a gradual onset of painless peripheral vision blurring/dim...
[Retrieve] Querying medical databases...
Retriever: Applied conformal filter with q=0.9795 (95%)
Retriever: Documents before filtering: 10
Retriever: Documents after filtering: 0
• DB-A (propositions): 71 documents
• DB-B (summaries): 0 documents
[Analyze] Identifying candidate diseases...
[Analyzer] Processing 71 DB-A docs, 0 DB-B docs
[Analyzer] Found 10 unique diseases
[Analyzer] Running LLM clinical ranking...
Traceback (most recent call last):
File "C:\kSWE\dissertation\test_main.py", line 334, in <module>
sys.exit(main())
^^^^^^
File "C:\kSWE\dissertation\test_main.py", line 323, in main
result = test.run()
^^^^^^^^^^
File "C:\kSWE\dissertation\test_main.py", line 249, in run
result = process_turn(
^^^^^^^^^^^^^
File "C:\kSWE\dissertation\main.py", line 178, in process_turn
analysis_result = pipeline.analyzer.analyze(
^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\modules\analyze_new.py", line 388, in analyze
scored_diseases = self.\_clinical_rank(candidates, patient_profile)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\modules\analyze_new.py", line 238, in \_clinical_rank
response = self.ranking_llm.invoke(prompt)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\langchain_core\language_models\chat_models.py", line 402, in invoke
self.generate_prompt(
File "C:\kSWE\dissertation\.venv\Lib\site-packages\langchain_core\language_models\chat_models.py", line 1123, in generate_prompt  
 return self.generate(prompt_messages, stop=stop, callbacks=callbacks, **kwargs)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\langchain_core\language_models\chat_models.py", line 933, in generate
self.\_generate_with_cache(
File "C:\kSWE\dissertation\.venv\Lib\site-packages\langchain_core\language_models\chat_models.py", line 1235, in \_generate_with_cache  
 result = self.\_generate(
^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\langchain_openai\chat_models\base.py", line 1487, in \_generate
raw_response = self.client.with_raw_response.create(**payload)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\openai_legacy_response.py", line 367, in wrapped
return cast(LegacyAPIResponse[R], func(*args, \*\*kwargs))
^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\openai_utils_utils.py", line 286, in wrapper
return func(*args, **kwargs)
^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\openai\resources\chat\completions\completions.py", line 1211, in create
return self.\_post(
^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\openai_base_client.py", line 1297, in post
return cast(ResponseT, self.request(cast_to, opts, stream=stream, stream_cls=stream_cls))
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\openai_base_client.py", line 1005, in request
response = self.\_client.send(
^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_client.py", line 928, in send
raise exc
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_client.py", line 922, in send
response.read()
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_models.py", line 881, in read
self.\_content = b"".join(self.iter_bytes())
^^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_models.py", line 897, in iter_bytes
for raw_bytes in self.iter_raw():
^^^^^^^^^^^^^^^
^^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_models.py", line 897, in iter_bytes
for raw_bytes in self.iter_raw():
^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_models.py", line 951, in iter_raw
for raw_stream_bytes in self.stream:
^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_client.py", line 153, in **iter**
for chunk in self.\_stream:
^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_transports\default.py", line 127, in **iter**
for part in self.\_httpcore_stream:
^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_models.py", line 951, in iter_raw
for raw_stream_bytes in self.stream:
^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_client.py", line 153, in **iter**
for chunk in self.\_stream:
^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_transports\default.py", line 127, in **iter**
for part in self.\_httpcore_stream:
^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\connection_pool.py", line 407, in **iter**
raise exc from None
for chunk in self.\_stream:
^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpx_transports\default.py", line 127, in **iter**
for part in self.\_httpcore_stream:
^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\connection_pool.py", line 407, in **iter**
raise exc from None
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\connection_pool.py", line 403, in **iter**
for part in self.\_stream:
^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\connection_pool.py", line 407, in **iter**
raise exc from None
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\connection_pool.py", line 403, in **iter**
for part in self.\_stream:
^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\connection_pool.py", line 403, in **iter**
for part in self.\_stream:
^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\http11.py", line 342, in **iter**
raise exc
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\http11.py", line 334, in **iter**
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\http11.py", line 342, in **iter**
raise exc
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\http11.py", line 334, in **iter**
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\http11.py", line 334, in **iter**
for chunk in self.\_connection.\_receive_response_body(**kwargs):
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\http11.py", line 203, in \_receive_response_body
event = self.\_receive_event(timeout=timeout)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_sync\http11.py", line 217, in \_receive_event
data = self.\_network_stream.read(
^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\kSWE\dissertation\.venv\Lib\site-packages\httpcore_backends\sync.py", line 128, in read
return self.\_sock.recv(max_bytes)
^^^^^^^^^^^^^^^^^^^^^^^^^^
File "C:\Program Files\WindowsApps\PythonSoftwareFoundation.Python.3.12_3.12.2800.0_x64**qbz5n2kfra8p0\Lib\ssl.py", line 1232, in recv
return self.read(buflen)
^^^^^^^^^^^^^^^^^
File "C:\Program Files\WindowsApps\PythonSoftwareFoundation.Python.3.12_3.12.2800.0_x64**qbz5n2kfra8p0\Lib\ssl.py", line 1105, in read
return self.\_sslobj.read(len)
^^^^^^^^^^^^^^^^^^^^^^
KeyboardInterrupt
(.venv) PS C:\kSWE\dissertation>
