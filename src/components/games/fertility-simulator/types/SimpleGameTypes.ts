// Simple Game Level interface for 2D compatibility
export interface SimpleGameLevel {
  id: number;
  title: string;
  description: string;
  clinicalCase: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  hint: string;
  infoPanel?: string;
  unlockCriteria: number;
  interactions: string[];
  difficulty: number;
}

// Convert complex GameLevel to SimpleGameLevel
export function convertToSimpleLevel(level: any): SimpleGameLevel {
  return {
    id: level.id,
    title: level.title,
    description: level.description,
    clinicalCase: level.clinicalCases?.[0]?.patientInfo?.symptoms?.join(', ') || 'Clinical case information',
    question: level.interactions?.[0]?.type || 'What is the most appropriate action?',
    options: [
      'Option A - Conservative management',
      'Option B - Medical intervention', 
      'Option C - Surgical approach',
      'Option D - Refer to specialist'
    ],
    correctAnswer: 'Option B - Medical intervention',
    explanation: level.interactions?.[0]?.feedback?.correct || 'This is the correct approach based on clinical guidelines.',
    hint: level.interactions?.[0]?.hints?.[0] || 'Consider the patient presentation and standard protocols.',
    infoPanel: level.infoPanels?.[0]?.content?.definition || undefined,
    unlockCriteria: level.unlockCriteria || 0,
    interactions: level.interactions?.map((i: any) => i.type) || ['clinical assessment'],
    difficulty: level.difficulty === 'expert' ? 4 : level.difficulty === 'advanced' ? 3 : level.difficulty === 'intermediate' ? 2 : 1
  };
}
