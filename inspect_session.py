import json
with open('experiments/results/20260420_050544_Age-Related_Macular_Degeneration_accurate_mrd_rag_cp_ophthalmology_alpha0.05.json', encoding='utf-8') as f:
    data = json.load(f)

print('Disease:', data['disease'])
print('Domain:', data['domain'])
print('Total turns:', data['total_turns'])
print('Top1 correct:', data['top1_correct'])
print('Final mode:', data['final_mode'])
print()

for i, ts in enumerate(data['turn_snapshots']):
    print(f'--- Turn {ts["turn"]} ---')
    print(f'  Mode: {ts["mode"]}')
    print(f'  Top diseases: {[d["name"] for d in ts["top_diseases"][:3]]}')
    print(f'  Uncertainty: {ts["uncertainty"]:.3f}')
    print(f'  Candidate count: {ts["candidate_disease_count"]}')
    print(f'  DB-B count: {ts["db_b_count"]}')
    print(f'  Confirmed symptoms: {ts["confirmed_symptoms"]}')
    print(f'  Denied symptoms: {ts["denied_symptoms"]}')
    print()
