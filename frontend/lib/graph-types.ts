export interface ScoredDisease {
  name: string;
  score: number;
  matching_symptoms: string[];
  denied_symptoms: string[];
  evidence_summary: string;
  db_b_present: boolean;
  symptom_coverage: number;
}

export interface PatientProfileData {
  summary: string;
  confirmed_propositional_symptoms: string[];
  denied_propositional_symptoms: string[];
  candidate_diseases: string[];
  ruled_out_diseases: string[];
}

export interface TurnSnapshot {
  turn: number;
  uncertainty: number;
  mode: string;
  candidateCount: number;
  dbBCount: number;
  scoredDiseases: ScoredDisease[];
  patientProfile: PatientProfileData;
  confidenceInput?: string;
  alpha?: number;
  nominalCoverage?: number;
  qHat?: number;
  dbBRawCount?: number;
  dbBFilteredCount?: number;
}

export interface GraphData {
  turn: number;
  uncertainty: number;
  mode: string;
  candidateCount: number;
  dbBCount: number;
  scoredDiseases: ScoredDisease[];
  patientProfile: PatientProfileData;
  confidenceInput: string;
  alpha?: number;
  nominalCoverage?: number;
  qHat?: number;
  dbBRawCount?: number;
  dbBFilteredCount?: number;
  analysisHistory?: TurnSnapshot[];
}
