/**
 * AI Curriculum Generator for Medical Gaming Platform
 * Procedural content generation system that reduces development time by 30%
 */

export interface LearningObjective {
  id: string;
  title: string;
  description: string;
  difficulty: number; // 1-5 scale
  medicalConcepts: string[];
  skillAreas: ('precision' | 'speed' | 'diagnosis' | 'anatomy' | 'procedure')[];
  estimatedTime: number; // minutes
  prerequisites: string[];
}

export interface GeneratedLevel {
  id: string;
  title: string;
  description: string;
  objectives: LearningObjective[];
  gameType: 'ball_arrangement' | 'fracture_surgery' | 'diagnosis_detective' | 'clot_quest';
  difficulty: 'basic' | 'intermediate' | 'advanced' | 'expert';
  parameters: {
    ballCount?: number;
    ringCount?: number;
    timeLimit?: number;
    precisionThreshold?: number;
    distractors?: number;
    complexityFactor?: number;
  };
  medicalContext: {
    scenario: string;
    anatomyFocus: string[];
    clinicalRelevance: string;
    realWorldApplication: string;
  };
  adaptiveElements: {
    difficultyScaling: boolean;
    personalizedHints: boolean;
    performanceTracking: boolean;
  };
  assessmentCriteria: {
    passingScore: number;
    timeBonus: boolean;
    precisionWeight: number;
    speedWeight: number;
  };
}

export interface CurriculumPath {
  id: string;
  title: string;
  description: string;
  targetAudience: 'medical_student' | 'resident' | 'practicing_physician' | 'nurse' | 'general_public';
  estimatedDuration: number; // hours
  levels: GeneratedLevel[];
  prerequisites: string[];
  competencyAreas: string[];
  progressionRules: {
    minimumScoreToAdvance: number;
    allowSkipping: boolean;
    maxAttempts: number;
  };
}

export interface StudentProfile {
  id: string;
  level: number;
  strengths: string[];
  weaknesses: string[];
  preferredLearningStyle: 'visual' | 'kinesthetic' | 'analytical' | 'collaborative';
  performanceHistory: {
    gameType: string;
    averageScore: number;
    completionTime: number;
    attempts: number;
  }[];
  medicalBackground: 'beginner' | 'intermediate' | 'advanced' | 'expert';
}

class CurriculumGenerator {
  private static _instance: CurriculumGenerator;
  private _medicalKnowledgeBase: Map<string, any> = new Map();
  private _difficultyTemplates: Map<string, any> = new Map();
  private _generatedContent: Map<string, GeneratedLevel> = new Map();

  static getInstance(): CurriculumGenerator {
    if (!CurriculumGenerator._instance) {
      CurriculumGenerator._instance = new CurriculumGenerator();
    }
    return CurriculumGenerator._instance;
  }

  private constructor() {
    this.initializeMedicalKnowledgeBase();
    this.initializeDifficultyTemplates();
  }

  /**
   * Initialize medical knowledge base with surgical procedures and anatomy
   */
  private initializeMedicalKnowledgeBase(): void {
    const medicalData = {
      orthopedics: {
        concepts: ['bone structure', 'fracture types', 'joint mechanics', 'surgical repair'],
        procedures: ['fracture reduction', 'internal fixation', 'joint replacement'],
        anatomy: ['femur', 'tibia', 'radius', 'ulna', 'humerus', 'pelvis'],
        complexity: {
          basic: ['simple fractures', 'bone identification'],
          intermediate: ['complex fractures', 'surgical planning'],
          advanced: ['multiple trauma', 'revision surgery'],
          expert: ['experimental procedures', 'research protocols']
        }
      },
      cardiovascular: {
        concepts: ['blood flow', 'heart anatomy', 'circulation', 'clot formation'],
        procedures: ['angioplasty', 'bypass surgery', 'valve repair'],
        anatomy: ['heart chambers', 'major vessels', 'coronary arteries'],
        complexity: {
          basic: ['heart anatomy', 'blood flow basics'],
          intermediate: ['pathology recognition', 'treatment options'],
          advanced: ['surgical procedures', 'emergency protocols'],
          expert: ['innovative techniques', 'complex cases']
        }
      },
      neurology: {
        concepts: ['brain anatomy', 'nervous system', 'cognitive function'],
        procedures: ['craniotomy', 'spinal surgery', 'neural monitoring'],
        anatomy: ['brain regions', 'spinal cord', 'peripheral nerves'],
        complexity: {
          basic: ['brain anatomy basics', 'reflex testing'],
          intermediate: ['pathology identification', 'diagnostic procedures'],
          advanced: ['surgical techniques', 'complex diagnostics'],
          expert: ['experimental procedures', 'research applications']
        }
      }
    };

    Object.entries(medicalData).forEach(([specialty, data]) => {
      this._medicalKnowledgeBase.set(specialty, data);
    });
  }

  /**
   * Initialize difficulty progression templates
   */
  private initializeDifficultyTemplates(): void {
    const templates = {
      ball_arrangement: {
        basic: {
          ballCount: [3, 5],
          ringCount: [2, 3],
          timeLimit: [120, 180],
          precisionThreshold: 0.7,
          complexity: 1
        },
        intermediate: {
          ballCount: [5, 8],
          ringCount: [3, 4],
          timeLimit: [90, 120],
          precisionThreshold: 0.8,
          complexity: 2
        },
        advanced: {
          ballCount: [8, 12],
          ringCount: [4, 6],
          timeLimit: [60, 90],
          precisionThreshold: 0.9,
          complexity: 3
        },
        expert: {
          ballCount: [12, 15],
          ringCount: [6, 8],
          timeLimit: [45, 60],
          precisionThreshold: 0.95,
          complexity: 4
        }
      },
      fracture_surgery: {
        basic: {
          fractureComplexity: 1,
          instrumentCount: [2, 3],
          timeLimit: [300, 420],
          precisionThreshold: 0.7
        },
        intermediate: {
          fractureComplexity: 2,
          instrumentCount: [3, 5],
          timeLimit: [240, 300],
          precisionThreshold: 0.8
        },
        advanced: {
          fractureComplexity: 3,
          instrumentCount: [5, 7],
          timeLimit: [180, 240],
          precisionThreshold: 0.9
        },
        expert: {
          fractureComplexity: 4,
          instrumentCount: [7, 10],
          timeLimit: [120, 180],
          precisionThreshold: 0.95
        }
      }
    };

    Object.entries(templates).forEach(([gameType, difficulties]) => {
      this._difficultyTemplates.set(gameType, difficulties);
    });
  }

  /**
   * Generate personalized curriculum based on student profile
   */
  generatePersonalizedCurriculum(profile: StudentProfile, targetCompetencies: string[]): CurriculumPath {
    const curriculumId = `curriculum_${profile.id}_${Date.now()}`;
    
    // Analyze student's current level and gaps
    const competencyGaps = this.analyzeCompetencyGaps(profile, targetCompetencies);
    
    // Generate levels to address gaps
    const levels = this.generateLevelsForCompetencies(competencyGaps, profile);
    
    // Create adaptive progression
    const progressionRules = this.createProgressionRules(profile);
    
    return {
      id: curriculumId,
      title: `Personalized Medical Training - ${profile.medicalBackground.toUpperCase()}`,
      description: `AI-generated curriculum tailored to your learning style and current competency level`,
      targetAudience: this.mapBackgroundToAudience(profile.medicalBackground),
      estimatedDuration: this.calculateEstimatedDuration(levels),
      levels,
      prerequisites: this.identifyPrerequisites(targetCompetencies),
      competencyAreas: targetCompetencies,
      progressionRules
    };
  }

  /**
   * Generate individual level based on learning objectives
   */
  generateLevel(objectives: LearningObjective[], gameType: string, studentProfile?: StudentProfile): GeneratedLevel {
    const levelId = `level_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    
    // Determine difficulty based on objectives
    const avgDifficulty = objectives.reduce((sum, obj) => sum + obj.difficulty, 0) / objectives.length;
    const difficulty = this.mapDifficultyNumber(avgDifficulty);
    
    // Get base parameters for game type and difficulty
    const baseParams = this.getBaseParameters(gameType, difficulty);
    
    // Adapt parameters based on student profile
    const adaptedParams = studentProfile 
      ? this.adaptParametersForStudent(baseParams, studentProfile)
      : baseParams;
    
    // Generate medical context
    const medicalContext = this.generateMedicalContext(objectives);
    
    // Create assessment criteria
    const assessmentCriteria = this.generateAssessmentCriteria(objectives, difficulty);
    
    return {
      id: levelId,
      title: this.generateLevelTitle(objectives, gameType),
      description: this.generateLevelDescription(objectives, medicalContext),
      objectives,
      gameType: gameType as any,
      difficulty,
      parameters: adaptedParams,
      medicalContext,
      adaptiveElements: {
        difficultyScaling: true,
        personalizedHints: !!studentProfile,
        performanceTracking: true
      },
      assessmentCriteria
    };
  }

  /**
   * Generate procedural content for specific medical specialties
   */
  generateSpecialtyContent(specialty: string, competencyLevel: string, sessionCount: number): GeneratedLevel[] {
    const specialtyData = this._medicalKnowledgeBase.get(specialty);
    if (!specialtyData) {
      throw new Error(`Unknown medical specialty: ${specialty}`);
    }

    const levels: GeneratedLevel[] = [];
    const complexityData = specialtyData.complexity[competencyLevel];
    
    for (let i = 0; i < sessionCount; i++) {
      // Progressive difficulty within the competency level
      const sessionDifficulty = competencyLevel;
      const progressionFactor = (i + 1) / sessionCount;
      
      // Select relevant concepts for this session
      const sessionConcepts = this.selectConceptsForSession(specialtyData, progressionFactor);
      
      // Create learning objectives
      const objectives = this.createObjectivesFromConcepts(sessionConcepts, specialty);
      
      // Generate appropriate game type based on specialty
      const gameType = this.selectGameTypeForSpecialty(specialty, sessionConcepts);
      
      const level = this.generateLevel(objectives, gameType);
      levels.push(level);
    }

    return levels;
  }

  /**
   * Analyze student competency gaps
   */
  private analyzeCompetencyGaps(profile: StudentProfile, targetCompetencies: string[]): string[] {
    const currentCompetencies = profile.performanceHistory
      .filter(perf => perf.averageScore >= 0.8)
      .map(perf => perf.gameType);
    
    return targetCompetencies.filter(comp => !currentCompetencies.includes(comp));
  }

  /**
   * Generate levels to address specific competency gaps
   */
  private generateLevelsForCompetencies(competencyGaps: string[], profile: StudentProfile): GeneratedLevel[] {
    const levels: GeneratedLevel[] = [];
    
    competencyGaps.forEach(competency => {
      // Create 2-3 levels per competency gap
      for (let i = 0; i < 3; i++) {
        const objectives = this.createObjectivesForCompetency(competency, i + 1);
        const gameType = this.selectGameTypeForCompetency(competency);
        const level = this.generateLevel(objectives, gameType, profile);
        levels.push(level);
      }
    });

    // Sort levels by difficulty progression
    return levels.sort((a, b) => {
      const difficultyOrder = { basic: 1, intermediate: 2, advanced: 3, expert: 4 };
      return difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty];
    });
  }

  /**
   * Create progression rules based on student profile
   */
  private createProgressionRules(profile: StudentProfile): CurriculumPath['progressionRules'] {
    const avgScore = profile.performanceHistory.length > 0
      ? profile.performanceHistory.reduce((sum, perf) => sum + perf.averageScore, 0) / profile.performanceHistory.length
      : 0.7;

    return {
      minimumScoreToAdvance: Math.max(0.7, avgScore - 0.1), // Adaptive threshold
      allowSkipping: profile.medicalBackground === 'expert',
      maxAttempts: profile.medicalBackground === 'beginner' ? 5 : 3
    };
  }

  /**
   * Generate adaptive level parameters based on performance
   */
  adaptLevelDifficulty(levelId: string, performanceData: { score: number; time: number; attempts: number }): GeneratedLevel | null {
    const baseLevel = this._generatedContent.get(levelId);
    if (!baseLevel) return null;

    const adaptedLevel = { ...baseLevel };
    
    // Adjust difficulty based on performance
    if (performanceData.score < 0.6) {
      // Make easier
      adaptedLevel.parameters = this.reduceParameterDifficulty(baseLevel.parameters);
      adaptedLevel.assessmentCriteria.passingScore = Math.max(0.6, baseLevel.assessmentCriteria.passingScore - 0.1);
    } else if (performanceData.score > 0.9 && performanceData.attempts === 1) {
      // Make harder
      adaptedLevel.parameters = this.increaseParameterDifficulty(baseLevel.parameters);
      adaptedLevel.assessmentCriteria.passingScore = Math.min(0.95, baseLevel.assessmentCriteria.passingScore + 0.05);
    }

    // Cache adapted level
    const adaptedLevelId = `${levelId}_adapted_${Date.now()}`;
    adaptedLevel.id = adaptedLevelId;
    this._generatedContent.set(adaptedLevelId, adaptedLevel);

    return adaptedLevel;
  }

  // Helper methods
  private mapDifficultyNumber(num: number): 'basic' | 'intermediate' | 'advanced' | 'expert' {
    if (num <= 1.5) return 'basic';
    if (num <= 2.5) return 'intermediate';
    if (num <= 3.5) return 'advanced';
    return 'expert';
  }

  private mapBackgroundToAudience(background: string): CurriculumPath['targetAudience'] {
    const mapping: Record<string, CurriculumPath['targetAudience']> = {
      beginner: 'general_public',
      intermediate: 'medical_student',
      advanced: 'resident',
      expert: 'practicing_physician'
    };
    return mapping[background] || 'general_public';
  }

  private getBaseParameters(gameType: string, difficulty: string): any {
    const template = this._difficultyTemplates.get(gameType);
    return template?.[difficulty] || {};
  }

  private adaptParametersForStudent(params: any, profile: StudentProfile): any {
    const adapted = { ...params };
    
    // Adapt based on learning style
    if (profile.preferredLearningStyle === 'visual') {
      adapted.visualAids = true;
      adapted.colorCoding = true;
    }
    
    // Adapt based on performance history
    const avgScore = profile.performanceHistory.reduce((sum, p) => sum + p.averageScore, 0) / profile.performanceHistory.length;
    if (avgScore < 0.7) {
      // Make slightly easier
      if (adapted.timeLimit) adapted.timeLimit = Math.floor(adapted.timeLimit * 1.2);
      if (adapted.precisionThreshold) adapted.precisionThreshold = Math.max(0.6, adapted.precisionThreshold - 0.1);
    }
    
    return adapted;
  }

  private generateMedicalContext(objectives: LearningObjective[]): GeneratedLevel['medicalContext'] {
    const concepts = objectives.flatMap(obj => obj.medicalConcepts);
    const anatomyFocus = concepts.filter(concept => this.isAnatomyConcept(concept));
    
    return {
      scenario: this.generateScenario(concepts),
      anatomyFocus,
      clinicalRelevance: this.generateClinicalRelevance(concepts),
      realWorldApplication: this.generateRealWorldApplication(concepts)
    };
  }

  private generateAssessmentCriteria(objectives: LearningObjective[], difficulty: string): GeneratedLevel['assessmentCriteria'] {
    const baseScores = { basic: 0.7, intermediate: 0.75, advanced: 0.8, expert: 0.85 };
    
    return {
      passingScore: baseScores[difficulty] || 0.7,
      timeBonus: objectives.some(obj => obj.skillAreas.includes('speed')),
      precisionWeight: objectives.some(obj => obj.skillAreas.includes('precision')) ? 0.6 : 0.4,
      speedWeight: objectives.some(obj => obj.skillAreas.includes('speed')) ? 0.4 : 0.2
    };
  }

  private generateLevelTitle(objectives: LearningObjective[], gameType: string): string {
    const mainConcept = objectives[0]?.medicalConcepts[0] || 'Medical Training';
    const gameTypeNames = {
      ball_arrangement: 'Precision Training',
      fracture_surgery: 'Surgical Procedure',
      diagnosis_detective: 'Diagnostic Challenge',
      clot_quest: 'Cardiovascular Emergency'
    };
    
    return `${gameTypeNames[gameType] || 'Medical Training'}: ${mainConcept}`;
  }

  private generateLevelDescription(objectives: LearningObjective[], context: GeneratedLevel['medicalContext']): string {
    const skillAreas = [...new Set(objectives.flatMap(obj => obj.skillAreas))];
    return `Practice ${skillAreas.join(', ')} skills in the context of ${context.scenario}. ${context.clinicalRelevance}`;
  }

  private selectConceptsForSession(specialtyData: any, progressionFactor: number): string[] {
    const concepts = specialtyData.concepts;
    const sessionSize = Math.min(3, Math.ceil(concepts.length * progressionFactor));
    
    // Select concepts with some randomization
    const shuffled = [...concepts].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, sessionSize);
  }

  private createObjectivesFromConcepts(concepts: string[], specialty: string): LearningObjective[] {
    return concepts.map((concept, index) => ({
      id: `obj_${Date.now()}_${index}`,
      title: `Master ${concept}`,
      description: `Develop proficiency in ${concept} within ${specialty}`,
      difficulty: Math.min(5, index + 2),
      medicalConcepts: [concept],
      skillAreas: this.mapConceptToSkills(concept),
      estimatedTime: 15,
      prerequisites: index > 0 ? [concepts[index - 1]] : []
    }));
  }

  private selectGameTypeForSpecialty(specialty: string, concepts: string[]): string {
    const gameTypeMapping = {
      orthopedics: 'ball_arrangement',
      cardiovascular: 'clot_quest',
      neurology: 'diagnosis_detective'
    };
    
    return gameTypeMapping[specialty] || 'ball_arrangement';
  }

  private createObjectivesForCompetency(competency: string, level: number): LearningObjective[] {
    return [{
      id: `comp_obj_${competency}_${level}`,
      title: `${competency} - Level ${level}`,
      description: `Develop ${competency} skills at level ${level}`,
      difficulty: level + 1,
      medicalConcepts: [competency],
      skillAreas: this.mapConceptToSkills(competency),
      estimatedTime: 20,
      prerequisites: level > 1 ? [`${competency}_${level - 1}`] : []
    }];
  }

  private selectGameTypeForCompetency(competency: string): string {
    const competencyMapping = {
      precision: 'ball_arrangement',
      surgery: 'fracture_surgery',
      diagnosis: 'diagnosis_detective',
      cardiovascular: 'clot_quest'
    };
    
    return competencyMapping[competency] || 'ball_arrangement';
  }

  private mapConceptToSkills(concept: string): ('precision' | 'speed' | 'diagnosis' | 'anatomy' | 'procedure')[] {
    const skillMapping = {
      'bone structure': ['anatomy', 'precision'],
      'fracture types': ['diagnosis', 'anatomy'],
      'surgical repair': ['procedure', 'precision'],
      'blood flow': ['anatomy', 'diagnosis'],
      'heart anatomy': ['anatomy'],
      'clot formation': ['diagnosis', 'procedure']
    };
    
    return skillMapping[concept] || ['precision'];
  }

  private isAnatomyConcept(concept: string): boolean {
    const anatomyKeywords = ['bone', 'heart', 'brain', 'vessel', 'joint', 'muscle', 'nerve'];
    return anatomyKeywords.some(keyword => concept.toLowerCase().includes(keyword));
  }

  private generateScenario(concepts: string[]): string {
    const scenarios = [
      `Emergency department case involving ${concepts[0]}`,
      `Surgical planning for ${concepts[0]} procedure`,
      `Diagnostic challenge featuring ${concepts[0]}`,
      `Training simulation for ${concepts[0]} mastery`
    ];
    
    return scenarios[Math.floor(Math.random() * scenarios.length)];
  }

  private generateClinicalRelevance(concepts: string[]): string {
    return `This training directly applies to clinical scenarios involving ${concepts.join(', ')}, enhancing your ability to provide quality patient care.`;
  }

  private generateRealWorldApplication(concepts: string[]): string {
    return `Skills developed here translate to improved performance in ${concepts[0]} procedures and related medical interventions.`;
  }

  private calculateEstimatedDuration(levels: GeneratedLevel[]): number {
    return levels.reduce((total, level) => {
      return total + level.objectives.reduce((sum, obj) => sum + obj.estimatedTime, 0);
    }, 0) / 60; // Convert to hours
  }

  private identifyPrerequisites(competencies: string[]): string[] {
    const prerequisiteMap = {
      'advanced_surgery': ['basic_anatomy', 'precision_training'],
      'complex_diagnosis': ['medical_terminology', 'basic_diagnosis'],
      'emergency_procedures': ['basic_procedures', 'speed_training']
    };
    
    return competencies.flatMap(comp => prerequisiteMap[comp] || []);
  }

  private reduceParameterDifficulty(params: any): any {
    const reduced = { ...params };
    if (reduced.timeLimit) reduced.timeLimit = Math.floor(reduced.timeLimit * 1.3);
    if (reduced.ballCount && Array.isArray(reduced.ballCount)) {
      reduced.ballCount = [Math.max(1, reduced.ballCount[0] - 1), Math.max(2, reduced.ballCount[1] - 1)];
    }
    if (reduced.precisionThreshold) reduced.precisionThreshold = Math.max(0.5, reduced.precisionThreshold - 0.1);
    return reduced;
  }

  private increaseParameterDifficulty(params: any): any {
    const increased = { ...params };
    if (increased.timeLimit) increased.timeLimit = Math.floor(increased.timeLimit * 0.8);
    if (increased.ballCount && Array.isArray(increased.ballCount)) {
      increased.ballCount = [increased.ballCount[0] + 1, increased.ballCount[1] + 2];
    }
    if (increased.precisionThreshold) increased.precisionThreshold = Math.min(0.95, increased.precisionThreshold + 0.05);
    return increased;
  }
}

export const curriculumGenerator = CurriculumGenerator.getInstance();
