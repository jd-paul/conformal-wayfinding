import json
with open('experiments/results/20260420_050544_Age-Related_Macular_Degeneration_accurate_mrd_rag_cp_ophthalmology_alpha0.05.json', encoding='utf-8') as f:
    data = json.load(f)

print('=== DIALOGUE HISTORY ===')
for msg in data['dialogue_history']:
    role = msg.get('role', 'unknown')
    content = msg.get('content', '')
    print(f'\n[{role.upper()}]')
    print(content[:500])
    if len(content) > 500:
        print('...')
