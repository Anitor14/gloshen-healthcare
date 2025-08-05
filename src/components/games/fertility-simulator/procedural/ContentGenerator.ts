/**
 * Procedural Content Generation System
 * Generates dynamic clinical scenarios and adaptive learning content
 */

import React from 'react';
import { GAME_LEVELS, GameLevel } from '../data/GameData';

export interface ContentTemplate {
  id: string;
  type: 'clinical_case' | 'diagnostic_scenario' | 'treatment_protocol' | 'patient_interaction';
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  category: 'fertility' | 'pregnancy' | 'reproductive_health' | 'endocrinology';
  variables: Record<string, string[]>;
  template: string;
  correctAnswerLogic: string;
  explanationTemplate: string;
  hintTemplate: string;
}

export interface GeneratedContent {
  scenario: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  hint: string;
  difficulty: number;
  tags: string[];
  learningObjectives: string[];
}

export interface LearningProfile {
  userId: string;
  strengths: string[];
  weaknesses: string[];
  preferredDifficulty: number;
  completedTopics: string[];
  strugglingTopics: string[];
  learningStyle: 'visual' | 'auditory' | 'kinesthetic' | 'mixed';
  performance: {
    averageScore: number;
    averageTime: number;
    hintUsage: number;
    retryRate: number;
  };
}

class ProceduralContentGenerator {
  private templates: ContentTemplate[] = [];
  private medicalTerms: Record<string, string[]> = {};
  private clinicalPatterns: Record<string, string[]> = {};
  private learningProfiles: Map<string, LearningProfile> = new Map();

  constructor() {
    this.initializeTemplates();
    this.initializeMedicalDatabase();
  }

  private initializeTemplates(): void {
    this.templates = [
      {
        id: 'ovulation_assessment',
        type: 'clinical_case',
        difficulty: 'intermediate',
        category: 'fertility',
        variables: {
          patientAge: ['25', '28', '32', '35', '38'],
          cycleLength: ['26', '28', '30', '32', '35'],
          symptoms: ['mild cramping', 'breast tenderness', 'mood changes', 'increased libido'],
          lhSurge: ['detected', 'not detected', 'inconclusive'],
          cervicalMucus: ['clear and stretchy', 'thick and sticky', 'minimal', 'absent']
        },
        template: 'A {patientAge}-year-old woman presents with a {cycleLength}-day menstrual cycle. She reports {symptoms} and her LH surge test shows {lhSurge} results. Cervical mucus examination reveals {cervicalMucus} consistency.',
        correctAnswerLogic: 'if lhSurge === "detected" && cervicalMucus === "clear and stretchy" then "Peak fertility window"',
        explanationTemplate: 'The combination of {lhSurge} LH surge and {cervicalMucus} cervical mucus indicates the fertility status.',
        hintTemplate: 'Consider the relationship between LH surge timing and cervical mucus changes during ovulation.'
      },
      {
        id: 'hormonal_imbalance',
        type: 'diagnostic_scenario',
        difficulty: 'advanced',
        category: 'endocrinology',
        variables: {
          patientAge: ['22', '26', '29', '33', '36'],
          fshLevel: ['3.2', '8.5', '12.1', '15.8'],
          lhLevel: ['2.1', '6.3', '11.2', '18.5'],
          estrogenLevel: ['low', 'normal', 'elevated'],
          symptoms: ['irregular periods', 'weight gain', 'hirsutism', 'acne', 'mood swings']
        },
        template: 'A {patientAge}-year-old patient presents with {symptoms}. Laboratory results show FSH: {fshLevel} mIU/mL, LH: {lhLevel} mIU/mL, and {estrogenLevel} estrogen levels.',
        correctAnswerLogic: 'if lhLevel > fshLevel && lhLevel > 10 then "PCOS likely"',
        explanationTemplate: 'The LH:FSH ratio and {estrogenLevel} estrogen levels suggest a specific hormonal pattern.',
        hintTemplate: 'Look at the LH to FSH ratio and consider common reproductive endocrine disorders.'
      },
      {
        id: 'fertility_treatment',
        type: 'treatment_protocol',
        difficulty: 'expert',
        category: 'fertility',
        variables: {
          patientAge: ['28', '31', '34', '37', '39'],
          diagnosis: ['unexplained infertility', 'ovulatory dysfunction', 'tubal factor', 'male factor'],
          previousTreatments: ['none', 'ovulation induction', 'IUI', 'failed IVF cycle'],
          ovarianReserve: ['normal', 'diminished', 'low'],
          spermCount: ['normal', 'oligospermia', 'severe oligospermia']
        },
        template: 'A {patientAge}-year-old couple with {diagnosis} and {ovarianReserve} ovarian reserve. Previous treatments include {previousTreatments}. Male partner has {spermCount}.',
        correctAnswerLogic: 'if diagnosis === "tubal factor" || previousTreatments === "failed IVF cycle" then "IVF with ICSI"',
        explanationTemplate: 'Given the {diagnosis} and {previousTreatments} history, the most appropriate next step considers success rates and patient factors.',
        hintTemplate: 'Consider the specific infertility factors and appropriate treatment escalation.'
      }
    ];
  }

  private initializeMedicalDatabase(): void {
    this.medicalTerms = {
      hormones: ['FSH', 'LH', 'estradiol', 'progesterone', 'testosterone', 'AMH', 'prolactin'],
      conditions: ['PCOS', 'endometriosis', 'hypothyroidism', 'hyperprolactinemia', 'premature ovarian failure'],
      treatments: ['clomiphene citrate', 'letrozole', 'gonadotropins', 'IUI', 'IVF', 'ICSI'],
      symptoms: ['amenorrhea', 'oligomenorrhea', 'hirsutism', 'galactorrhea', 'hot flashes'],
      tests: ['HSG', 'sonohysterogram', 'laparoscopy', 'semen analysis', 'ovarian reserve testing']
    };

    this.clinicalPatterns = {
      pcos: ['elevated LH', 'normal FSH', 'irregular cycles', 'hirsutism', 'insulin resistance'],
      endometriosis: ['pelvic pain', 'dysmenorrhea', 'dyspareunia', 'infertility', 'chocolate cysts'],
      maleFactorInfertility: ['low sperm count', 'poor motility', 'abnormal morphology', 'azoospermia'],
      ovulationDisorders: ['anovulation', 'irregular cycles', 'luteal phase defect', 'PCOS', 'hypothalamic dysfunction']
    };
  }

  public generateContent(
    userId: string, 
    difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert' = 'intermediate',
    category?: string
  ): GeneratedContent {
    const userProfile = this.learningProfiles.get(userId);
    const adaptedDifficulty = this.adaptDifficultyForUser(userProfile, difficulty);
    
    // Select appropriate template
    const template = this.selectTemplate(adaptedDifficulty, category, userProfile);
    
    // Generate variable values
    const variables = this.generateVariables(template, userProfile);
    
    // Create scenario
    const scenario = this.populateTemplate(template.template, variables);
    
    // Generate question and options
    const { question, options, correctAnswer } = this.generateQuestion(template, variables);
    
    // Create explanation and hint
    const explanation = this.populateTemplate(template.explanationTemplate, variables);
    const hint = this.populateTemplate(template.hintTemplate, variables);
    
    // Calculate difficulty score
    const difficultyScore = this.calculateDifficultyScore(template, variables);
    
    // Generate learning objectives
    const learningObjectives = this.generateLearningObjectives(template, variables);
    
    return {
      scenario,
      question,
      options,
      correctAnswer,
      explanation,
      hint,
      difficulty: difficultyScore,
      tags: [template.category, template.difficulty, template.type],
      learningObjectives
    };
  }

  private selectTemplate(
    difficulty: string, 
    category?: string, 
    userProfile?: LearningProfile
  ): ContentTemplate {
    let candidates = this.templates.filter(t => t.difficulty === difficulty);
    
    if (category) {
      candidates = candidates.filter(t => t.category === category);
    }
    
    if (userProfile) {
      // Avoid topics the user is struggling with unless specifically targeting them
      candidates = candidates.filter(t => {
        if (userProfile.strugglingTopics.includes(t.category)) {
          return Math.random() < 0.3; // 30% chance to include struggling topics
        }
        return true;
      });
    }
    
    return candidates[Math.floor(Math.random() * candidates.length)] || this.templates[0];
  }

  private generateVariables(template: ContentTemplate, userProfile?: LearningProfile): Record<string, string> {
    const variables: Record<string, string> = {};
    
    for (const [key, options] of Object.entries(template.variables)) {
      if (userProfile && this.shouldAdaptVariable(key, userProfile)) {
        variables[key] = this.selectAdaptedVariable(key, options, userProfile);
      } else {
        variables[key] = options[Math.floor(Math.random() * options.length)];
      }
    }
    
    return variables;
  }

  private shouldAdaptVariable(variable: string, userProfile: LearningProfile): boolean {
    // Adapt certain variables based on user performance
    const adaptableVariables = ['patientAge', 'difficulty', 'complexity'];
    return adaptableVariables.includes(variable) && userProfile.performance.averageScore < 0.7;
  }

  private selectAdaptedVariable(variable: string, options: string[], userProfile: LearningProfile): string {
    // Select easier options for struggling users
    if (userProfile.performance.averageScore < 0.5) {
      return options[0]; // First option is typically easier
    } else if (userProfile.performance.averageScore < 0.7) {
      return options[Math.floor(options.length / 2)]; // Middle option
    }
    return options[Math.floor(Math.random() * options.length)];
  }

  private populateTemplate(template: string, variables: Record<string, string>): string {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      result = result.replace(new RegExp(`{${key}}`, 'g'), value);
    }
    return result;
  }

  private generateQuestion(template: ContentTemplate, variables: Record<string, string>): {
    question: string;
    options: string[];
    correctAnswer: string;
  } {
    // Generate context-appropriate question
    const questionTemplates = {
      clinical_case: 'What is the most likely diagnosis?',
      diagnostic_scenario: 'Which diagnostic test would be most appropriate?',
      treatment_protocol: 'What is the recommended next step in management?',
      patient_interaction: 'How should you respond to this patient?'
    };
    
    const question = questionTemplates[template.type] || 'What is the best clinical decision?';
    
    // Generate options based on template logic
    const options = this.generateOptions(template, variables);
    const correctAnswer = this.determineCorrectAnswer(template, variables, options);
    
    return { question, options, correctAnswer };
  }

  private generateOptions(template: ContentTemplate, variables: Record<string, string>): string[] {
    const baseOptions = {
      ovulation_assessment: [
        'Peak fertility window',
        'Pre-ovulatory phase',
        'Post-ovulatory phase',
        'Anovulatory cycle'
      ],
      hormonal_imbalance: [
        'PCOS likely',
        'Hypothalamic dysfunction',
        'Premature ovarian failure',
        'Normal variation'
      ],
      fertility_treatment: [
        'Continue expectant management',
        'Ovulation induction with clomiphene',
        'IUI with ovarian stimulation',
        'IVF with ICSI'
      ]
    };
    
    return baseOptions[template.id] || [
      'Option A - Conservative management',
      'Option B - Medical intervention',
      'Option C - Surgical approach',
      'Option D - Refer to specialist'
    ];
  }

  private determineCorrectAnswer(
    template: ContentTemplate, 
    variables: Record<string, string>, 
    options: string[]
  ): string {
    // Simple logic evaluation - in production, use more sophisticated rule engine
    if (template.id === 'ovulation_assessment') {
      if (variables.lhSurge === 'detected' && variables.cervicalMucus === 'clear and stretchy') {
        return 'Peak fertility window';
      }
    } else if (template.id === 'hormonal_imbalance') {
      const lhLevel = parseFloat(variables.lhLevel);
      const fshLevel = parseFloat(variables.fshLevel);
      if (lhLevel > fshLevel && lhLevel > 10) {
        return 'PCOS likely';
      }
    } else if (template.id === 'fertility_treatment') {
      if (variables.diagnosis === 'tubal factor' || variables.previousTreatments === 'failed IVF cycle') {
        return 'IVF with ICSI';
      }
    }
    
    return options[0]; // Default to first option
  }

  private calculateDifficultyScore(template: ContentTemplate, variables: Record<string, string>): number {
    const baseDifficulty = {
      beginner: 1,
      intermediate: 2,
      advanced: 3,
      expert: 4
    }[template.difficulty];
    
    // Adjust based on variable complexity
    let complexity = 0;
    Object.values(variables).forEach(value => {
      if (value.includes('elevated') || value.includes('severe')) complexity += 0.5;
      if (value.includes('normal') || value.includes('mild')) complexity -= 0.2;
    });
    
    return Math.max(1, Math.min(5, baseDifficulty + complexity));
  }

  private generateLearningObjectives(template: ContentTemplate, variables: Record<string, string>): string[] {
    const objectives = [
      `Understand ${template.category} assessment principles`,
      `Apply clinical reasoning in ${template.type.replace('_', ' ')} scenarios`,
      `Recognize key diagnostic indicators`,
      `Make evidence-based treatment decisions`
    ];
    
    // Add specific objectives based on content
    if (template.category === 'fertility') {
      objectives.push('Evaluate reproductive health parameters');
    }
    if (template.category === 'endocrinology') {
      objectives.push('Interpret hormonal laboratory results');
    }
    
    return objectives;
  }

  private adaptDifficultyForUser(userProfile?: LearningProfile, requestedDifficulty: string = 'intermediate'): string {
    if (!userProfile) return requestedDifficulty;
    
    const avgScore = userProfile.performance.averageScore;
    
    // Adapt difficulty based on performance
    if (avgScore < 0.6 && requestedDifficulty !== 'beginner') {
      return 'beginner';
    } else if (avgScore > 0.8 && requestedDifficulty !== 'expert') {
      const levels = ['beginner', 'intermediate', 'advanced', 'expert'];
      const currentIndex = levels.indexOf(requestedDifficulty);
      return levels[Math.min(currentIndex + 1, levels.length - 1)];
    }
    
    return requestedDifficulty;
  }

  // User profile management
  public updateLearningProfile(userId: string, performance: Partial<LearningProfile['performance']>): void {
    const profile = this.learningProfiles.get(userId) || this.createDefaultProfile(userId);
    
    profile.performance = { ...profile.performance, ...performance };
    
    // Update strengths and weaknesses based on performance
    if (performance.averageScore !== undefined) {
      if (performance.averageScore > 0.8) {
        // Add current topics to strengths
      } else if (performance.averageScore < 0.6) {
        // Add current topics to weaknesses
      }
    }
    
    this.learningProfiles.set(userId, profile);
  }

  private createDefaultProfile(userId: string): LearningProfile {
    return {
      userId,
      strengths: [],
      weaknesses: [],
      preferredDifficulty: 2,
      completedTopics: [],
      strugglingTopics: [],
      learningStyle: 'mixed',
      performance: {
        averageScore: 0.5,
        averageTime: 60,
        hintUsage: 0.3,
        retryRate: 0.2
      }
    };
  }

  // Curriculum generation
  public generatePersonalizedCurriculum(userId: string, targetTopics: string[] = []): GameLevel[] {
    const userProfile = this.learningProfiles.get(userId);
    const curriculum: GameLevel[] = [];
    
    // Start with foundation topics
    const foundationTopics = ['basic_fertility', 'menstrual_cycle', 'ovulation'];
    
    // Add intermediate topics
    const intermediateTopic = ['hormonal_assessment', 'fertility_testing', 'treatment_options'];
    
    // Add advanced topics
    const advancedTopics = ['complex_cases', 'treatment_protocols', 'patient_counseling'];
    
    let currentId = GAME_LEVELS.length + 1;
    
    [...foundationTopics, ...intermediateTopic, ...advancedTopics].forEach((topic, index) => {
      const content = this.generateContent(userId, this.getDifficultyForTopic(topic, userProfile), topic);
      
      const level: GameLevel = {
        id: currentId++,
        title: `${topic.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} Challenge`,
        description: `Master ${topic.replace('_', ' ')} concepts through clinical scenarios`,
        clinicalCase: content.scenario,
        question: content.question,
        options: content.options,
        correctAnswer: content.correctAnswer,
        explanation: content.explanation,
        hint: content.hint,
        infoPanel: `Learning Objectives: ${content.learningObjectives.join(', ')}`,
        unlockCriteria: index === 0 ? 0 : currentId - 2,
        interactions: this.generateInteractions(content),
        difficulty: content.difficulty
      };
      
      curriculum.push(level);
    });
    
    return curriculum;
  }

  private getDifficultyForTopic(topic: string, userProfile?: LearningProfile): 'beginner' | 'intermediate' | 'advanced' | 'expert' {
    if (!userProfile) return 'intermediate';
    
    if (userProfile.completedTopics.includes(topic)) {
      return 'advanced';
    } else if (userProfile.strugglingTopics.includes(topic)) {
      return 'beginner';
    }
    
    return 'intermediate';
  }

  private generateInteractions(content: GeneratedContent): string[] {
    return [
      'Review patient history and symptoms',
      'Analyze laboratory results and imaging',
      'Consider differential diagnoses',
      'Formulate treatment plan',
      'Discuss with patient and obtain consent'
    ];
  }
}

// Singleton instance
export const contentGenerator = new ProceduralContentGenerator();

// React Hook for Procedural Content
export function useProceduralContent() {
  const [generatedLevels, setGeneratedLevels] = React.useState<GameLevel[]>([]);
  const [isGenerating, setIsGenerating] = React.useState(false);

  const generateLevel = React.useCallback((
    userId: string, 
    difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert' = 'intermediate',
    category?: string
  ) => {
    setIsGenerating(true);
    
    try {
      const content = contentGenerator.generateContent(userId, difficulty, category);
      
      const newLevel: GameLevel = {
        id: Date.now(), // Temporary ID
        title: `Generated ${difficulty} Challenge`,
        description: `Procedurally generated ${category || 'clinical'} scenario`,
        clinicalCase: content.scenario,
        question: content.question,
        options: content.options,
        correctAnswer: content.correctAnswer,
        explanation: content.explanation,
        hint: content.hint,
        infoPanel: `Learning Objectives: ${content.learningObjectives.join(', ')}`,
        unlockCriteria: 0,
        interactions: [
          'Analyze clinical presentation',
          'Review diagnostic information',
          'Apply medical knowledge',
          'Make clinical decision'
        ],
        difficulty: content.difficulty
      };
      
      setGeneratedLevels(prev => [...prev, newLevel]);
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const generateCurriculum = React.useCallback((userId: string, targetTopics: string[] = []) => {
    setIsGenerating(true);
    
    try {
      const curriculum = contentGenerator.generatePersonalizedCurriculum(userId, targetTopics);
      setGeneratedLevels(curriculum);
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const updateUserProfile = React.useCallback((userId: string, performance: Partial<LearningProfile['performance']>) => {
    contentGenerator.updateLearningProfile(userId, performance);
  }, []);

  return {
    generatedLevels,
    isGenerating,
    generateLevel,
    generateCurriculum,
    updateUserProfile,
    clearGenerated: () => setGeneratedLevels([])
  };
}
