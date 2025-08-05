// Game Types and Interfaces for Fertility Expert & Reproduction Simulator

export interface GameLevel {
  id: number;
  title: string;
  description: string;
  category: 'foundation' | 'female-disorders' | 'male-disorders' | 'genetic' | 'advanced-art';
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  objectives: string[];
  timeLimit?: number; // in minutes
  minScore: number;
  maxScore: number;
  unlockCriteria?: number; // previous level ID required
  visualMode: '2d' | '3d' | 'both';
  interactions: GameInteraction[];
  clinicalCases: ClinicalCase[];
  infoPanels: InfoPanel[];
}

export interface GameInteraction {
  id: string;
  type: 'drag-drop' | 'click-identify' | 'slider' | 'timeline' | 'decision-tree' | 'simulation';
  target: string;
  correctResponse: string | number | boolean | string[];
  points: number;
  penaltyPoints: number;
  hints?: string[];
  feedback: {
    correct: string;
    incorrect: string;
  };
}

export interface ClinicalCase {
  id: string;
  condition: string;
  patientInfo: {
    age: number;
    gender: 'male' | 'female';
    symptoms: string[];
    history: string[];
  };
  diagnosticOptions: DiagnosticTest[];
  treatmentOptions: TreatmentOption[];
  correctDiagnosis: string;
  learningObjectives: string[];
}

export interface DiagnosticTest {
  id: string;
  name: string;
  cost: number;
  accuracy: number;
  timeRequired: number;
  indications: string[];
  contraindications?: string[];
  interpretation: string;
}

export interface TreatmentOption {
  id: string;
  name: string;
  successRate: number;
  riskLevel: 'low' | 'moderate' | 'high';
  cost: number;
  duration: string;
  sideEffects: string[];
  indications: string[];
  contraindications?: string[];
}

export interface InfoPanel {
  id: string;
  title: string;
  structure: string; // anatomical structure or condition
  content: {
    definition: string;
    epidemiology?: string;
    pathophysiology?: string;
    clinicalPresentation?: string;
    diagnosticWorkup?: string[];
    management?: string[];
    prognosis?: string;
    references: Reference[];
  };
  multimedia?: {
    images: string[];
    videos: string[];
    animations: string[];
  };
}

export interface Reference {
  type: 'pubmed' | 'textbook' | 'guideline' | 'wikipedia';
  title: string;
  authors?: string[];
  journal?: string;
  year: number;
  url: string;
  pmid?: string; // PubMed ID
}

export interface GameState {
  currentLevel: GameLevel;
  score: number;
  totalScore: number;
  currentScore: number;
  isPlaying: boolean;
  isPaused: boolean;
  timeRemaining: number;
  completedLevels: number[];
  unlockedLevels: number[];
  achievements: Achievement[];
  progress: {
    foundationPhase: number; // percentage
    clinicalPhase: number;
    overallProgress: number;
  };
  settings: {
    soundEnabled: boolean;
    musicEnabled: boolean;
    difficulty: 'adaptive' | 'fixed';
    visualMode: '2d' | '3d' | 'auto';
    hints: boolean;
  };
  statistics: GameStatistics;
  visualMode: '2d' | '3d';
  soundEnabled: boolean;
}

export interface PlayerProgress {
  currentLevel: number;
  completedLevels: Array<{
    levelId: number;
    completed: boolean;
    bestScore: number;
    timeSpent: number;
    attempts: number;
    lastPlayed: Date;
  }>;
  totalScore: number;
  unlockedLevels: number[];
  statistics: {
    totalPlayTime: number;
    levelsCompleted: number;
    averageScore: number;
    bestStreak: number;
    currentStreak: number;
  };
  achievements: string[];
  settings: {
    soundEnabled: boolean;
    musicEnabled: boolean;
    difficulty: string;
  };
}

export interface LevelInteraction {
  id: string;
  type: 'drag-drop' | 'click-identify' | 'slider' | 'timeline' | 'decision-tree' | 'simulation';
  target: string;
  correctResponse: string | number | boolean | string[];
  points: number;
  penaltyPoints: number;
  feedback: {
    correct: string;
    incorrect: string;
  };
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: Date;
  criteria: string;
  points: number;
}

export interface GameStatistics {
  totalPlayTime: number; // in minutes
  averageScore: number;
  perfectLevels: number;
  hintsUsed: number;
  fastCompletions: number;
  clinicalCasesCompleted: number;
  favoriteCategory: string;
  streakRecord: number;
}

export interface AudioClip {
  id: string;
  name: string;
  type: 'sfx' | 'music' | 'narration';
  url: string;
  volume: number;
  duration: number;
}

export interface Animation {
  id: string;
  name: string;
  type: 'gsap' | 'svg' | 'threejs' | 'css';
  trigger: 'success' | 'failure' | 'completion' | 'unlock' | 'interaction';
  duration: number;
  config: Record<string, unknown>;
}

// 3D Model Types
export interface ThreeDModel {
  id: string;
  name: string;
  category: 'anatomy' | 'cell' | 'chromosome' | 'process';
  modelUrl: string; // glTF format
  textures: string[];
  animations: ModelAnimation[];
  interactionPoints: InteractionPoint[];
  scale: [number, number, number];
  position: [number, number, number];
  rotation: [number, number, number];
}

export interface ModelAnimation {
  name: string;
  duration: number;
  loop: boolean;
  triggers: string[];
}

export interface InteractionPoint {
  id: string;
  position: [number, number, number];
  label: string;
  infoPanelId: string;
  highlightColor: string;
}

// Sperm Journey Types (Level 3)
export interface SpermJourneyConfig {
  obstacles: Obstacle[];
  checkpoints: Checkpoint[];
  environmentalFactors: EnvironmentalFactor[];
  successCriteria: SuccessCriteria;
}

export interface Obstacle {
  id: string;
  type: 'cervical-mucus' | 'immune-cell' | 'acidic-environment' | 'tube-cilia';
  position: [number, number, number];
  difficulty: number;
  avoidanceStrategy: string;
  biologicalExplanation: string;
}

export interface Checkpoint {
  id: string;
  name: string;
  position: [number, number, number];
  requiredTime: number;
  biologicalProcess: string;
  pointsAwarded: number;
}

export interface EnvironmentalFactor {
  id: string;
  name: string;
  effect: 'positive' | 'negative' | 'neutral';
  description: string;
  visualRepresentation: string;
}

export interface SuccessCriteria {
  minimumSpermCount: number;
  timeLimit: number;
  criticalCheckpoints: string[];
  bonusObjectives: string[];
}

// PCOS Simulation Types (Advanced Levels)
export interface PCOSSimulation {
  hormoneLevels: {
    lh: number;
    fsh: number;
    testosterone: number;
    insulin: number;
    glucose: number;
  };
  symptoms: PCOSSymptom[];
  treatments: PCOSTreatment[];
  rotterdamCriteria: RotterdamCriteria;
}

export interface PCOSSymptom {
  id: string;
  name: string;
  severity: 1 | 2 | 3 | 4 | 5;
  present: boolean;
  description: string;
}

export interface PCOSTreatment {
  id: string;
  name: string;
  mechanism: string;
  effectiveness: number;
  sideEffects: string[];
  contraindications: string[];
  cost: number;
}

export interface RotterdamCriteria {
  oligoOvulation: boolean;
  clinicalHyperandrogenism: boolean;
  biochemicalHyperandrogenism: boolean;
  polycysticOvaries: boolean;
  exclusionOfOtherCauses: boolean;
}

// Karyotype Analysis Types (Genetic Levels)
export interface KaryotypeChallenge {
  chromosomes: Chromosome[];
  correctKaryotype: string;
  abnormalities: ChromosomalAbnormality[];
  analysisTools: AnalysisTool[];
  clinicalCorrelation: string;
}

export interface Chromosome {
  id: string;
  number: number;
  type: 'autosome' | 'sex-chromosome';
  structure: 'normal' | 'deletion' | 'duplication' | 'translocation' | 'inversion';
  position: [number, number];
  selected: boolean;
}

export interface ChromosomalAbnormality {
  type: 'trisomy' | 'monosomy' | 'structural';
  chromosome: string;
  description: string;
  clinicalSignificance: string;
  frequency: number;
}

export interface AnalysisTool {
  id: string;
  name: string;
  function: string;
  usage: string;
}

export type ViewMode = '2d' | '3d';
export type GamePhase = 'menu' | 'tutorial' | 'gameplay' | 'completion' | 'paused';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';
