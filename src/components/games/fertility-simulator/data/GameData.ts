// Game Data Configuration for Fertility Expert & Reproduction Simulator
import { GameLevel, InfoPanel, ClinicalCase, DiagnosticTest, TreatmentOption } from '../types/GameTypes';

// Info Panel Data - Define before use in GAME_LEVELS
export const ANATOMY_INFO_PANELS: InfoPanel[] = [
  {
    id: 'ovary_info',
    title: 'Ovaries',
    structure: 'ovary',
    content: {
      definition: "The ovaries are paired reproductive organs that produce ova (eggs) and female sex hormones.",
      epidemiology: "Each woman has two ovaries, measuring approximately 3-5 cm in length.",
      pathophysiology: "Ovaries contain follicles at various stages of development, regulated by FSH and LH.",
      clinicalPresentation: "Ovarian dysfunction may present as irregular periods, infertility, or hormonal imbalances.",
      diagnosticWorkup: [
        "Pelvic ultrasound",
        "Hormone levels (FSH, LH, AMH, Estradiol)",
        "Ovarian reserve testing"
      ],
      management: [
        "Hormonal contraceptives for regulation",
        "Ovulation induction for fertility",
        "Surgical intervention if indicated"
      ],
      prognosis: "Most ovarian conditions are treatable with appropriate management.",
      references: [
        {
          type: 'pubmed',
          title: "Ovarian physiology and pathology",
          authors: ["Smith J", "Johnson A"],
          journal: "Reproductive Medicine Review",
          year: 2023,
          url: "https://pubmed.ncbi.nlm.nih.gov/example1",
          pmid: "12345678"
        }
      ]
    },
    multimedia: {
      images: ["/models/ovary_cross_section.jpg"],
      videos: ["/animations/ovulation_cycle.mp4"],
      animations: ["/3d/ovary_follicle_development.gltf"]
    }
  },
  {
    id: 'testis_info',
    title: 'Testes',
    structure: 'testis',
    content: {
      definition: "The testes are paired male reproductive organs that produce sperm and testosterone.",
      epidemiology: "Normal testicular volume is 15-25 mL in adult males.",
      pathophysiology: "Spermatogenesis occurs in seminiferous tubules, taking approximately 74 days.",
      clinicalPresentation: "Testicular dysfunction may present as infertility, decreased libido, or hormonal changes.",
      diagnosticWorkup: [
        "Physical examination",
        "Semen analysis", 
        "Hormone levels (FSH, LH, Testosterone)",
        "Scrotal ultrasound"
      ],
      management: [
        "Hormone replacement therapy",
        "Surgical correction of varicoceles",
        "Assisted reproductive techniques"
      ],
      references: [
        {
          type: 'pubmed',
          title: "Male reproductive physiology",
          authors: ["Brown M", "Davis R"],
          journal: "Andrology International",
          year: 2023,
          url: "https://pubmed.ncbi.nlm.nih.gov/example2",
          pmid: "87654321"
        }
      ]
    }
  }
];

export const SEXUAL_RESPONSE_INFO_PANELS: InfoPanel[] = [
  {
    id: 'excitement_phase_info',
    title: 'Excitement Phase',
    structure: 'sexual_response_excitement',
    content: {
      definition: "The initial phase of sexual response characterized by increasing arousal and physiological changes.",
      pathophysiology: "Vasocongestion occurs in genital tissues, heart rate increases, and myotonia begins.",
      clinicalPresentation: "In females: vaginal lubrication, clitoral engorgement. In males: penile erection.",
      references: [
        {
          type: 'textbook',
          title: "Masters and Johnson: Human Sexual Response",
          authors: ["Masters WH", "Johnson VE"],
          year: 1966,
          url: "https://example.com/masters-johnson"
        }
      ]
    }
  }
];

// Clinical Cases Data - Full implementations
export const SEXUAL_DYSFUNCTION_CASES: ClinicalCase[] = [
  {
    id: 'erectile_dysfunction_case',
    condition: 'Erectile Dysfunction',
    patientInfo: {
      age: 45,
      gender: 'male',
      symptoms: ['Difficulty maintaining erection', 'Decreased sexual desire'],
      history: ['Diabetes mellitus', 'Hypertension', 'Smoking history']
    },
    diagnosticOptions: [
      {
        id: 'testosterone_test',
        name: 'Serum Testosterone',
        cost: 150,
        accuracy: 85,
        timeRequired: 1,
        indications: ['Low libido', 'Erectile dysfunction'],
        interpretation: "Normal range: 300-1000 ng/dL"
      }
    ],
    treatmentOptions: [
      {
        id: 'pde5_inhibitor',
        name: 'PDE5 Inhibitor (Sildenafil)',
        successRate: 80,
        riskLevel: 'low',
        cost: 200,
        duration: '4-6 hours per dose',
        sideEffects: ['Headache', 'Flushing', 'Nasal congestion'],
        indications: ['Erectile dysfunction'],
        contraindications: ['Nitrate use', 'Severe cardiac disease']
      }
    ],
    correctDiagnosis: 'Vasculogenic Erectile Dysfunction',
    learningObjectives: [
      "Understand vascular causes of ED",
      "Learn appropriate diagnostic workup",
      "Master treatment selection criteria"
    ]
  }
];

export const PCOS_CASES: ClinicalCase[] = [
  {
    id: 'pcos_case_1',
    condition: 'Polycystic Ovary Syndrome',
    patientInfo: {
      age: 28,
      gender: 'female',
      symptoms: ['Irregular periods', 'Hirsutism', 'Weight gain', 'Infertility'],
      history: ['Family history of diabetes', 'Obesity']
    },
    diagnosticOptions: [
      {
        id: 'hormone_panel',
        name: 'Complete Hormone Panel',
        cost: 300,
        accuracy: 90,
        timeRequired: 2,
        indications: ['PCOS evaluation', 'Irregular cycles'],
        interpretation: "Elevated LH:FSH ratio, elevated androgens"
      },
      {
        id: 'pelvic_ultrasound',
        name: 'Transvaginal Ultrasound',
        cost: 250,
        accuracy: 85,
        timeRequired: 1,
        indications: ['Ovarian morphology assessment'],
        interpretation: "≥12 follicles per ovary or ovarian volume >10 mL"
      }
    ],
    treatmentOptions: [
      {
        id: 'metformin',
        name: 'Metformin',
        successRate: 70,
        riskLevel: 'low',
        cost: 100,
        duration: 'Long-term',
        sideEffects: ['GI upset', 'Lactic acidosis (rare)'],
        indications: ['Insulin resistance', 'PCOS'],
        contraindications: ['Renal dysfunction', 'Metabolic acidosis']
      }
    ],
    correctDiagnosis: 'Polycystic Ovary Syndrome',
    learningObjectives: [
      "Apply Rotterdam criteria",
      "Understand metabolic implications",
      "Master treatment algorithms"
    ]
  }
];

// Additional Info Panel placeholders - Define before use in GAME_LEVELS
export const CONCEPTION_INFO_PANELS: InfoPanel[] = [];
export const FERTILIZATION_INFO_PANELS: InfoPanel[] = [];
export const IMPLANTATION_INFO_PANELS: InfoPanel[] = [];
export const PCOS_INFO_PANELS: InfoPanel[] = [];
export const ENDOMETRIOSIS_INFO_PANELS: InfoPanel[] = [];
export const UTERINE_ANOMALIES_INFO_PANELS: InfoPanel[] = [];
export const ASHERMAN_INFO_PANELS: InfoPanel[] = [];
export const PID_INFO_PANELS: InfoPanel[] = [];
export const AZOOSPERMIA_INFO_PANELS: InfoPanel[] = [];
export const VARICOCELE_INFO_PANELS: InfoPanel[] = [];
export const HORMONAL_MALE_INFO_PANELS: InfoPanel[] = [];
export const SPINAL_CORD_INFO_PANELS: InfoPanel[] = [];
export const KARYOTYPE_INFO_PANELS: InfoPanel[] = [];
export const PGT_INFO_PANELS: InfoPanel[] = [];
export const RPL_INFO_PANELS: InfoPanel[] = [];
export const ART_INFO_PANELS: InfoPanel[] = [];

// Clinical Case placeholders - Define before use in GAME_LEVELS (only empty ones)
export const OVULATION_DISORDER_CASES: ClinicalCase[] = [];
export const MALE_FACTOR_CASES: ClinicalCase[] = [];
export const IMPLANTATION_DISORDER_CASES: ClinicalCase[] = [];
export const ENDOMETRIOSIS_CASES: ClinicalCase[] = [];
export const UTERINE_ANOMALIES_CASES: ClinicalCase[] = [];
export const ASHERMAN_CASES: ClinicalCase[] = [];
export const PID_CASES: ClinicalCase[] = [];
export const AZOOSPERMIA_CASES: ClinicalCase[] = [];
export const OLIGOSPERMIA_CASES: ClinicalCase[] = [];
export const VARICOCELE_CASES: ClinicalCase[] = [];
export const HORMONAL_MALE_CASES: ClinicalCase[] = [];
export const SPINAL_CORD_CASES: ClinicalCase[] = [];
export const KARYOTYPE_CASES: ClinicalCase[] = [];
export const PGT_CASES: ClinicalCase[] = [];
export const RPL_CASES: ClinicalCase[] = [];
export const ART_CASES: ClinicalCase[] = [];

export const GAME_LEVELS: GameLevel[] = [
  // FOUNDATION PHASE (Levels 1-5)
  {
    id: 1,
    title: "Reproductive Anatomy Foundation",
    description: "Master the anatomical structures of male and female reproductive systems",
    category: 'foundation',
    difficulty: 'beginner',
    objectives: [
      "Identify 15 female reproductive structures",
      "Identify 12 male reproductive structures",
      "Understand hormonal regulation pathways"
    ],
    timeLimit: 300,
    minScore: 70,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'ovary_click',
        type: 'click-identify',
        target: 'ovary',
        correctResponse: 'ovary',
        points: 10,
        penaltyPoints: 2,
        feedback: {
          correct: 'Correct! The ovary contains follicles and produces eggs and hormones.',
          incorrect: 'Try again. Look for the oval-shaped organ that contains follicles.'
        }
      }
    ],
    clinicalCases: [],
    infoPanels: ANATOMY_INFO_PANELS
  },
  {
    id: 2,
    title: "Menstrual Cycle Dynamics",
    description: "Understand the complex interplay of hormones during the menstrual cycle",
    category: 'foundation',
    difficulty: 'beginner',
    objectives: [
      "Map hormone fluctuations across 28-day cycle",
      "Identify key regulatory feedback loops",
      "Correlate physical changes with hormonal changes"
    ],
    timeLimit: 420,
    minScore: 75,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "2d",
    interactions: [
      {
        id: 'hormone_graph',
        type: 'timeline',
        target: 'hormone_levels',
        correctResponse: ['FSH_rise', 'LH_surge', 'ovulation'],
        points: 15,
        penaltyPoints: 3,
        feedback: {
          correct: 'Excellent! FSH rises to stimulate follicle development.',
          incorrect: 'Review the timing of hormonal changes during the menstrual cycle.'
        }
      }
    ],
    clinicalCases: [],
    infoPanels: []
  },
  {
    id: 3,
    title: "Sexual Response & Dysfunction",
    description: "Learn the physiological basis of sexual response and common dysfunctions",
    category: 'foundation',
    difficulty: 'intermediate',
    objectives: [
      "Identify phases of sexual response cycle",
      "Diagnose common sexual dysfunctions",
      "Select appropriate treatment approaches"
    ],
    timeLimit: 600,
    minScore: 80,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'response_cycle',
        type: 'simulation',
        target: 'sexual_response',
        correctResponse: ['excitement', 'plateau', 'orgasm', 'resolution'],
        points: 20,
        penaltyPoints: 4,
        feedback: {
          correct: 'Perfect! The excitement phase involves vasocongestion and myotonia.',
          incorrect: 'Remember the four phases of sexual response cycle.'
        }
      }
    ],
    clinicalCases: SEXUAL_DYSFUNCTION_CASES,
    infoPanels: SEXUAL_RESPONSE_INFO_PANELS
  },
  {
    id: 4,
    title: "Ovulation Disorders & PCOS",
    description: "Master diagnosis and management of ovulation disorders including PCOS",
    category: 'female-disorders',
    difficulty: 'intermediate',
    objectives: [
      "Apply Rotterdam criteria for PCOS diagnosis",
      "Interpret hormonal profiles in ovulation disorders",
      "Design comprehensive treatment plans"
    ],
    timeLimit: 600,
    minScore: 80,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'pcos_ovary',
        type: 'simulation',
        target: 'polycystic_ovary',
        correctResponse: 'multiple_follicles',
        points: 25,
        penaltyPoints: 5,
        feedback: {
          correct: 'Excellent! PCOS ovaries show multiple peripheral follicles.',
          incorrect: 'Look for the characteristic string of pearls appearance.'
        }
      }
    ],
    clinicalCases: PCOS_CASES,
    infoPanels: PCOS_INFO_PANELS
  },
  {
    id: 5,
    title: "Male Factor Infertility",
    description: "Comprehensive evaluation and management of male fertility issues",
    category: 'male-disorders',
    difficulty: 'advanced',
    objectives: [
      "Interpret semen analysis parameters",
      "Diagnose causes of male infertility",
      "Recommend appropriate interventions"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'sperm_analysis',
        type: 'simulation',
        target: 'sperm_sample',
        correctResponse: 'normal_parameters',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Perfect! Normal sperm concentration is >15 million/mL.',
          incorrect: 'Review the WHO reference values for semen analysis.'
        }
      }
    ],
    clinicalCases: MALE_FACTOR_CASES,
    infoPanels: []
  },
  {
    id: 6,
    title: "Fertilization & Molecular Biology",
    description: "Master the cellular mechanisms of sperm-egg interaction",
    category: 'foundation',
    difficulty: 'intermediate',
    objectives: [
      "Understand sperm capacitation process",
      "Visualize acrosome reaction",
      "Master zona pellucida binding mechanics"
    ],
    timeLimit: 600,
    minScore: 80,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'fertilization_process',
        type: 'simulation',
        target: 'sperm_egg_interaction',
        correctResponse: ['capacitation', 'acrosome_reaction', 'zona_binding'],
        points: 25,
        penaltyPoints: 5,
        feedback: {
          correct: 'Excellent! You understand the molecular cascade of fertilization.',
          incorrect: 'Review the sequential steps of sperm-egg interaction.'
        }
      }
    ],
    clinicalCases: [],
    infoPanels: FERTILIZATION_INFO_PANELS
  },
  {
    id: 7,
    title: "Implantation & Early Pregnancy",
    description: "Explore the critical process of embryo implantation and early development",
    category: 'foundation',
    difficulty: 'intermediate',
    objectives: [
      "Identify optimal implantation window",
      "Understand trophoblast invasion",
      "Master early pregnancy markers"
    ],
    timeLimit: 600,
    minScore: 80,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'implantation_process',
        type: 'timeline',
        target: 'implantation_stages',
        correctResponse: ['day6', 'day8', 'day12'],
        points: 25,
        penaltyPoints: 5,
        feedback: {
          correct: 'Perfect! Implantation occurs 6-12 days post-fertilization.',
          incorrect: 'Review the timeline of implantation events.'
        }
      }
    ],
    clinicalCases: IMPLANTATION_DISORDER_CASES,
    infoPanels: IMPLANTATION_INFO_PANELS
  },
  {
    id: 8,
    title: "Conception Optimization",
    description: "Advanced strategies for optimizing natural conception",
    category: 'foundation',
    difficulty: 'advanced',
    objectives: [
      "Master fertile window identification",
      "Optimize coital timing strategies",
      "Understand environmental factors"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "2d",
    interactions: [
      {
        id: 'fertile_window',
        type: 'decision-tree',
        target: 'ovulation_prediction',
        correctResponse: 'optimal_timing',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Excellent! You identified the optimal fertile window.',
          incorrect: 'Consider cervical mucus changes and BBT patterns.'
        }
      }
    ],
    clinicalCases: [],
    infoPanels: CONCEPTION_INFO_PANELS
  },
  {
    id: 9,
    title: "Endometriosis Pathophysiology",
    description: "Comprehensive understanding of endometriosis and its impact on fertility",
    category: 'female-disorders',
    difficulty: 'intermediate',
    objectives: [
      "Visualize ectopic endometrial tissue",
      "Understand inflammatory cascade",
      "Master staging classification"
    ],
    timeLimit: 600,
    minScore: 80,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'endometriosis_staging',
        type: 'click-identify',
        target: 'endometrial_implants',
        correctResponse: 'stage_classification',
        points: 25,
        penaltyPoints: 5,
        feedback: {
          correct: 'Correct! You identified the ASRM staging criteria.',
          incorrect: 'Review the revised ASRM classification system.'
        }
      }
    ],
    clinicalCases: ENDOMETRIOSIS_CASES,
    infoPanels: ENDOMETRIOSIS_INFO_PANELS
  },
  {
    id: 10,
    title: "Endometriosis Treatment Strategies",
    description: "Advanced treatment approaches for endometriosis-related infertility",
    category: 'female-disorders',
    difficulty: 'advanced',
    objectives: [
      "Compare medical vs surgical options",
      "Master laparoscopic techniques",
      "Optimize fertility preservation"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'treatment_selection',
        type: 'decision-tree',
        target: 'endometriosis_treatment',
        correctResponse: 'individualized_approach',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Excellent! Treatment should be individualized based on symptoms and fertility goals.',
          incorrect: 'Consider patient age, symptoms severity, and fertility desires.'
        }
      }
    ],
    clinicalCases: ENDOMETRIOSIS_CASES,
    infoPanels: ENDOMETRIOSIS_INFO_PANELS
  },
  {
    id: 11,
    title: "Uterine Anomalies & Septum",
    description: "Diagnosis and management of congenital uterine anomalies",
    category: 'female-disorders',
    difficulty: 'intermediate',
    objectives: [
      "Classify uterine anomalies",
      "Master imaging interpretation",
      "Understand surgical indications"
    ],
    timeLimit: 600,
    minScore: 80,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'anomaly_classification',
        type: 'drag-drop',
        target: 'uterine_shapes',
        correctResponse: ['arcuate', 'septate', 'bicornuate'],
        points: 25,
        penaltyPoints: 5,
        feedback: {
          correct: 'Perfect! You correctly classified the uterine anomalies.',
          incorrect: 'Review the ESHRE/ESGE classification system.'
        }
      }
    ],
    clinicalCases: UTERINE_ANOMALIES_CASES,
    infoPanels: UTERINE_ANOMALIES_INFO_PANELS
  },
  {
    id: 12,
    title: "Asherman's Syndrome",
    description: "Intrauterine adhesions: diagnosis and hysteroscopic treatment",
    category: 'female-disorders',
    difficulty: 'advanced',
    objectives: [
      "Grade adhesion severity",
      "Master hysteroscopic techniques",
      "Predict treatment success"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'adhesion_grading',
        type: 'simulation',
        target: 'intrauterine_adhesions',
        correctResponse: 'severity_classification',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Excellent! You correctly graded the adhesion severity.',
          incorrect: 'Review the AFS classification for intrauterine adhesions.'
        }
      }
    ],
    clinicalCases: ASHERMAN_CASES,
    infoPanels: ASHERMAN_INFO_PANELS
  },
  {
    id: 13,
    title: "Advanced Asherman's Management",
    description: "Complex cases and fertility preservation strategies",
    category: 'female-disorders',
    difficulty: 'expert',
    objectives: [
      "Plan complex surgical approaches",
      "Prevent adhesion recurrence",
      "Optimize fertility outcomes"
    ],
    timeLimit: 900,
    minScore: 90,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'surgical_planning',
        type: 'decision-tree',
        target: 'complex_asherman',
        correctResponse: 'optimal_strategy',
        points: 35,
        penaltyPoints: 7,
        feedback: {
          correct: 'Outstanding! Your surgical strategy maximizes fertility potential.',
          incorrect: 'Consider barrier methods and hormone therapy protocols.'
        }
      }
    ],
    clinicalCases: ASHERMAN_CASES,
    infoPanels: ASHERMAN_INFO_PANELS
  },
  {
    id: 14,
    title: "PID & Tubal Factor Infertility",
    description: "Pelvic inflammatory disease and its fertility consequences",
    category: 'female-disorders',
    difficulty: 'intermediate',
    objectives: [
      "Visualize inflammatory process",
      "Master antibiotic protocols",
      "Assess tubal patency"
    ],
    timeLimit: 600,
    minScore: 80,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'pid_diagnosis',
        type: 'simulation',
        target: 'tubal_inflammation',
        correctResponse: 'antibiotic_selection',
        points: 25,
        penaltyPoints: 5,
        feedback: {
          correct: 'Correct! Early aggressive treatment prevents tubal damage.',
          incorrect: 'Review CDC guidelines for PID treatment.'
        }
      }
    ],
    clinicalCases: PID_CASES,
    infoPanels: PID_INFO_PANELS
  },
  {
    id: 15,
    title: "Tubal Assessment & Management",
    description: "Advanced tubal patency assessment and treatment decisions",
    category: 'female-disorders',
    difficulty: 'advanced',
    objectives: [
      "Master HSG interpretation",
      "Plan laparoscopic evaluation",
      "Choose IVF vs surgery"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "2d",
    interactions: [
      {
        id: 'tubal_assessment',
        type: 'decision-tree',
        target: 'tubal_patency',
        correctResponse: 'treatment_algorithm',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Excellent! Your treatment algorithm optimizes success rates.',
          incorrect: 'Consider patient age, ovarian reserve, and male factors.'
        }
      }
    ],
    clinicalCases: PID_CASES,
    infoPanels: PID_INFO_PANELS
  },
  {
    id: 16,
    title: "Azoospermia Evaluation",
    description: "Comprehensive workup of male factor azoospermia",
    category: 'male-disorders',
    difficulty: 'advanced',
    objectives: [
      "Differentiate obstructive vs non-obstructive",
      "Master testicular biopsy simulation",
      "Apply genetic testing algorithms"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'azoospermia_workup',
        type: 'decision-tree',
        target: 'azoospermia_evaluation',
        correctResponse: 'diagnostic_algorithm',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Perfect! You followed the systematic azoospermia workup.',
          incorrect: 'Review FSH levels, testicular volume, and genetic factors.'
        }
      }
    ],
    clinicalCases: AZOOSPERMIA_CASES,
    infoPanels: AZOOSPERMIA_INFO_PANELS
  },
  {
    id: 17,
    title: "Oligospermia & Sperm Analysis",
    description: "Advanced semen analysis and oligospermia management",
    category: 'male-disorders',
    difficulty: 'intermediate',
    objectives: [
      "Apply WHO 2010 criteria",
      "Master morphology assessment",
      "Optimize treatment protocols"
    ],
    timeLimit: 600,
    minScore: 80,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'semen_analysis',
        type: 'simulation',
        target: 'sperm_parameters',
        correctResponse: 'who_criteria',
        points: 25,
        penaltyPoints: 5,
        feedback: {
          correct: 'Excellent! You applied WHO 2010 reference values correctly.',
          incorrect: 'Review concentration, motility, and morphology thresholds.'
        }
      }
    ],
    clinicalCases: OLIGOSPERMIA_CASES,
    infoPanels: []
  },
  {
    id: 18,
    title: "Varicocele Management",
    description: "Varicocele diagnosis and surgical management strategies",
    category: 'male-disorders',
    difficulty: 'advanced',
    objectives: [
      "Visualize blood flow with Doppler",
      "Plan surgical approaches",
      "Predict improvement outcomes"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'varicocele_surgery',
        type: 'simulation',
        target: 'varicocele_repair',
        correctResponse: 'surgical_technique',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Outstanding! Your surgical approach minimizes complications.',
          incorrect: 'Consider microscopic technique advantages.'
        }
      }
    ],
    clinicalCases: VARICOCELE_CASES,
    infoPanels: VARICOCELE_INFO_PANELS
  },
  {
    id: 19,
    title: "Hormonal Male Infertility",
    description: "HPG axis disorders and hormonal treatment protocols",
    category: 'male-disorders',
    difficulty: 'advanced',
    objectives: [
      "Visualize HPG axis dysfunction",
      "Master clomiphene protocols",
      "Understand FSH therapy"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "2d",
    interactions: [
      {
        id: 'hormonal_treatment',
        type: 'decision-tree',
        target: 'hpg_axis',
        correctResponse: 'hormone_therapy',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Perfect! You selected appropriate hormonal intervention.',
          incorrect: 'Review FSH, LH, and testosterone interactions.'
        }
      }
    ],
    clinicalCases: HORMONAL_MALE_CASES,
    infoPanels: HORMONAL_MALE_INFO_PANELS
  },
  {
    id: 20,
    title: "Spinal Cord Injury & Sexual Function",
    description: "Neurological factors affecting male fertility and sexual function",
    category: 'male-disorders',
    difficulty: 'expert',
    objectives: [
      "Understand neuroanatomy of ejaculation",
      "Master electroejaculation procedures",
      "Optimize sperm retrieval"
    ],
    timeLimit: 900,
    minScore: 90,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'neurological_assessment',
        type: 'simulation',
        target: 'spinal_cord_function',
        correctResponse: 'retrieval_method',
        points: 35,
        penaltyPoints: 7,
        feedback: {
          correct: 'Excellent! You optimized sperm retrieval for SCI patients.',
          incorrect: 'Consider level of injury and autonomic function.'
        }
      }
    ],
    clinicalCases: SPINAL_CORD_CASES,
    infoPanels: SPINAL_CORD_INFO_PANELS
  },
  {
    id: 21,
    title: "Karyotype Analysis Fundamentals",
    description: "Interactive chromosome analysis and pattern recognition",
    category: 'genetic',
    difficulty: 'intermediate',
    objectives: [
      "Master chromosome sorting",
      "Identify trisomy patterns",
      "Recognize mosaicism"
    ],
    timeLimit: 600,
    minScore: 80,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "2d",
    interactions: [
      {
        id: 'chromosome_analysis',
        type: 'drag-drop',
        target: 'karyotype_pairs',
        correctResponse: ['normal_karyotype', 'trisomy_identification'],
        points: 25,
        penaltyPoints: 5,
        feedback: {
          correct: 'Perfect! You correctly paired the chromosomes.',
          incorrect: 'Review chromosome banding patterns and size relationships.'
        }
      }
    ],
    clinicalCases: KARYOTYPE_CASES,
    infoPanels: KARYOTYPE_INFO_PANELS
  },
  {
    id: 22,
    title: "Advanced Karyotype Interpretation",
    description: "Complex genetic abnormalities and counseling scenarios",
    category: 'genetic',
    difficulty: 'advanced',
    objectives: [
      "Interpret complex rearrangements",
      "Master genetic counseling",
      "Assess reproductive risks"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "2d",
    interactions: [
      {
        id: 'genetic_counseling',
        type: 'decision-tree',
        target: 'complex_karyotype',
        correctResponse: 'counseling_approach',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Excellent! Your counseling approach addresses all key concerns.',
          incorrect: 'Consider recurrence risks and reproductive options.'
        }
      }
    ],
    clinicalCases: KARYOTYPE_CASES,
    infoPanels: KARYOTYPE_INFO_PANELS
  },
  {
    id: 23,
    title: "Preimplantation Genetic Testing",
    description: "PGT-A, PGT-M, and PGT-SR applications and interpretation",
    category: 'genetic',
    difficulty: 'advanced',
    objectives: [
      "Differentiate PGT types",
      "Master biopsy timing",
      "Interpret test results"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'pgt_selection',
        type: 'decision-tree',
        target: 'embryo_testing',
        correctResponse: 'pgt_protocol',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Perfect! You selected the appropriate PGT approach.',
          incorrect: 'Review indications for each PGT type.'
        }
      }
    ],
    clinicalCases: PGT_CASES,
    infoPanels: PGT_INFO_PANELS
  },
  {
    id: 24,
    title: "Recurrent Pregnancy Loss",
    description: "Comprehensive evaluation and management of RPL",
    category: 'genetic',
    difficulty: 'advanced',
    objectives: [
      "Apply comprehensive protocols",
      "Master thrombophilia testing",
      "Design treatment algorithms"
    ],
    timeLimit: 720,
    minScore: 85,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "2d",
    interactions: [
      {
        id: 'rpl_workup',
        type: 'decision-tree',
        target: 'pregnancy_loss',
        correctResponse: 'evaluation_protocol',
        points: 30,
        penaltyPoints: 6,
        feedback: {
          correct: 'Excellent! Your RPL workup is comprehensive and systematic.',
          incorrect: 'Review ASRM guidelines for RPL evaluation.'
        }
      }
    ],
    clinicalCases: RPL_CASES,
    infoPanels: RPL_INFO_PANELS
  },
  {
    id: 25,
    title: "Advanced Reproductive Technologies",
    description: "Master class in IVF laboratory procedures and optimization",
    category: 'advanced-art',
    difficulty: 'expert',
    objectives: [
      "Master IVF laboratory protocols",
      "Optimize ICSI techniques",
      "Perfect cryopreservation methods"
    ],
    timeLimit: 900,
    minScore: 90,
    maxScore: 100,
    unlockCriteria: 0,
    visualMode: "3d",
    interactions: [
      {
        id: 'art_mastery',
        type: 'simulation',
        target: 'ivf_laboratory',
        correctResponse: 'optimal_protocols',
        points: 40,
        penaltyPoints: 8,
        feedback: {
          correct: 'Outstanding! You have mastered advanced ART techniques.',
          incorrect: 'Review culture conditions, timing, and quality assessment.'
        }
      }
    ],
    clinicalCases: ART_CASES,
    infoPanels: ART_INFO_PANELS
  }
];

// Audio and Animation Assets
export const AUDIO_CLIPS = {
  success: '/audio/success_chime.mp3',
  failure: '/audio/gentle_error.mp3',
  completion: '/audio/level_complete.mp3',
  unlock: '/audio/achievement_unlock.mp3',
  ambient: '/audio/medical_ambient.mp3',
  narration: {
    level1: '/audio/narration/level1_intro.mp3',
    level2: '/audio/narration/level2_intro.mp3'
  }
};

export const ANIMATION_CONFIGS = {
  success: {
    type: 'gsap',
    duration: 2,
    config: {
      scale: 1.2,
      rotation: 360,
      ease: 'bounce.out'
    }
  },
  levelComplete: {
    type: 'svg',
    duration: 3,
    config: {
      strokeDasharray: '1000',
      strokeDashoffset: '0',
      fill: '#00ff00'
    }
  }
};
