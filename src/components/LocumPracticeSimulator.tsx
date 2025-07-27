import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls, Html, Stats } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Stethoscope, Microscope, Pill, HeartPulse, Brain, ArrowRight, Lightbulb, BookOpen, CheckCircle, XCircle, History as HistoryIcon, Home, ChevronLeft, HelpCircle, Info, Users, Wifi, WifiOff } from 'lucide-react';
import useSound from 'use-sound';
import UniversalMultiplayerWrapper from './UniversalMultiplayerWrapper';

// Sound assets
const ambientSoundUrl = '/ambient.mp3';
const clickSoundUrl = '/click.mp3';
const whooshSoundUrl = '/whoosh.mp3';
const pageTurnSoundUrl = '/page-turn.mp3';


// --- 3D MODEL ---
const PatientModel = () => {
  // A simple placeholder for the 3D model
  return (
    <mesh>
      <boxGeometry args={[1, 2, 1]} />
      <meshStandardMaterial color="royalblue" />
    </mesh>
  );
};


// --- DATA STRUCTURES & CURRICULUM ---

interface ExaminationStep {
  id: string;
  step: string;
  keyFinding: boolean;
  findings: string;
  points: number;
}

interface ClinicalCase {
  id: string;
  level: number;
  module: string;
  title: string;
  patientProfile: string;
  presentingComplaint: string;
  historyQuestions: { id: string; question: string; keyFinding: boolean; response: string; points: number }[];
  examinationSystems: { [system: string]: ExaminationStep[] };
  investigations: { id: string; test: string; result: string; cost: number; keyTest: boolean; points: number }[];
  correctDiagnosis: string;
  differentials: string[];
  managementPlan: { id:string; step: string; explanation: string; correct: boolean; points: number }[];
  geneticComponent?: { gene: string; mutation: string; consequence: string; minigame: boolean };
  ethicalDilemma?: { question: string; options: { text: string; isCorrect: boolean }[]; explanation: string };
  infoPanel: { title: string; content: string; imageUrl?: string };
  detailedInfo: {
    definition: string;
    epidemiology: string;
    symptoms: string[];
    diagnosis: string[];
    management: string[];
    prognosis: string;
  };
}

const LOCUM_PRACTICE_CURRICULUM: ClinicalCase[] = [
  // Module 1: Foundations
  {
    id: 'level1-communication',
    level: 1,
    module: "The Foundations of a Good Doctor",
    title: 'Building Rapport',
    patientProfile: 'A 45-year-old male architect, anxious and reserved.',
    presentingComplaint: 'General fatigue and lack of motivation for the past month.',
    historyQuestions: [
      { id: 'h1', question: "Can you tell me more about this fatigue?", keyFinding: true, response: "It's a profound lack of energy, doctor. I wake up feeling tired. It's affecting my work.", points: 10 },
      { id: 'h2', question: "Have you been feeling down or lost interest in things you usually enjoy?", keyFinding: true, response: "Yes, my architectural models... they just sit there. Nothing seems enjoyable anymore.", points: 20 },
      { id: 'h3', question: "Any recent stressors or life changes?", keyFinding: true, response: "My firm lost a major contract, and the pressure is immense.", points: 10 },
      { id: 'h4', question: "What is your diet like?", keyFinding: false, response: "It's been okay, I guess. My partner makes sure I eat.", points: 0 },
    ],
    examinationSystems: {
      "General Appearance": [
        { id: 'e1', step: "Assess general appearance and demeanor", keyFinding: true, findings: "Patient appears tired, with slumped shoulders and avoids eye contact. Psychomotor retardation noted.", points: 20 },
      ],
      "Head & Neck": [
        { id: 'e2', step: "Check thyroid gland", keyFinding: false, findings: "No goiter or nodules palpable.", points: 5 },
      ],
      "Cardiovascular System": [
        { id: 'e3', step: "Auscultate heart sounds", keyFinding: false, findings: "S1, S2 normal. No murmurs or added sounds.", points: 0 },
      ],
      "Respiratory System": [
        { id: 'e4', step: "Auscultate lungs", keyFinding: false, findings: "Clear to auscultation bilaterally. No wheezes or crackles.", points: 0 },
      ]
    },
    investigations: [
        { id: 'i1', test: "Full Blood Count", result: "Normal hemoglobin and hematocrit.", cost: 20, keyTest: false, points: 5 },
        { id: 'i2', test: "Thyroid Function Tests (TSH, T4)", result: "Within normal limits.", cost: 50, keyTest: true, points: 10 },
        { id: 'i3', test: "Patient Health Questionnaire (PHQ-9)", result: "Score of 18, indicating moderately severe depression.", cost: 0, keyTest: true, points: 20 },
    ],
    correctDiagnosis: "Major Depressive Disorder",
    differentials: ["Anemia", "Hypothyroidism", "Chronic Fatigue Syndrome"],
    managementPlan: [
        { id: 'm1', step: "Refer for psychotherapy (CBT/Interpersonal Therapy)", explanation: "Therapy is a cornerstone of depression management.", correct: true, points: 20 },
        { id: 'm2', step: "Initiate an SSRI like Sertraline", explanation: "Pharmacotherapy is indicated for moderately severe depression.", correct: true, points: 20 },
        { id: 'm3', step: "Advise to take a long holiday", explanation: "While rest is good, it's not a substitute for clinical treatment.", correct: false, points: -10 },
    ],
    infoPanel: { title: "The Art of Clinical Communication", content: "Effective communication is the cornerstone of clinical practice. Using open-ended questions, showing empathy, and active listening builds trust, allowing patients to share sensitive information crucial for an accurate diagnosis." },
    detailedInfo: {
      definition: "Major Depressive Disorder (MDD) is a common mental health condition characterized by persistent feelings of sadness, hopelessness, and loss of interest in activities, significantly impairing daily functioning.",
      epidemiology: "MDD affects approximately 8.4% of adults annually and 20.6% at some point in their lifetime. It is twice as common in women as in men, with peak onset typically occurring in the 20s and 30s. It is a leading cause of disability worldwide.",
      symptoms: [
        "Persistent depressed mood for most of the day",
        "Loss of interest or pleasure in activities (anhedonia)",
        "Significant weight loss or gain, or changes in appetite",
        "Sleep disturbances (insomnia or hypersomnia)",
        "Psychomotor agitation or retardation",
        "Fatigue or loss of energy",
        "Feelings of worthlessness or excessive guilt",
        "Difficulty concentrating or making decisions",
        "Recurrent thoughts of death or suicidal ideation"
      ],
      diagnosis: [
        "Clinical assessment using DSM-5 criteria (≥5 symptoms for ≥2 weeks)",
        "Patient Health Questionnaire (PHQ-9) - scores ≥10 suggest depression",
        "Rule out medical causes (thyroid dysfunction, anemia, etc.)",
        "Assess for substance use and other psychiatric conditions",
        "Evaluate suicide risk and safety planning"
      ],
      management: [
        "Psychotherapy: Cognitive Behavioral Therapy (CBT), Interpersonal Therapy",
        "Pharmacotherapy: SSRIs (sertraline, fluoxetine), SNRIs (venlafaxine)",
        "Lifestyle interventions: Regular exercise, sleep hygiene, stress management",
        "Severe cases: Consider hospitalization, ECT for treatment-resistant depression",
        "Regular follow-up and monitoring for treatment response and side effects"
      ],
      prognosis: "With appropriate treatment, 70-80% of individuals with MDD show significant improvement. However, MDD is often a recurrent condition, with 50-85% experiencing future episodes. Early intervention and maintenance treatment can significantly improve long-term outcomes."
    }
  },
  {
    id: 'level2-examination',
    level: 2,
    module: "The Foundations of a Good Doctor",
    title: 'Introduction to Physical Examination',
    patientProfile: 'A 68-year-old retired teacher presenting for a routine check-up.',
    presentingComplaint: 'Wants a "full body check-up". Reports feeling "a bit more tired" than usual.',
    historyQuestions: [
      { id: 'h1', question: "Any specific concerns today, apart from tiredness?", keyFinding: false, response: "No, not really. Just the usual aches and pains of getting older.", points: 5 },
      { id: 'h2', question: "Do you have any chest pain, shortness of breath, or palpitations?", keyFinding: true, response: "Now that you mention it, I do get a bit breathless when I walk up the stairs quickly.", points: 10 },
      { id: 'h3', question: "Have you noticed any swelling in your ankles?", keyFinding: true, response: "Yes, my socks feel tight by the end of the day.", points: 10 },
    ],
    examinationSystems: {
      "Vitals": [
        { id: 'e1', step: "Check Blood Pressure", keyFinding: true, findings: "Blood pressure is elevated at 160/95 mmHg.", points: 20 },
      ],
      "Cardiovascular System": [
        { id: 'e2', step: "Auscultate heart sounds", keyFinding: true, findings: "A soft systolic murmur is heard best at the aortic area.", points: 15 },
        { id: 'e3', step: "Check for pedal edema", keyFinding: true, findings: "Bilateral 1+ pitting edema present in both ankles.", points: 15 },
      ],
      "Respiratory System": [
        { id: 'e4', step: "Auscultate lungs", keyFinding: false, findings: "Lungs are clear to auscultation.", points: 5 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Electrocardiogram (ECG)", result: "Shows signs of Left Ventricular Hypertrophy (LVH).", cost: 40, keyTest: true, points: 20 },
      { id: 'i2', test: "Full Blood Count", result: "Within normal limits.", cost: 20, keyTest: false, points: 0 },
    ],
    correctDiagnosis: "Hypertension with signs of early heart failure",
    differentials: ["Aortic Stenosis", "Anemia", "Deconditioning"],
    managementPlan: [
        { id: 'm1', step: "Initiate a low-dose ACE inhibitor (e.g., Ramipril)", explanation: "First-line treatment for hypertension, especially with signs of heart failure.", correct: true, points: 20 },
        { id: 'm2', step: "Advise on lifestyle modifications (low salt diet, exercise)", explanation: "A crucial part of managing hypertension and heart failure.", correct: true, points: 15 },
        { id: 'm3', step: "Refer for an Echocardiogram", explanation: "Essential to assess cardiac structure and function, particularly the LVH and murmur.", correct: true, points: 15 },
        { id: 'm4', step: "Prescribe a high-dose diuretic immediately", explanation: "Too aggressive for mild edema and may cause electrolyte imbalance without proper monitoring.", correct: false, points: -10 },
    ],
    infoPanel: { title: "The Physical Examination", content: "The physical exam is a systematic process of evaluating a patient's body to determine their state of health. Key components include inspection, palpation, percussion, and auscultation. It helps turn a patient's story into objective signs, guiding diagnosis." },
    detailedInfo: {
      definition: "Hypertension is persistently elevated blood pressure (≥140/90 mmHg) that increases the risk of cardiovascular, cerebrovascular, and renal complications. When complicated by heart failure, it indicates target organ damage.",
      epidemiology: "Affects approximately 45% of adults in developed countries. Risk increases with age, affecting >60% of people over 60. Leading risk factor for heart disease, stroke, and kidney disease. Often called the 'silent killer' due to lack of symptoms.",
      symptoms: [
        "Often asymptomatic in early stages",
        "Headaches (particularly morning headaches)",
        "Shortness of breath on exertion",
        "Ankle swelling (when heart failure develops)",
        "Chest pain or palpitations",
        "Dizziness or lightheadedness",
        "Visual changes (in severe cases)",
        "Nosebleeds (rare, in severe hypertension)"
      ],
      diagnosis: [
        "Multiple BP readings >140/90 mmHg on separate occasions",
        "24-hour ambulatory BP monitoring (gold standard)",
        "Home BP monitoring to rule out white coat hypertension",
        "ECG to assess for left ventricular hypertrophy",
        "Echocardiogram to evaluate cardiac structure and function",
        "Laboratory tests: electrolytes, creatinine, urinalysis, lipid profile"
      ],
      management: [
        "Lifestyle modifications: DASH diet, sodium restriction (<2.3g/day), weight loss",
        "Regular aerobic exercise (150 min/week moderate intensity)",
        "First-line medications: ACE inhibitors, ARBs, thiazide diuretics, calcium channel blockers",
        "Combination therapy often needed to achieve target BP <130/80 mmHg",
        "Regular monitoring and medication adjustment",
        "Management of comorbidities (diabetes, hyperlipidemia)"
      ],
      prognosis: "Well-controlled hypertension has excellent prognosis. Uncontrolled hypertension significantly increases risk of myocardial infarction, stroke, heart failure, and kidney disease. Every 10 mmHg reduction in systolic BP reduces cardiovascular risk by 20%."
    }
  },
  {
    id: 'level3-labs',
    level: 3,
    module: "The Foundations of a Good Doctor",
    title: 'Interpreting Basic Lab Results',
    patientProfile: 'A 34-year-old software developer complaining of persistent thirst and frequent urination.',
    presentingComplaint: 'Feeling thirsty all the time, drinking gallons of water, and urinating "every hour". Also reports some unexplained weight loss.',
    historyQuestions: [
      { id: 'h1', question: "How long has this been going on?", keyFinding: true, response: "For about two months now. It's really starting to interfere with my work.", points: 10 },
      { id: 'h2', question: "Any changes in your vision?", keyFinding: true, response: "Things have been a bit blurry lately, I thought I needed new glasses.", points: 15 },
      { id: 'h3', question: "Is there a family history of diabetes?", keyFinding: true, response: "Yes, my father was diagnosed in his 40s.", points: 15 },
    ],
    examinationSystems: {
      "General Appearance": [
        { id: 'e1', step: "Assess patient's general state", keyFinding: false, findings: "Patient appears well but slightly fatigued. BMI is 28.", points: 5 },
      ],
      "Cardiovascular System": [
        { id: 'e2', step: "Check peripheral pulses and sensation in feet", keyFinding: false, findings: "Pulses are good, sensation is intact.", points: 5 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Urinalysis (Dipstick)", result: "Positive for Glucose (+++) and Ketones (+).", cost: 5, keyTest: true, points: 20 },
      { id: 'i2', test: "Random Blood Glucose", result: "Markedly elevated at 18.5 mmol/L (333 mg/dL).", cost: 10, keyTest: true, points: 20 },
      { id: 'i3', test: "HbA1c", result: "Elevated at 9.5%, indicating poor glycemic control over the past 3 months.", cost: 60, keyTest: true, points: 10 },
      { id: 'i4', test: "Liver Function Tests", result: "Within normal limits.", cost: 45, keyTest: false, points: 0 },
    ],
    correctDiagnosis: "New-onset Type 2 Diabetes Mellitus",
    differentials: ["Type 1 Diabetes Mellitus", "Diabetes Insipidus", "Psychogenic Polydipsia"],
    managementPlan: [
        { id: 'm1', step: "Initiate Metformin", explanation: "First-line oral hypoglycemic agent for Type 2 Diabetes.", correct: true, points: 20 },
        { id: 'm2', step: "Provide comprehensive diabetes education (diet, exercise, self-monitoring)", explanation: "Empowering the patient is key to long-term success.", correct: true, points: 20 },
        { id: 'm3', step: "Refer to a dietitian and a diabetes educator", explanation: "A multidisciplinary team approach is best practice.", correct: true, points: 10 },
        { id: 'm4', step: "Immediately start insulin therapy", explanation: "While sometimes necessary, oral agents are the standard first step for most new T2DM patients who are metabolically stable.", correct: false, points: -10 },
    ],
    infoPanel: { title: "Interpreting Lab Results", content: "Lab tests provide objective data to confirm or rule out diagnoses. Understanding reference ranges is key, but interpreting results in the context of the patient's clinical presentation is what leads to an accurate diagnosis. An HbA1c, for example, gives a 3-month average of blood sugar control." },
    detailedInfo: {
      definition: "Type 2 Diabetes Mellitus is a metabolic disorder characterized by insulin resistance and relative insulin deficiency, leading to chronic hyperglycemia and associated complications.",
      epidemiology: "Affects over 400 million people worldwide, with prevalence rapidly increasing. Risk factors include obesity, sedentary lifestyle, family history, and certain ethnicities. Usually develops after age 40, but increasingly seen in younger individuals.",
      symptoms: [
        "Polyuria (excessive urination)",
        "Polydipsia (excessive thirst)",
        "Polyphagia (excessive hunger)",
        "Unexplained weight loss",
        "Fatigue and weakness",
        "Blurred vision",
        "Slow-healing wounds",
        "Frequent infections",
        "Tingling or numbness in hands/feet"
      ],
      diagnosis: [
        "Fasting plasma glucose ≥126 mg/dL (7.0 mmol/L)",
        "Random plasma glucose ≥200 mg/dL (11.1 mmol/L) with symptoms",
        "HbA1c ≥6.5% (48 mmol/mol)",
        "Oral Glucose Tolerance Test: 2-hour glucose ≥200 mg/dL",
        "Urinalysis: glucose and ketones",
        "Screen for complications: lipid profile, kidney function, eye exam"
      ],
      management: [
        "Lifestyle interventions: diet modification, weight loss, regular exercise",
        "Metformin as first-line medication (unless contraindicated)",
        "Additional medications: sulfonylureas, SGLT-2 inhibitors, GLP-1 agonists, insulin",
        "Target HbA1c <7% for most patients, individualized based on comorbidities",
        "Regular monitoring: HbA1c every 3-6 months, annual complications screening",
        "Cardiovascular risk reduction: statins, ACE inhibitors, aspirin therapy"
      ],
      prognosis: "Good glycemic control can prevent or delay complications. However, diabetes is a progressive condition requiring lifelong management. Complications include cardiovascular disease, neuropathy, nephropathy, and retinopathy."
    }
  },
  {
    id: 'level4-genetics',
    level: 4,
    module: "The Foundations of a Good Doctor",
    title: 'Genetic Foundations & Mutations',
    patientProfile: "Parents of a 2-month-old infant, concerned about their child's very light skin, hair, and eye color.",
    presentingComplaint: "The baby's skin is exceptionally pale, and her hair is almost white. She seems to squint a lot in bright light.",
    historyQuestions: [
      { id: 'h1', question: "Is there any family history of albinism or similar conditions?", keyFinding: true, response: "Not that we know of, but we haven't traced our family tree extensively.", points: 10 },
      { id: 'h2', question: "Have you noticed any unusual eye movements?", keyFinding: true, response: "Yes, her eyes seem to move back and forth rapidly sometimes.", points: 15 },
    ],
    examinationSystems: {
      "Skin": [
        { id: 'e1', step: "Inspect skin and hair", keyFinding: true, findings: "Marked hypopigmentation of skin, hair, and eyelashes noted.", points: 20 },
      ],
      "Eyes": [
        { id: 'e2', step: "Ophthalmic Examination", keyFinding: true, findings: "Nystagmus (involuntary eye movements), photophobia, and iris transillumination are present.", points: 20 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Genetic Testing for OCA genes (e.g., TYR)", result: "Positive for a pathogenic mutation in the TYR gene, confirming Oculocutaneous Albinism Type 1.", cost: 200, keyTest: true, points: 20 },
    ],
    correctDiagnosis: "Oculocutaneous Albinism (OCA)",
    differentials: ["Normal skin tone variation", "Vitamin D Deficiency", "Phenylketonuria (PKU)"],
    managementPlan: [
        { id: 'm1', step: "Refer to an ophthalmologist for vision assessment", explanation: "Essential for managing visual impairment associated with albinism.", correct: true, points: 20 },
        { id: 'm2', step: "Counsel parents on rigorous sun protection (clothing, sunscreen)", explanation: "Crucial to prevent skin damage and reduce cancer risk.", correct: true, points: 20 },
        { id: 'm3', step: "Provide genetic counseling", explanation: "Helps parents understand the condition, inheritance patterns, and implications for future pregnancies.", correct: true, points: 10 },
    ],
    infoPanel: { title: "Genetic Foundations: Albinism", content: "Albinism is a group of inherited disorders characterized by little or no production of the pigment melanin. Mutations in genes like TYR (which codes for tyrosinase) disrupt the melanin production pathway. This affects skin, hair, and eye color and is associated with vision problems." },
    detailedInfo: {
      definition: "Oculocutaneous Albinism (OCA) is a group of inherited disorders caused by mutations affecting melanin production, resulting in reduced or absent pigmentation in skin, hair, and eyes.",
      epidemiology: "Affects approximately 1 in 17,000-20,000 people worldwide, with higher prevalence in certain populations (1 in 1,000 in some African regions). OCA1 is the most severe form, caused by TYR gene mutations.",
      symptoms: [
        "Marked hypopigmentation of skin, hair, and eyes",
        "Vision problems: nystagmus, photophobia, reduced visual acuity",
        "Increased sun sensitivity and burning",
        "Strabismus (crossed eyes)",
        "Iris transillumination",
        "Foveal hypoplasia",
        "Increased risk of skin cancer",
        "Potential social and psychological challenges"
      ],
      diagnosis: [
        "Clinical assessment of pigmentation abnormalities",
        "Ophthalmologic examination for vision problems",
        "Genetic testing for OCA-associated genes (TYR, OCA2, TYRP1, SLC45A2)",
        "Family history and pedigree analysis",
        "Differential diagnosis from other hypopigmentation disorders"
      ],
      management: [
        "Sun protection: high SPF sunscreen, protective clothing, hats, sunglasses",
        "Ophthalmologic care: corrective lenses, low vision aids, regular eye exams",
        "Dermatologic surveillance for skin cancer",
        "Genetic counseling for family planning",
        "Psychosocial support and counseling",
        "Educational accommodations for vision impairment"
      ],
      prognosis: "Normal lifespan with appropriate care. Vision impairment is permanent but can be managed. Increased skin cancer risk requires lifelong vigilance. Social support and education are crucial for quality of life."
    }
  },
  // Module 2: Infectious Diseases & Tropical Medicine
  {
    id: 'level5-malaria',
    level: 5,
    module: "Infectious Diseases & Tropical Medicine",
    title: 'The Febrile Traveler',
    patientProfile: 'A 28-year-old female journalist who returned from a trip to Ghana a week ago.',
    presentingComplaint: 'Cyclical high fever, severe chills, and a pounding headache for 3 days.',
    historyQuestions: [
      { id: 'h1', question: "Did you take any anti-malarial prophylaxis during your trip?", keyFinding: true, response: "No, I was in a rush and completely forgot.", points: 20 },
      { id: 'h2', question: "Describe the fever pattern.", keyFinding: true, response: "It's bizarre. I feel fine one day, then terrible the next. The fever spikes every 48 hours.", points: 10 },
      { id: 'h3', question: "Any other symptoms?", keyFinding: true, response: "Yes, muscle aches, and I feel nauseous.", points: 5 },
    ],
    examinationSystems: {
      "Vitals": [
        { id: 'e1', step: "Check temperature", keyFinding: true, findings: "High-grade fever of 39.5°C (103.1°F).", points: 10 },
      ],
      "Abdominal Examination": [
        { id: 'e2', step: "Abdominal Palpation", keyFinding: true, findings: "Spleen is palpable (2cm below costal margin) and tender.", points: 20 },
      ],
      "Neurological Examination": [
        { id: 'e3', step: "Check for neck stiffness", keyFinding: false, findings: "No signs of meningism.", points: 5 },
      ],
      "Skin": [
        { id: 'e4', step: "Inspect for rash", keyFinding: false, findings: "No petechiae or characteristic rash observed.", points: 0 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Rapid Diagnostic Test (RDT) for Malaria", result: "Positive for Plasmodium falciparum antigen.", cost: 10, keyTest: true, points: 20 },
      { id: 'i2', test: "Thick and Thin Blood Films", result: "Confirms P. falciparum rings and gametocytes. Parasitemia is 2%.", cost: 15, keyTest: true, points: 10 },
      { id: 'i3', test: "Full Blood Count", result: "Thrombocytopenia (low platelets) noted.", cost: 20, keyTest: false, points: 5 },
    ],
    correctDiagnosis: "Uncomplicated Malaria (Plasmodium falciparum)",
    differentials: ["Typhoid Fever", "Dengue Fever", "Influenza"],
    managementPlan: [
        { id: 'm1', step: "Prescribe Artemisinin-based Combination Therapy (ACT)", explanation: "ACT is the WHO-recommended first-line treatment for uncomplicated P. falciparum malaria.", correct: true, points: 20 },
        { id: 'm2', step: "Advise paracetamol for fever", explanation: "Symptomatic relief is important.", correct: true, points: 10 },
        { id: 'm3', step: "Prescribe antibiotics", explanation: "Antibiotics are ineffective against parasitic infections like malaria.", correct: false, points: -20 },
    ],
    infoPanel: { title: "Malaria: A Global Menace", content: "A mosquito-borne disease caused by Plasmodium parasites. P. falciparum is the most dangerous. Symptoms include cyclical fever, chills, and flu-like illness. It can rapidly progress to severe malaria (cerebral malaria, severe anemia) if not treated promptly. Diagnosis is via RDTs and microscopy." },
    detailedInfo: {
      definition: "Malaria is a life-threatening mosquito-borne infectious disease caused by Plasmodium parasites transmitted through the bite of infected female Anopheles mosquitoes.",
      epidemiology: "Endemic in 87 countries, primarily in sub-Saharan Africa, Southeast Asia, and South America. Causes ~240 million cases and ~600,000 deaths annually. P. falciparum causes the most severe disease. Children under 5 and pregnant women are highest risk.",
      symptoms: [
        "Cyclical fever and chills (every 48-72 hours depending on species)",
        "Headache and muscle aches",
        "Nausea and vomiting",
        "Fatigue and weakness",
        "Splenomegaly",
        "Anemia",
        "Severe complications: cerebral malaria, severe anemia, respiratory distress, hypoglycemia"
      ],
      diagnosis: [
        "Rapid Diagnostic Tests (RDTs) for malaria antigens",
        "Microscopy: thick and thin blood smears (gold standard)",
        "PCR testing for species identification and drug resistance",
        "Clinical assessment in endemic areas",
        "Rule out other causes of fever in travelers"
      ],
      management: [
        "Artemisinin-based Combination Therapy (ACT) for uncomplicated P. falciparum",
        "Chloroquine for P. vivax/ovale (if chloroquine-sensitive)",
        "Severe malaria: IV artesunate followed by oral ACT",
        "Supportive care: antipyretics, fluid management",
        "Exchange transfusion in severe cases with high parasitemia",
        "Prevention: bed nets, prophylaxis in travelers"
      ],
      prognosis: "Excellent with prompt treatment (mortality <1%). Untreated P. falciparum malaria can be fatal within 24-72 hours. Prompt diagnosis and treatment are crucial. Drug resistance is an emerging concern in some regions."
    }
  },
  {
    id: 'level6-typhoid',
    level: 6,
    module: "Infectious Diseases & Tropical Medicine",
    title: "The Traveler's Complaint",
    patientProfile: 'A 22-year-old student back from a 1-month backpacking trip in South Asia.',
    presentingComplaint: 'A week of fever that keeps climbing, headache, and vague abdominal pain. Now feeling very weak.',
    historyQuestions: [
      { id: 'h1', question: "Can you describe the fever? Is it constant or does it come and go?", keyFinding: true, response: "It's a 'step-ladder' fever, doctor. It gets a little higher each day.", points: 15 },
      { id: 'h2', question: "What about your bowels? Any diarrhea or constipation?", keyFinding: true, response: "I was constipated for the first few days, but now I have pea-soup like diarrhea.", points: 15 },
      { id: 'h3', question: "Were you vaccinated against Typhoid before your trip?", keyFinding: true, response: "No, I didn't get any vaccinations.", points: 10 },
    ],
    examinationSystems: {
      "Vitals": [
        { id: 'e1', step: "Check pulse and temperature", keyFinding: true, findings: "Temperature is 40°C (104°F), but pulse is only 80 bpm (relative bradycardia).", points: 20 },
      ],
      "Abdominal Examination": [
        { id: 'e2', step: "Palpate the abdomen", keyFinding: false, findings: "Diffuse abdominal tenderness, but no specific localization.", points: 5 },
      ],
      "Skin": [
        { id: 'e3', step: "Inspect the trunk", keyFinding: true, findings: "Faint, rose-colored spots are visible on the upper abdomen and chest.", points: 10 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Blood Culture", result: "Positive for Salmonella Typhi.", cost: 80, keyTest: true, points: 20 },
      { id: 'i2', test: "Widal Test", result: "Elevated O and H antigen titers.", cost: 30, keyTest: false, points: 5 },
      { id: 'i3', test: "Full Blood Count", result: "Leukopenia (low white blood cell count) is present.", cost: 20, keyTest: false, points: 5 },
    ],
    correctDiagnosis: "Typhoid Fever (Enteric Fever)",
    differentials: ["Malaria", "Dengue Fever", "Amoebiasis"],
    managementPlan: [
        { id: 'm1', step: "Prescribe appropriate antibiotics (e.g., Ceftriaxone or Azithromycin)", explanation: "Essential for treating the bacterial infection.", correct: true, points: 20 },
        { id: 'm2', step: "Advise strict hydration and monitor fluid balance", explanation: "Crucial to manage dehydration from fever and diarrhea.", correct: true, points: 15 },
        { id: 'm3', step: "Report the case to public health authorities", explanation: "Typhoid is a notifiable disease to prevent further spread.", correct: true, points: 10 },
    ],
    infoPanel: { title: "Typhoid Fever", content: "A systemic infection caused by the bacterium Salmonella Typhi, usually spread through contaminated food and water. It's characterized by a slowly progressive fever, headache, and abdominal symptoms. Blood culture is the gold standard for diagnosis. Prevention includes vaccination and practicing safe food and water precautions." },
    detailedInfo: {
      definition: "Typhoid fever is a systemic bacterial infection caused by Salmonella enterica serovar Typhi, characterized by sustained fever, headache, and gastrointestinal symptoms.",
      epidemiology: "Endemic in many developing countries with poor sanitation. ~11-20 million cases annually worldwide, causing ~128,000-161,000 deaths. Higher incidence in South Asia, sub-Saharan Africa, and Southeast Asia. Peak incidence in children and young adults.",
      symptoms: [
        "Step-ladder fever pattern (gradually increasing temperature)",
        "Relative bradycardia (pulse-temperature dissociation)",
        "Headache and malaise",
        "Abdominal pain and tenderness",
        "Rose spots on trunk (pathognomonic but rare)",
        "Constipation initially, followed by 'pea-soup' diarrhea",
        "Hepatosplenomegaly",
        "Complications: intestinal bleeding, perforation, encephalopathy"
      ],
      diagnosis: [
        "Blood culture (gold standard, especially in first week)",
        "Bone marrow culture (highest sensitivity)",
        "Stool and urine cultures (positive in later stages)",
        "Widal test (serological, less reliable)",
        "Typhidot test (rapid diagnostic test)",
        "Molecular methods: PCR (rapid, specific)"
      ],
      management: [
        "Antibiotics: Ceftriaxone, Azithromycin, or Ciprofloxacin",
        "Choice depends on local resistance patterns",
        "Supportive care: fluid and electrolyte management",
        "Fever management and nutritional support",
        "Monitor for complications",
        "Public health notification and contact tracing"
      ],
      prognosis: "Excellent with appropriate antibiotic treatment (mortality <1%). Untreated typhoid has 10-30% mortality. Drug-resistant strains are emerging concern. Prevention through vaccination and improved sanitation is key."
    }
  },
  {
    id: 'level7-hemorrhagic-fever',
    level: 7,
    module: "Infectious Diseases & Tropical Medicine",
    title: "Viral Hemorrhagic Fever Management",
    patientProfile: 'A 35-year-old aid worker who returned from West Africa 5 days ago.',
    presentingComplaint: 'High fever, severe headache, muscle pain, and noticed some bleeding from gums when brushing teeth this morning.',
    historyQuestions: [
      { id: 'h1', question: "What activities were you involved in during your time in West Africa?", keyFinding: true, response: "I was working in a rural clinic treating patients with various illnesses, including some with fever and bleeding.", points: 20 },
      { id: 'h2', question: "Have you had any contact with sick individuals or animals?", keyFinding: true, response: "Yes, I treated several patients with similar symptoms. We had limited PPE available.", points: 15 },
      { id: 'h3', question: "When did the symptoms start and how have they progressed?", keyFinding: true, response: "Started 3 days ago with fever and headache. Yesterday I noticed muscle pain, and this morning the gum bleeding.", points: 10 },
    ],
    examinationSystems: {
      "Vitals": [
        { id: 'e1', step: "Check temperature and blood pressure", keyFinding: true, findings: "High fever of 39.8°C (103.6°F), hypotension 90/60 mmHg.", points: 15 },
      ],
      "General Appearance": [
        { id: 'e2', step: "Assess overall condition", keyFinding: true, findings: "Patient appears acutely ill, flushed, and diaphoretic.", points: 10 },
      ],
      "Skin and Mucous Membranes": [
        { id: 'e3', step: "Examine for bleeding signs", keyFinding: true, findings: "Petechial rash on trunk, bleeding gums, and conjunctival hemorrhage noted.", points: 20 },
      ],
      "Lymph Nodes": [
        { id: 'e4', step: "Palpate lymph nodes", keyFinding: false, findings: "No significant lymphadenopathy.", points: 5 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Full Blood Count", result: "Severe thrombocytopenia (platelets 15,000), leukopenia.", cost: 20, keyTest: true, points: 15 },
      { id: 'i2', test: "Viral PCR (Ebola, Marburg, Lassa)", result: "Positive for Ebola virus RNA.", cost: 300, keyTest: true, points: 25 },
      { id: 'i3', test: "Liver Function Tests", result: "Elevated ALT and AST indicating hepatic involvement.", cost: 45, keyTest: true, points: 10 },
    ],
    correctDiagnosis: "Ebola Virus Disease (EVD)",
    differentials: ["Lassa Fever", "Marburg Virus Disease", "Severe Malaria", "Typhoid Fever"],
    managementPlan: [
        { id: 'm1', step: "Immediate isolation with strict contact precautions", explanation: "Critical to prevent nosocomial transmission.", correct: true, points: 25 },
        { id: 'm2', step: "Supportive care (IV fluids, electrolyte management)", explanation: "No specific antiviral; supportive care is key.", correct: true, points: 20 },
        { id: 'm3', step: "Contact tracing and notification of public health authorities", explanation: "Essential for outbreak control.", correct: true, points: 15 },
        { id: 'm4', step: "Start broad-spectrum antibiotics immediately", explanation: "Antibiotics are ineffective against viral hemorrhagic fevers.", correct: false, points: -15 },
    ],
    infoPanel: { title: "Viral Hemorrhagic Fevers", content: "A group of illnesses caused by several distinct families of viruses including Ebola, Marburg, and Lassa fever viruses. Characterized by fever, bleeding disorders, and high mortality. Transmission occurs through direct contact with infected blood or body fluids. Strict infection control measures are essential." },
    detailedInfo: {
      definition: "Ebola Virus Disease (EVD) is a severe, often fatal hemorrhagic fever caused by infection with one of the Ebola virus species, characterized by fever, bleeding, and multiple organ failure.",
      epidemiology: "Endemic to Central and West Africa. Major outbreaks in 2014-2016 (West Africa) and 2018-2020 (DRC). Case fatality rate ranges from 25-90% depending on the species and quality of care. Transmission through direct contact with bodily fluids.",
      symptoms: [
        "Sudden onset fever and severe headache",
        "Muscle pain and weakness",
        "Sore throat and vomiting",
        "Diarrhea and abdominal pain",
        "Hemorrhagic manifestations: bleeding gums, petechiae, internal bleeding",
        "Shock and multi-organ failure",
        "Neurological symptoms in late stages"
      ],
      diagnosis: [
        "RT-PCR for Ebola virus RNA (gold standard)",
        "Antigen capture ELISA",
        "IgM/IgG ELISA (for survivors or later stages)",
        "Virus isolation in specialized laboratories",
        "Clinical assessment with epidemiological risk factors",
        "Rule out malaria, typhoid, and other common febrile illnesses"
      ],
      management: [
        "Strict isolation with contact and droplet precautions",
        "Supportive care: IV fluids, electrolyte management, oxygen",
        "Experimental treatments: monoclonal antibodies, antivirals",
        "Management of complications: bleeding, shock, secondary infections",
        "Psychological support for patients and families",
        "Safe burial practices and contact tracing"
      ],
      prognosis: "Variable mortality (25-90%) depending on virus species and care quality. Early supportive care improves outcomes. Survivors may develop post-Ebola syndrome with joint pain, vision problems, and fatigue. Vaccines available for prevention."
    }
  },
  {
    id: 'level8-cholera',
    level: 8,
    module: "Infectious Diseases & Tropical Medicine",
    title: "Cholera Outbreak Management",
    patientProfile: 'A 42-year-old fisherman presenting during a community outbreak.',
    presentingComplaint: 'Profuse, watery diarrhea for 2 days, vomiting, and feeling very weak and dizzy.',
    historyQuestions: [
      { id: 'h1', question: "Can you describe the diarrhea?", keyFinding: true, response: "It's like rice water, doctor. Huge amounts, maybe 15-20 times per day. No blood or mucus.", points: 20 },
      { id: 'h2', question: "Have others in your community been affected?", keyFinding: true, response: "Yes, many people in our fishing village have similar symptoms. We share the same water source.", points: 15 },
      { id: 'h3', question: "Have you been able to keep fluids down?", keyFinding: true, response: "Very little. I keep vomiting everything I try to drink.", points: 10 },
    ],
    examinationSystems: {
      "Vitals": [
        { id: 'e1', step: "Check vital signs", keyFinding: true, findings: "Tachycardia 120 bpm, hypotension 85/50 mmHg, signs of severe dehydration.", points: 20 },
      ],
      "Hydration Assessment": [
        { id: 'e2', step: "Assess skin turgor and mucous membranes", keyFinding: true, findings: "Poor skin turgor, dry mucous membranes, sunken eyes.", points: 20 },
      ],
      "Abdominal Examination": [
        { id: 'e3', step: "Examine abdomen", keyFinding: false, findings: "Mild diffuse tenderness, hyperactive bowel sounds.", points: 5 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Stool Culture and Microscopy", result: "Vibrio cholerae O1 isolated from stool sample.", cost: 40, keyTest: true, points: 20 },
      { id: 'i2', test: "Electrolytes and Renal Function", result: "Hyponatremia, hypokalemia, elevated creatinine indicating dehydration.", cost: 30, keyTest: true, points: 15 },
      { id: 'i3', test: "Rapid Cholera Test", result: "Positive for V. cholerae antigen.", cost: 15, keyTest: true, points: 10 },
    ],
    correctDiagnosis: "Cholera with Severe Dehydration",
    differentials: ["Traveler's Diarrhea", "Rotavirus Gastroenteritis", "Food Poisoning"],
    managementPlan: [
        { id: 'm1', step: "Immediate IV fluid resuscitation with Ringer's Lactate", explanation: "Rapid rehydration is life-saving in severe cholera.", correct: true, points: 25 },
        { id: 'm2', step: "Oral Rehydration Solution (ORS) when tolerated", explanation: "ORS is highly effective for cholera rehydration.", correct: true, points: 20 },
        { id: 'm3', step: "Antibiotic therapy (Doxycycline or Azithromycin)", explanation: "Reduces duration and severity of illness.", correct: true, points: 15 },
        { id: 'm4', step: "Notify public health authorities for outbreak control", explanation: "Essential for community-wide intervention.", correct: true, points: 10 },
        { id: 'm5', step: "Anti-diarrheal medications to stop the diarrhea", explanation: "Contraindicated in cholera as they can worsen the condition.", correct: false, points: -20 },
    ],
    infoPanel: { title: "Cholera Management", content: "Cholera is an acute diarrheal infection caused by Vibrio cholerae. It spreads through contaminated water and food. The hallmark is profuse, watery diarrhea leading to rapid dehydration. Treatment focuses on aggressive rehydration. Case fatality can be <1% with proper treatment but >50% without." },
    detailedInfo: {
      definition: "Cholera is an acute diarrheal disease caused by infection with the bacterium Vibrio cholerae, characterized by profuse watery diarrhea that can lead to severe dehydration and death if untreated.",
      epidemiology: "Endemic in many countries with poor water and sanitation infrastructure. ~1.3-4 million cases annually with 21,000-143,000 deaths. Outbreaks common during humanitarian crises. Higher risk in crowded, unsanitary conditions.",
      symptoms: [
        "Profuse, painless, watery diarrhea ('rice-water' stools)",
        "Vomiting (especially early in illness)",
        "Rapid onset of dehydration",
        "Muscle cramps",
        "Weakness and fatigue",
        "Signs of severe dehydration: sunken eyes, poor skin turgor, hypotension",
        "Shock and renal failure in severe cases"
      ],
      diagnosis: [
        "Clinical presentation during outbreak or endemic area",
        "Stool culture on TCBS agar (gold standard)",
        "Rapid diagnostic tests for V. cholerae antigen",
        "Microscopy: comma-shaped bacteria in fresh stool",
        "Assessment of dehydration status",
        "Electrolyte and renal function tests"
      ],
      management: [
        "Immediate oral rehydration solution (ORS) - mainstay of treatment",
        "IV fluids (Ringer's lactate) for severe dehydration",
        "Antibiotics: Doxycycline or Azithromycin (reduces duration and transmission)",
        "Zinc supplementation in children",
        "Avoid anti-diarrheal medications",
        "Infection control and safe water practices"
      ],
      prognosis: "Excellent with appropriate rehydration (mortality <1%). Without treatment, mortality can exceed 50%. Rapid fluid replacement is life-saving. Prevention through improved sanitation and safe water is most effective."
    }
  },
  {
    id: 'level9-respiratory-viral',
    level: 9,
    module: "Infectious Diseases & Tropical Medicine",
    title: "Respiratory Viral Illness Management",
    patientProfile: 'A 55-year-old teacher with underlying diabetes presenting during flu season.',
    presentingComplaint: 'Progressive shortness of breath, persistent cough, and fever for 5 days. Feels much worse today.',
    historyQuestions: [
      { id: 'h1', question: "Have you been exposed to anyone with similar symptoms?", keyFinding: true, response: "Yes, several students and colleagues have been sick with flu-like symptoms over the past two weeks.", points: 10 },
      { id: 'h2', question: "How has your breathing been?", keyFinding: true, response: "Getting worse. I'm short of breath even at rest now, and I can't speak in full sentences.", points: 20 },
      { id: 'h3', question: "Are you up to date with your vaccinations?", keyFinding: true, response: "I got my flu shot, but I'm not sure about COVID boosters. I have diabetes.", points: 15 },
    ],
    examinationSystems: {
      "Vitals": [
        { id: 'e1', step: "Check oxygen saturation and respiratory rate", keyFinding: true, findings: "Oxygen saturation 88% on room air, respiratory rate 28/min.", points: 20 },
        { id: 'e2', step: "Check temperature and blood pressure", keyFinding: true, findings: "Fever 38.9°C (102°F), blood pressure normal.", points: 10 },
      ],
      "Respiratory Examination": [
        { id: 'e3', step: "Auscultate lungs", keyFinding: true, findings: "Bilateral crackles at lung bases, reduced air entry.", points: 20 },
        { id: 'e4', step: "Assess work of breathing", keyFinding: true, findings: "Use of accessory muscles, difficulty speaking in full sentences.", points: 15 },
      ]
    },
    investigations: [
      { id: 'i1', test: "COVID-19 RT-PCR", result: "Positive for SARS-CoV-2.", cost: 50, keyTest: true, points: 20 },
      { id: 'i2', test: "Chest X-ray", result: "Bilateral ground-glass opacities consistent with viral pneumonia.", cost: 60, keyTest: true, points: 15 },
      { id: 'i3', test: "Arterial Blood Gas", result: "Hypoxemia with PaO2 60 mmHg, respiratory alkalosis.", cost: 40, keyTest: true, points: 10 },
      { id: 'i4', test: "Full Blood Count", result: "Lymphopenia, elevated neutrophils.", cost: 20, keyTest: false, points: 5 },
    ],
    correctDiagnosis: "COVID-19 with Pneumonia",
    differentials: ["Influenza with Pneumonia", "Bacterial Pneumonia", "Pulmonary Edema"],
    managementPlan: [
        { id: 'm1', step: "Supplemental oxygen therapy", explanation: "Essential for hypoxemic patients.", correct: true, points: 20 },
        { id: 'm2', step: "Antiviral therapy (if within treatment window)", explanation: "Can reduce severity in high-risk patients.", correct: true, points: 15 },
        { id: 'm3', step: "Corticosteroids (Dexamethasone)", explanation: "Proven benefit in hospitalized COVID-19 patients requiring oxygen.", correct: true, points: 15 },
        { id: 'm4', step: "Isolation precautions", explanation: "Prevent transmission to healthcare workers and other patients.", correct: true, points: 10 },
        { id: 'm5', step: "Immediate antibiotics for presumed bacterial infection", explanation: "Not indicated unless bacterial co-infection suspected.", correct: false, points: -10 },
    ],
    infoPanel: { title: "Respiratory Viral Illnesses", content: "Viral respiratory infections range from mild upper respiratory symptoms to severe pneumonia. COVID-19, influenza, and RSV are common causes. Management involves supportive care, appropriate antivirals when available, and preventing complications. Oxygen therapy and corticosteroids may be needed for severe cases." },
    detailedInfo: {
      definition: "COVID-19 is an infectious disease caused by SARS-CoV-2 virus, ranging from asymptomatic infection to severe pneumonia, acute respiratory distress syndrome, and multi-organ failure.",
      epidemiology: "Global pandemic since 2020, with over 700 million confirmed cases and 6.9 million deaths worldwide. Higher risk of severe disease in elderly, immunocompromised, and those with comorbidities (diabetes, hypertension, obesity).",
      symptoms: [
        "Fever and chills",
        "Cough (often dry initially)",
        "Shortness of breath",
        "Fatigue and muscle aches",
        "Headache and sore throat",
        "Loss of taste or smell (anosmia/dysgeusia)",
        "Gastrointestinal symptoms",
        "Severe cases: pneumonia, ARDS, thromboembolism"
      ],
      diagnosis: [
        "RT-PCR test for SARS-CoV-2 RNA (gold standard)",
        "Rapid antigen tests (lower sensitivity)",
        "Chest imaging: CT shows ground-glass opacities",
        "Laboratory findings: lymphopenia, elevated inflammatory markers",
        "Pulse oximetry for oxygen saturation monitoring",
        "Arterial blood gas in severe cases"
      ],
      management: [
        "Mild cases: supportive care, isolation, monitoring",
        "Moderate-severe: oxygen therapy, dexamethasone",
        "Antivirals: Paxlovid (if early), remdesivir (hospitalized patients)",
        "Monoclonal antibodies for high-risk patients",
        "Anticoagulation for hospitalized patients",
        "Mechanical ventilation for respiratory failure"
      ],
      prognosis: "Most cases (80%) are mild. Case fatality rate varies by age and comorbidities (0.1% in young adults to >10% in elderly). Long COVID affects 10-30% of survivors with persistent symptoms. Vaccination significantly reduces severe disease risk."
    }
  },
  {
    id: 'level10-hypertension-control',
    level: 10,
    module: "Cardiovascular Medicine",
    title: "Blood Pressure Management Challenge",
    patientProfile: 'A 52-year-old office worker presenting for routine follow-up.',
    presentingComplaint: 'No specific complaints today. Says he feels fine but was told to follow up on his blood pressure readings.',
    historyQuestions: [
      { id: 'h1', question: "How have you been feeling lately?", keyFinding: false, response: "Generally fine, doctor. No particular problems.", points: 5 },
      { id: 'h2', question: "Have you been taking any medications regularly?", keyFinding: true, response: "I was given some tablets for blood pressure, but I often forget to take them. They're expensive too.", points: 15 },
      { id: 'h3', question: "Any headaches, dizziness, or chest pain?", keyFinding: true, response: "Sometimes I get headaches in the morning, and occasionally feel dizzy when I stand up quickly.", points: 10 },
      { id: 'h4', question: "Tell me about your lifestyle - diet, exercise, smoking, alcohol?", keyFinding: true, response: "I eat a lot of fast food due to work. No exercise really. I smoke about 10 cigarettes a day and drink beer on weekends.", points: 20 },
    ],
    examinationSystems: {
      "Vitals": [
        { id: 'e1', step: "Check blood pressure", keyFinding: true, findings: "Blood pressure is markedly elevated at 175/110 mmHg.", points: 25 },
        { id: 'e2', step: "Check pulse and weight", keyFinding: true, findings: "Heart rate 88 bpm, weight 95kg (BMI 32 - obese).", points: 10 },
      ],
      "Cardiovascular System": [
        { id: 'e3', step: "Auscultate heart sounds", keyFinding: false, findings: "Heart sounds normal, no murmurs.", points: 5 },
        { id: 'e4', step: "Check for peripheral edema", keyFinding: false, findings: "No pedal edema present.", points: 0 },
      ],
      "Fundoscopy": [
        { id: 'e5', step: "Examine retinal vessels", keyFinding: true, findings: "Mild arteriovenous nicking and silver wire arteries noted.", points: 15 },
      ]
    },
    investigations: [
      { id: 'i1', test: "24-hour Blood Pressure Monitoring", result: "Average BP 168/105 mmHg, confirming sustained hypertension.", cost: 80, keyTest: true, points: 20 },
      { id: 'i2', test: "ECG", result: "Left ventricular hypertrophy with strain pattern.", cost: 40, keyTest: true, points: 15 },
      { id: 'i3', test: "Echocardiogram", result: "Mild left ventricular hypertrophy, normal ejection fraction.", cost: 120, keyTest: true, points: 10 },
      { id: 'i4', test: "Renal Function Tests", result: "Slightly elevated creatinine at 130 μmol/L.", cost: 30, keyTest: true, points: 10 },
    ],
    correctDiagnosis: "Uncontrolled Hypertension with Target Organ Damage",
    differentials: ["Essential Hypertension", "Secondary Hypertension", "White Coat Hypertension"],
    managementPlan: [
        { id: 'm1', step: "Intensify antihypertensive therapy (ACE inhibitor + thiazide diuretic)", explanation: "Combination therapy needed for BP >160/100 mmHg.", correct: true, points: 25 },
        { id: 'm2', step: "Lifestyle counseling: diet, exercise, smoking cessation", explanation: "Lifestyle modifications are crucial for long-term BP control.", correct: true, points: 20 },
        { id: 'm3', step: "Schedule regular follow-up visits for BP monitoring", explanation: "Regular monitoring ensures treatment effectiveness and adherence.", correct: true, points: 15 },
        { id: 'm4', step: "Prescribe sublingual nifedipine for immediate BP reduction", explanation: "Dangerous - can cause precipitous BP drop and stroke.", correct: false, points: -25 },
    ],
    infoPanel: { title: "Hypertension Management", content: "Hypertension is a major modifiable risk factor for cardiovascular disease. Management involves lifestyle modifications and appropriate medication selection based on BP levels and cardiovascular risk factors." },
    detailedInfo: {
      definition: "Hypertension is persistently elevated blood pressure (≥140/90 mmHg) that damages blood vessels and increases cardiovascular risk. Uncontrolled hypertension can lead to target organ damage.",
      epidemiology: "Affects 1.13 billion people worldwide. Leading cause of cardiovascular disease, stroke, and kidney disease. Often asymptomatic until complications develop. Higher prevalence with age, obesity, and sedentary lifestyle.",
      symptoms: [
        "Often asymptomatic ('silent killer')",
        "Morning headaches",
        "Dizziness or lightheadedness",
        "Blurred vision",
        "Nosebleeds (in severe cases)",
        "Chest pain or shortness of breath (complications)",
        "Fatigue",
        "Tinnitus"
      ],
      diagnosis: [
        "Multiple elevated BP readings (≥140/90 mmHg) on separate occasions",
        "24-hour ambulatory BP monitoring (gold standard)",
        "Home BP monitoring to assess true BP control",
        "Assessment for target organ damage: ECG, echocardiogram, fundoscopy",
        "Laboratory tests: electrolytes, creatinine, urinalysis",
        "Cardiovascular risk assessment"
      ],
      management: [
        "Lifestyle modifications: DASH diet, weight loss, regular exercise, sodium restriction",
        "Smoking cessation and alcohol moderation",
        "First-line medications: ACE inhibitors, ARBs, calcium channel blockers, thiazide diuretics",
        "Combination therapy for BP >160/100 mmHg or failure to reach target",
        "Target BP <140/90 mmHg (or <130/80 in high-risk patients)",
        "Regular monitoring and medication adjustment"
      ],
      prognosis: "Excellent prognosis with good BP control. Each 10 mmHg reduction in systolic BP reduces cardiovascular events by 20%. Uncontrolled hypertension significantly increases risk of heart attack, stroke, heart failure, and kidney disease."
    }
  },
  // Phase 4: Pediatric Cases & Special Conditions
  {
    id: 'level11-pediatric-growth',
    level: 11,
    module: "Pediatric Medicine",
    title: "Child Health Assessment",
    patientProfile: 'Parents of a 18-month-old child concerned about poor weight gain and frequent illnesses.',
    presentingComplaint: 'Our child seems smaller than other children his age and has been having loose stools for the past week.',
    historyQuestions: [
      { id: 'h1', question: "Tell me about the child's feeding pattern and appetite.", keyFinding: true, response: "He's always been a poor eater. We've been giving mostly porridge and some fruits. He seems to eat very little.", points: 15 },
      { id: 'h2', question: "How many loose stools per day? Any blood or mucus?", keyFinding: true, response: "About 6-8 times daily. Watery, sometimes with mucus, but no blood. He seems very tired.", points: 20 },
      { id: 'h3', question: "Has the child been meeting developmental milestones?", keyFinding: true, response: "He started walking later than expected and doesn't say many words yet.", points: 10 },
      { id: 'h4', question: "Any recent fever or respiratory symptoms?", keyFinding: true, response: "He had a cough and runny nose last week, and seems to get sick more often than other children.", points: 10 },
    ],
    examinationSystems: {
      "Growth Assessment": [
        { id: 'e1', step: "Plot weight, height, and head circumference on growth charts", keyFinding: true, findings: "Weight and height below 3rd percentile for age. Signs of wasting and stunting.", points: 25 },
        { id: 'e2', step: "Assess for signs of malnutrition", keyFinding: true, findings: "Visible ribs, thin arms and legs, sparse hair, listless appearance.", points: 20 },
      ],
      "General Examination": [
        { id: 'e3', step: "Check for dehydration signs", keyFinding: true, findings: "Sunken eyes, reduced skin turgor, dry mucous membranes.", points: 15 },
        { id: 'e4', step: "Assess respiratory system", keyFinding: false, findings: "Clear chest, no wheeze or crackles.", points: 5 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Stool Microscopy and Culture", result: "Multiple Shigella organisms identified. High white cell count in stool.", cost: 40, keyTest: true, points: 20 },
      { id: 'i2', test: "Full Blood Count", result: "Mild anemia, elevated white cells with left shift.", cost: 20, keyTest: true, points: 10 },
      { id: 'i3', test: "Electrolytes and Renal Function", result: "Hyponatremia and mild dehydration.", cost: 30, keyTest: true, points: 15 },
    ],
    correctDiagnosis: "Shigellosis with Malnutrition",
    differentials: ["Rotavirus Gastroenteritis", "Malnutrition with Viral Diarrhea", "Inflammatory Bowel Disease"],
    managementPlan: [
        { id: 'm1', step: "Oral rehydration solution and nutritional rehabilitation", explanation: "Priority in malnourished children with diarrhea.", correct: true, points: 25 },
        { id: 'm2', step: "Antibiotic therapy (Azithromycin for Shigella)", explanation: "Indicated for invasive bacterial diarrhea in malnourished children.", correct: true, points: 20 },
        { id: 'm3', step: "Nutritional counseling and feeding support", explanation: "Critical for recovery and preventing future malnutrition.", correct: true, points: 15 },
        { id: 'm4', step: "High-dose loperamide to stop diarrhea", explanation: "Contraindicated in children and bacterial dysentery.", correct: false, points: -20 },
    ],
    infoPanel: { title: "Pediatric Growth & Development", content: "Growth monitoring is essential in pediatric care. Malnutrition increases susceptibility to infections and impairs recovery. Management requires addressing both immediate illness and underlying nutritional deficiencies." },
    detailedInfo: {
      definition: "Pediatric malnutrition is inadequate nutrition leading to growth failure and increased susceptibility to infections. Often complicated by diarrheal diseases that worsen nutritional status.",
      epidemiology: "Affects 149 million children under 5 globally. Leading cause of child mortality. Higher prevalence in developing countries due to poverty, food insecurity, and poor sanitation.",
      symptoms: [
        "Poor weight gain or weight loss",
        "Linear growth retardation (stunting)",
        "Muscle wasting and fat loss",
        "Delayed development milestones",
        "Frequent infections",
        "Lethargy and irritability",
        "Hair and skin changes",
        "Edema (in severe cases)"
      ],
      diagnosis: [
        "Growth chart plotting (weight, height, head circumference)",
        "Z-scores: <-2 indicates malnutrition",
        "Clinical assessment: wasting, stunting, edema",
        "Laboratory tests: hemoglobin, albumin, electrolytes",
        "Assessment of underlying causes",
        "Developmental milestone evaluation"
      ],
      management: [
        "Immediate: treat dehydration and electrolyte imbalances",
        "Nutritional rehabilitation: gradual refeeding",
        "Treatment of infections and underlying conditions",
        "Micronutrient supplementation (vitamin A, zinc, iron)",
        "Nutritional education for caregivers",
        "Long-term follow-up and growth monitoring"
      ],
      prognosis: "Good with early intervention and adequate nutrition. Severe malnutrition has high mortality if untreated. Early stunting may have lasting effects on cognitive development and adult health."
    }
  },
  {
    id: 'level12-pediatric-infections',
    level: 12,
    module: "Pediatric Medicine",
    title: "Childhood Infection Management",
    patientProfile: 'Parents of a 8-year-old child with fever, joint pain, and difficulty moving neck.',
    presentingComplaint: 'Three days of high fever, says his neck hurts, and he cannot turn his head to one side properly.',
    historyQuestions: [
      { id: 'h1', question: "When did the neck problem start?", keyFinding: true, response: "He woke up yesterday morning saying his neck was 'stuck' and hurts when he tries to turn it.", points: 15 },
      { id: 'h2', question: "Any recent injuries or unusual sleeping positions?", keyFinding: false, response: "No injuries that we know of. He did sleep on the couch a few nights ago watching TV.", points: 5 },
      { id: 'h3', question: "Has the child had any infections recently?", keyFinding: true, response: "He had a sore throat about two weeks ago, but it seemed to get better on its own.", points: 10 },
      { id: 'h4', question: "Any family history of blood disorders?", keyFinding: true, response: "His uncle has sickle cell disease. We're not sure about our child's status.", points: 20 },
    ],
    examinationSystems: {
      "Musculoskeletal": [
        { id: 'e1', step: "Examine neck range of motion", keyFinding: true, findings: "Torticollis - head tilted to right, limited left rotation, muscle spasm in sternocleidomastoid.", points: 20 },
        { id: 'e2', step: "Palpate neck muscles", keyFinding: true, findings: "Tender, contracted right sternocleidomastoid muscle.", points: 15 },
      ],
      "General Examination": [
        { id: 'e3', step: "Check for signs of infection", keyFinding: true, findings: "Fever 38.5°C, mild pharyngeal erythema.", points: 10 },
        { id: 'e4', step: "Examine joints for swelling", keyFinding: true, findings: "Right knee and left ankle appear swollen and tender.", points: 15 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Blood Smear and Hemoglobin Electrophoresis", result: "Sickled red blood cells present. HbS 85%, confirming sickle cell disease.", cost: 60, keyTest: true, points: 25 },
      { id: 'i2', test: "Full Blood Count", result: "Anemia (Hb 7.5 g/dL), elevated reticulocytes, leucocytosis.", cost: 20, keyTest: true, points: 15 },
      { id: 'i3', test: "X-ray of Cervical Spine", result: "No fractures or dislocations. Soft tissue changes consistent with muscle spasm.", cost: 50, keyTest: false, points: 5 },
    ],
    correctDiagnosis: "Sickle Cell Crisis with Torticollis",
    differentials: ["Bacterial Meningitis", "Cervical Lymphadenitis", "Muscular Torticollis"],
    managementPlan: [
        { id: 'm1', step: "Pain management with opioids and anti-inflammatory drugs", explanation: "Adequate pain control is essential in sickle cell crisis.", correct: true, points: 20 },
        { id: 'm2', step: "Hydration and oxygen therapy", explanation: "Prevents further sickling and improves tissue oxygenation.", correct: true, points: 20 },
        { id: 'm3', step: "Physical therapy for neck mobility", explanation: "Gentle mobilization helps prevent contractures.", correct: true, points: 15 },
        { id: 'm4', step: "Immediate blood transfusion", explanation: "Not routinely indicated unless severe complications present.", correct: false, points: -15 },
    ],
    infoPanel: { title: "Pediatric Infections & Genetic Conditions", content: "Genetic conditions like sickle cell disease predispose children to complications. Torticollis can be muscular or infectious. Proper diagnosis guides appropriate management strategies." },
    detailedInfo: {
      definition: "Sickle cell disease is an inherited blood disorder causing abnormal hemoglobin that leads to sickle-shaped red blood cells, causing pain crises and organ damage.",
      epidemiology: "Affects millions worldwide, particularly those of African, Mediterranean, and Middle Eastern descent. Most common genetic disorder globally. Can cause life-threatening complications.",
      symptoms: [
        "Painful episodes (vaso-occlusive crises)",
        "Chronic anemia and fatigue",
        "Delayed growth and development",
        "Frequent infections",
        "Swelling of hands and feet (dactylitis)",
        "Vision problems",
        "Leg ulcers",
        "Stroke (in severe cases)"
      ],
      diagnosis: [
        "Hemoglobin electrophoresis (gold standard)",
        "Blood smear showing sickled cells",
        "Newborn screening programs",
        "Family history and genetic counseling",
        "Complete blood count showing anemia",
        "Reticulocyte count (elevated)"
      ],
      management: [
        "Pain management during crises: opioids, NSAIDs",
        "Hydration and oxygen therapy",
        "Infection prevention: vaccinations, antibiotics",
        "Hydroxyurea to reduce crisis frequency",
        "Blood transfusions for severe complications",
        "Bone marrow transplant (curative but high-risk)"
      ],
      prognosis: "Improved dramatically with modern care. Median survival now >50 years. Early diagnosis and preventive care reduce complications. Quality of life can be good with proper management."
    }
  },
  {
    id: 'level13-neonatal-care',
    level: 13,
    module: "Neonatal Medicine",
    title: "Newborn Health Assessment",
    patientProfile: 'A 5-day-old newborn brought by concerned parents.',
    presentingComplaint: 'The baby looks yellow, especially the eyes and face. He seems sleepy and is not feeding as well as before.',
    historyQuestions: [
      { id: 'h1', question: "When did you first notice the yellow color?", keyFinding: true, response: "It started on day 2, but has been getting worse. Today even his body looks yellow.", points: 15 },
      { id: 'h2', question: "How is the baby feeding?", keyFinding: true, response: "He was breastfeeding well initially, but now seems less interested and falls asleep during feeds.", points: 15 },
      { id: 'h3', question: "Any delivery complications or blood group incompatibility?", keyFinding: true, response: "I'm O-negative blood type, and this is my second baby. The delivery was normal.", points: 20 },
      { id: 'h4', question: "How many wet diapers per day?", keyFinding: true, response: "Only 2-3 wet diapers yesterday, which seems less than before.", points: 10 },
    ],
    examinationSystems: {
      "General Assessment": [
        { id: 'e1', step: "Assess jaundice distribution", keyFinding: true, findings: "Jaundice visible on face, chest, and abdomen extending to mid-thigh level.", points: 20 },
        { id: 'e2', step: "Check alertness and muscle tone", keyFinding: true, findings: "Baby appears lethargic with poor muscle tone and weak cry.", points: 20 },
      ],
      "Neurological Assessment": [
        { id: 'e3', step: "Assess reflexes and activity", keyFinding: true, findings: "Decreased Moro reflex, poor sucking reflex.", points: 15 },
        { id: 'e4', step: "Check for signs of kernicterus", keyFinding: true, findings: "High-pitched cry, back arching noted.", points: 25 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Serum Bilirubin Level", result: "Total bilirubin 28 mg/dL (478 μmol/L) - dangerously high.", cost: 25, keyTest: true, points: 25 },
      { id: 'i2', test: "Direct Coombs Test", result: "Positive - indicating hemolytic disease.", cost: 30, keyTest: true, points: 20 },
      { id: 'i3', test: "Blood Type and Cross-match", result: "Baby is A-positive, mother O-negative - ABO incompatibility.", cost: 35, keyTest: true, points: 15 },
    ],
    correctDiagnosis: "Severe Neonatal Jaundice with Risk of Kernicterus",
    differentials: ["Physiological Jaundice", "Breast Milk Jaundice", "Biliary Atresia"],
    managementPlan: [
        { id: 'm1', step: "Immediate intensive phototherapy", explanation: "Critical to reduce bilirubin levels quickly.", correct: true, points: 25 },
        { id: 'm2', step: "Prepare for exchange transfusion", explanation: "May be needed if phototherapy insufficient.", correct: true, points: 20 },
        { id: 'm3', step: "IV hydration and feeding support", explanation: "Prevents dehydration and promotes bilirubin excretion.", correct: true, points: 15 },
        { id: 'm4', step: "Discontinue breastfeeding immediately", explanation: "Breastfeeding should continue unless contraindicated.", correct: false, points: -15 },
    ],
    infoPanel: { title: "Neonatal Jaundice & Complications", content: "Neonatal jaundice is common but can be dangerous when severe. Early recognition and treatment prevent kernicterus, which causes permanent brain damage." },
    detailedInfo: {
      definition: "Neonatal jaundice is yellowing of skin and eyes due to elevated bilirubin. Severe hyperbilirubinemia can cause kernicterus - permanent brain damage from bilirubin deposition in brain nuclei.",
      epidemiology: "Affects 60% of term and 80% of preterm newborns. Most cases are physiological and benign. Severe hyperbilirubinemia occurs in 0.5-1% of newborns. Higher risk with blood group incompatibility, prematurity, and dehydration.",
      symptoms: [
        "Yellow discoloration of skin and eyes",
        "Progression from head to toe with increasing levels",
        "Poor feeding and lethargy",
        "High-pitched cry",
        "Back arching (opisthotonus)",
        "Seizures (in severe cases)",
        "Decreased muscle tone",
        "Abnormal eye movements"
      ],
      diagnosis: [
        "Visual assessment using Kramer's zones",
        "Transcutaneous bilirubinometry (screening)",
        "Serum total and direct bilirubin levels",
        "Blood type and Coombs test",
        "Complete blood count and reticulocyte count",
        "Assessment using hour-specific nomograms"
      ],
      management: [
        "Phototherapy for moderate hyperbilirubinemia",
        "Exchange transfusion for severe cases",
        "IV immunoglobulin for hemolytic disease",
        "Adequate hydration and nutrition",
        "Treatment of underlying causes",
        "Neurological monitoring for kernicterus"
      ],
      prognosis: "Excellent with timely treatment. Untreated severe hyperbilirubinemia can cause permanent neurological damage (kernicterus) including cerebral palsy, hearing loss, and intellectual disability."
    }
  },
  {
    id: 'level14-complex-case',
    level: 14,
    module: "Complex Case Management",
    title: "Multi-System Challenge",
    patientProfile: 'A 45-year-old businessman who returned from a business trip to India 10 days ago.',
    presentingComplaint: 'Fever for 5 days, feeling weak, and noticed my urine is darker. I have diabetes and take medication for it.',
    historyQuestions: [
      { id: 'h1', question: "Tell me about your recent travel and activities.", keyFinding: true, response: "I was in Mumbai for 2 weeks. Ate street food, didn't always have clean water. Very busy with meetings.", points: 15 },
      { id: 'h2', question: "How has your diabetes control been recently?", keyFinding: true, response: "Honestly, not great. I've been irregular with medications due to travel. My blood sugars have been high.", points: 20 },
      { id: 'h3', question: "Describe the fever pattern and other symptoms.", keyFinding: true, response: "High fever that comes and goes, severe headaches, muscle aches. Today I noticed my urine is quite dark.", points: 15 },
      { id: 'h4', question: "Any recent weight loss or increased thirst?", keyFinding: true, response: "Yes, I've lost about 5kg this month and I'm constantly thirsty.", points: 10 },
    ],
    examinationSystems: {
      "Vitals": [
        { id: 'e1', step: "Check temperature and blood pressure", keyFinding: true, findings: "High fever 39.8°C, blood pressure 145/90 mmHg.", points: 15 },
        { id: 'e2', step: "Assess hydration status", keyFinding: true, findings: "Signs of mild dehydration, poor skin turgor.", points: 10 },
      ],
      "Abdominal Examination": [
        { id: 'e3', step: "Palpate abdomen for organomegaly", keyFinding: true, findings: "Splenomegaly - spleen palpable 3cm below costal margin.", points: 20 },
        { id: 'e4', step: "Check for hepatomegaly", keyFinding: true, findings: "Liver edge palpable, tender.", points: 15 },
      ],
      "Neurological Assessment": [
        { id: 'e5', step: "Assess level of consciousness", keyFinding: true, findings: "Slightly confused, responds appropriately but appears unwell.", points: 15 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Malaria Rapid Test and Blood Film", result: "Positive for P. falciparum with 8% parasitemia.", cost: 25, keyTest: true, points: 25 },
      { id: 'i2', test: "Blood Glucose and HbA1c", result: "Random glucose 28 mmol/L, HbA1c 12% - poor diabetic control.", cost: 40, keyTest: true, points: 20 },
      { id: 'i3', test: "Urinalysis", result: "Glucose +++, ketones ++, protein +, dark concentrated urine.", cost: 15, keyTest: true, points: 15 },
      { id: 'i4', test: "Arterial Blood Gas", result: "Mild metabolic acidosis, consistent with diabetic ketoacidosis.", cost: 50, keyTest: true, points: 15 },
    ],
    correctDiagnosis: "Falciparum Malaria with Diabetic Ketoacidosis",
    differentials: ["Typhoid Fever with Diabetes", "Viral Fever with Hyperglycemia", "Sepsis with Diabetes"],
    managementPlan: [
        { id: 'm1', step: "IV Artesunate for severe malaria", explanation: "Life-saving treatment for severe P. falciparum malaria.", correct: true, points: 25 },
        { id: 'm2', step: "IV insulin and fluid resuscitation for DKA", explanation: "Critical for managing diabetic ketoacidosis.", correct: true, points: 25 },
        { id: 'm3', step: "Close monitoring in intensive care setting", explanation: "Complex case requiring careful monitoring of multiple systems.", correct: true, points: 20 },
        { id: 'm4', step: "Start oral antimalarial immediately", explanation: "IV treatment preferred for severe malaria with complications.", correct: false, points: -20 },
    ],
    infoPanel: { title: "Complex Case Management", content: "Complex cases require systematic approach, considering interactions between conditions. This case demonstrates how travel-related infections can complicate chronic diseases like diabetes." },
    detailedInfo: {
      definition: "Complex medical cases involve multiple pathological processes occurring simultaneously, requiring integrated management approach. This case combines severe malaria with diabetic ketoacidosis.",
      epidemiology: "Travel-related infections are increasingly common. Diabetes affects 460 million people globally. Co-occurrence of tropical infections and diabetes complications creates high-risk scenarios requiring expert management.",
      symptoms: [
        "High fever with rigors (malaria)",
        "Severe headache and confusion",
        "Abdominal pain and vomiting",
        "Excessive thirst and urination (DKA)",
        "Weight loss and weakness",
        "Dark urine (hemolysis + concentrated urine)",
        "Dehydration",
        "Altered mental state"
      ],
      diagnosis: [
        "Travel history and clinical presentation",
        "Malaria testing: rapid tests, microscopy, PCR",
        "Diabetes monitoring: glucose, ketones, HbA1c",
        "Acid-base assessment: arterial blood gas",
        "Assessment of complications: renal function, consciousness level",
        "Systematic evaluation of all organ systems"
      ],
      management: [
        "Simultaneous treatment of both conditions",
        "IV artesunate for severe malaria",
        "Insulin therapy and fluid replacement for DKA",
        "Electrolyte monitoring and correction",
        "Intensive monitoring for complications",
        "Prevention of future episodes through education"
      ],
      prognosis: "Good with prompt recognition and appropriate treatment. Delayed diagnosis can be fatal. Both conditions are life-threatening individually; combination requires expert intensive care management."
    }
  },
  // Phase 5: Additional Advanced Cases
  {
    id: 'level15-crying-baby',
    level: 15,
    module: "Neonatal & Infant Care",
    title: "Inconsolable Infant Assessment",
    patientProfile: 'Parents of a 6-week-old baby who has been crying inconsolably for 8 hours.',
    presentingComplaint: 'Our baby has been crying non-stop since this morning. Nothing seems to calm him down, and he feels warm.',
    historyQuestions: [
      { id: 'h1', question: "Has the baby been feeding normally?", keyFinding: true, response: "He refused his last two feeds completely, which is very unusual for him.", points: 15 },
      { id: 'h2', question: "Any vomiting or changes in bowel movements?", keyFinding: true, response: "He vomited twice this morning - it was forceful and came out of his nose too.", points: 20 },
      { id: 'h3', question: "Any recent illness in the family or baby?", keyFinding: true, response: "His older sister had a cold last week, but the baby seemed fine until today.", points: 10 },
      { id: 'h4', question: "How has the baby been sleeping?", keyFinding: true, response: "He's been very restless and won't settle even when held.", points: 15 },
    ],
    examinationSystems: {
      "Vital Signs": [
        { id: 'e1', step: "Check temperature and heart rate", keyFinding: true, findings: "Fever 38.8°C, tachycardia 180 bpm, irritable when handled.", points: 20 },
        { id: 'e2', step: "Assess hydration and skin color", keyFinding: true, findings: "Mild dehydration, mottled skin, poor peripheral perfusion.", points: 15 },
      ],
      "Neurological Assessment": [
        { id: 'e3', step: "Check fontanelle and neck stiffness", keyFinding: true, findings: "Bulging anterior fontanelle, baby cries more when neck moved.", points: 25 },
        { id: 'e4', step: "Assess tone and reflexes", keyFinding: true, findings: "Increased tone, exaggerated startle reflex, high-pitched cry.", points: 20 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Lumbar Puncture", result: "Cloudy CSF, elevated white cells (2000/μL), low glucose, high protein.", cost: 150, keyTest: true, points: 30 },
      { id: 'i2', test: "Blood Culture", result: "Positive for Group B Streptococcus.", cost: 80, keyTest: true, points: 20 },
      { id: 'i3', test: "Full Blood Count", result: "Leukocytosis with left shift, elevated neutrophils.", cost: 20, keyTest: true, points: 10 },
    ],
    correctDiagnosis: "Neonatal Bacterial Meningitis",
    differentials: ["Viral Meningitis", "Sepsis", "Intracranial Hemorrhage"],
    managementPlan: [
        { id: 'm1', step: "Immediate IV antibiotics (Ampicillin + Gentamicin)", explanation: "Life-saving treatment for neonatal meningitis.", correct: true, points: 30 },
        { id: 'm2', step: "Supportive care and seizure monitoring", explanation: "Critical for managing complications.", correct: true, points: 20 },
        { id: 'm3', step: "Isolation and infection control measures", explanation: "Prevent transmission to other infants.", correct: true, points: 15 },
        { id: 'm4', step: "Wait for culture results before starting antibiotics", explanation: "Dangerous delay in life-threatening infection.", correct: false, points: -30 },
    ],
    infoPanel: { title: "Neonatal Emergencies", content: "Neonatal meningitis is a medical emergency with high mortality and morbidity. Early recognition and immediate antibiotic treatment are crucial for survival and preventing long-term complications." },
    detailedInfo: {
      definition: "Neonatal bacterial meningitis is inflammation of the meninges in infants <28 days old, most commonly caused by Group B Streptococcus, E. coli, or Listeria monocytogenes.",
      epidemiology: "Incidence 0.3-1 per 1000 live births. Mortality rate 10-15% even with treatment. Higher risk in preterm infants, prolonged rupture of membranes, and maternal GBS colonization.",
      symptoms: [
        "Poor feeding and irritability",
        "High-pitched or inconsolable crying",
        "Fever or temperature instability",
        "Bulging fontanelle",
        "Seizures",
        "Altered consciousness",
        "Respiratory distress",
        "Skin mottling or rash"
      ],
      diagnosis: [
        "Lumbar puncture with CSF analysis (gold standard)",
        "Blood culture and sensitivity",
        "Complete blood count with differential",
        "C-reactive protein and procalcitonin",
        "Neuroimaging if complications suspected",
        "Clinical assessment of meningeal signs"
      ],
      management: [
        "Immediate empirical antibiotics before culture results",
        "Ampicillin plus aminoglycoside or ceftriaxone",
        "Duration: 14-21 days depending on organism",
        "Supportive care: fluids, temperature control",
        "Seizure management if needed",
        "Long-term follow-up for developmental delays"
      ],
      prognosis: "Mortality 10-15% with treatment. Survivors may have long-term complications including hearing loss, cerebral palsy, intellectual disability, and seizure disorders. Early treatment improves outcomes."
    }
  },
  {
    id: 'level16-limping-child',
    level: 16,
    module: "Pediatric Orthopedics & Hematology",
    title: "Pediatric Mobility Assessment",
    patientProfile: 'An 8-year-old child brought by parents for severe leg pain and difficulty walking.',
    presentingComplaint: 'My leg hurts so much I cannot walk properly. It started yesterday and is getting worse.',
    historyQuestions: [
      { id: 'h1', question: "Where exactly does it hurt?", keyFinding: true, response: "Right here in my thigh and knee. It feels like something is squeezing really tight.", points: 15 },
      { id: 'h2', question: "Any recent injuries or falls?", keyFinding: false, response: "No, I was just playing normally. The pain started when I woke up yesterday.", points: 5 },
      { id: 'h3', question: "Have you had similar pain before?", keyFinding: true, response: "Yes, sometimes my hands hurt really bad, and once my back hurt for days.", points: 20 },
      { id: 'h4', question: "Any family history of blood problems?", keyFinding: true, response: "My cousin has sickle cell disease. We're not sure about our family.", points: 15 },
    ],
    examinationSystems: {
      "Musculoskeletal": [
        { id: 'e1', step: "Assess gait and weight bearing", keyFinding: true, findings: "Antalgic gait, refuses to bear weight on right leg.", points: 20 },
        { id: 'e2', step: "Examine affected limb", keyFinding: true, findings: "Swelling and tenderness over right femur, limited range of motion.", points: 20 },
      ],
      "General Examination": [
        { id: 'e3', step: "Check for signs of anemia", keyFinding: true, findings: "Pale conjunctiva, jaundice of sclera.", points: 15 },
        { id: 'e4', step: "Palpate for organomegaly", keyFinding: true, findings: "Mild splenomegaly palpable.", points: 10 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Hemoglobin Electrophoresis", result: "HbS 85%, HbF 10%, HbA 5% - confirming sickle cell disease.", cost: 80, keyTest: true, points: 25 },
      { id: 'i2', test: "X-ray of Right Femur", result: "Areas of bone infarction and osteonecrosis in femoral head.", cost: 60, keyTest: true, points: 20 },
      { id: 'i3', test: "Full Blood Count", result: "Hemoglobin 7.2 g/dL, reticulocytes elevated, sickled cells on smear.", cost: 20, keyTest: true, points: 15 },
    ],
    correctDiagnosis: "Sickle Cell Crisis with Avascular Necrosis",
    differentials: ["Septic Arthritis", "Osteomyelitis", "Transient Synovitis"],
    managementPlan: [
        { id: 'm1', step: "Adequate pain control with opioids", explanation: "Essential for managing severe vaso-occlusive pain.", correct: true, points: 25 },
        { id: 'm2', step: "Hydration and oxygen therapy", explanation: "Prevents further sickling and improves tissue oxygenation.", correct: true, points: 20 },
        { id: 'm3', step: "Orthopedic consultation for avascular necrosis", explanation: "May require surgical intervention in severe cases.", correct: true, points: 15 },
        { id: 'm4', step: "Immediate joint aspiration", explanation: "Not indicated unless septic arthritis suspected.", correct: false, points: -15 },
    ],
    infoPanel: { title: "Sickle Cell Complications", content: "Sickle cell disease causes multiple complications including painful crises, organ damage, and bone problems. Avascular necrosis is a serious complication requiring prompt recognition and management." },
    detailedInfo: {
      definition: "Sickle cell vaso-occlusive crisis with avascular necrosis occurs when sickled red blood cells block small blood vessels, causing tissue death, particularly in bones with poor blood supply.",
      epidemiology: "Affects 80% of sickle cell patients by adulthood. Femoral head most commonly affected (30-40% of patients). Higher risk with repeated crises and certain genotypes.",
      symptoms: [
        "Severe bone and joint pain",
        "Difficulty walking or bearing weight",
        "Swelling and tenderness",
        "Limited range of motion",
        "Signs of anemia and jaundice",
        "Previous history of painful crises",
        "Fever (if infection present)",
        "Muscle spasms"
      ],
      diagnosis: [
        "Clinical history of sickle cell disease",
        "Hemoglobin electrophoresis for confirmation",
        "X-rays showing bone changes",
        "MRI for early avascular necrosis detection",
        "Blood tests: CBC, reticulocyte count",
        "Exclusion of infection (blood cultures, ESR, CRP)"
      ],
      management: [
        "Aggressive pain management with opioids",
        "Hydration with IV fluids",
        "Oxygen therapy if hypoxic",
        "Physical therapy to maintain mobility",
        "Orthopedic surgery for severe cases",
        "Long-term: hydroxyurea, bone marrow transplant"
      ],
      prognosis: "Variable depending on extent of bone damage. Early intervention can prevent progression. Advanced avascular necrosis may require joint replacement. Ongoing pain management often needed."
    }
  },
  {
    id: 'level17-difficult-conversation',
    level: 17,
    module: "Medical Ethics & Communication",
    title: "Complex Family Discussion",
    patientProfile: 'Family conference for a 16-year-old patient who needs to know about a serious diagnosis.',
    presentingComplaint: 'We need to discuss the test results with our teenager, but we are not sure how to tell them.',
    historyQuestions: [
      { id: 'h1', question: "What does your teenager currently know about their condition?", keyFinding: true, response: "They know they've been tired and losing weight, but we haven't told them about the cancer possibility.", points: 20 },
      { id: 'h2', question: "How does your teenager usually cope with difficult news?", keyFinding: true, response: "They're usually very mature, but they tend to withdraw when stressed.", points: 15 },
      { id: 'h3', question: "What are your main concerns about telling them?", keyFinding: true, response: "We're afraid they'll give up hope or become depressed. They have exams coming up.", points: 15 },
      { id: 'h4', question: "Who is your teenager closest to in the family?", keyFinding: true, response: "Their older sister. They tell her everything.", points: 10 },
    ],
    examinationSystems: {
      "Communication Assessment": [
        { id: 'e1', step: "Assess family dynamics and support systems", keyFinding: true, findings: "Close-knit family with good communication, parents very protective.", points: 15 },
        { id: 'e2', step: "Evaluate patient's emotional maturity", keyFinding: true, findings: "Patient demonstrates good understanding and asks thoughtful questions.", points: 20 },
      ],
      "Psychological Assessment": [
        { id: 'e3', step: "Screen for depression and anxiety", keyFinding: true, findings: "Some anxiety about symptoms but no major depression.", points: 10 },
        { id: 'e4', step: "Assess coping mechanisms", keyFinding: true, findings: "Uses problem-solving approach, seeks information when stressed.", points: 15 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Previous Biopsy Results", result: "Hodgkin's lymphoma, early stage, excellent prognosis with treatment.", cost: 0, keyTest: true, points: 25 },
      { id: 'i2', test: "Staging CT Scans", result: "Limited disease, no organ involvement.", cost: 200, keyTest: true, points: 15 },
      { id: 'i3', test: "Psychological Assessment", result: "Good baseline mental health, strong family support.", cost: 100, keyTest: true, points: 10 },
    ],
    correctDiagnosis: "Early-Stage Hodgkin's Lymphoma with Excellent Prognosis",
    differentials: ["Advanced Lymphoma", "Other Malignancies", "Benign Lymphadenopathy"],
    managementPlan: [
        { id: 'm1', step: "Age-appropriate truth telling with emphasis on good prognosis", explanation: "Adolescents have right to know and can handle truth with support.", correct: true, points: 25 },
        { id: 'm2', step: "Include patient in treatment decision-making", explanation: "Respects autonomy and improves compliance.", correct: true, points: 20 },
        { id: 'm3', step: "Provide psychological support and counseling resources", explanation: "Essential for coping with cancer diagnosis.", correct: true, points: 15 },
        { id: 'm4', step: "Withhold diagnosis to protect the patient from distress", explanation: "Violates patient autonomy and trust.", correct: false, points: -25 },
    ],
    infoPanel: { title: "Medical Ethics & Truth Telling", content: "Ethical medical practice requires balancing patient autonomy, beneficence, and family concerns. Adolescents have developmental capacity for medical decision-making with appropriate support." },
    detailedInfo: {
      definition: "Medical ethics in adolescent care involves balancing patient autonomy, parental authority, and medical best interests while considering developmental capacity and psychological well-being.",
      epidemiology: "Adolescent cancer affects 1 in 1000 teenagers. Hodgkin's lymphoma has >95% cure rate in early stages. Ethical dilemmas common when involving minors in serious medical decisions.",
      symptoms: [
        "Family distress and communication barriers",
        "Patient anxiety about unknown diagnosis",
        "Conflicting views on information sharing",
        "Concerns about psychological impact",
        "Academic and social disruption fears",
        "Trust issues between family members",
        "Different coping styles within family",
        "Questions about treatment decisions"
      ],
      diagnosis: [
        "Assessment of patient's developmental capacity",
        "Evaluation of family communication patterns",
        "Understanding cultural and religious factors",
        "Assessment of patient's expressed wishes",
        "Evaluation of psychological readiness",
        "Review of medical prognosis and treatment options"
      ],
      management: [
        "Age-appropriate communication strategies",
        "Staged disclosure allowing time for processing",
        "Involvement of child life specialists or counselors",
        "Family meetings with clear roles defined",
        "Written information for review at home",
        "Ongoing psychological support throughout treatment"
      ],
      prognosis: "Excellent medical prognosis with early-stage Hodgkin's lymphoma. Psychological outcomes depend on communication approach and family support. Truth-telling generally improves long-term psychological adjustment."
    }
  },
  {
    id: 'level18-end-of-life',
    level: 18,
    module: "Palliative & End-of-Life Care",
    title: "Comfort Care Planning",
    patientProfile: 'An 82-year-old patient with advanced cancer and their family discussing care goals.',
    presentingComplaint: 'We want to discuss what to expect and how to make sure Dad is comfortable in his remaining time.',
    historyQuestions: [
      { id: 'h1', question: "What is most important to the patient right now?", keyFinding: true, response: "He wants to be at home with family and not be in pain. He's tired of hospitals.", points: 20 },
      { id: 'h2', question: "Has the patient expressed wishes about end-of-life care?", keyFinding: true, response: "He's always said he doesn't want to be kept alive by machines. He wants dignity.", points: 20 },
      { id: 'h3', question: "What are the family's main concerns?", keyFinding: true, response: "We don't want him to suffer, but we're scared about managing his care at home.", points: 15 },
      { id: 'h4', question: "How is the patient's pain currently managed?", keyFinding: true, response: "He's on oral morphine, but breakthrough pain is becoming more frequent.", points: 15 },
    ],
    examinationSystems: {
      "Comfort Assessment": [
        { id: 'e1', step: "Assess current pain and symptom control", keyFinding: true, findings: "Pain score 6/10, some nausea, shortness of breath on exertion.", points: 20 },
        { id: 'e2', step: "Evaluate functional status", keyFinding: true, findings: "Bedbound most of the day, needs assistance with all activities.", points: 15 },
      ],
      "Psychosocial Assessment": [
        { id: 'e3', step: "Assess emotional and spiritual needs", keyFinding: true, findings: "Patient expresses peace with diagnosis, wants to see grandchildren.", points: 15 },
        { id: 'e4', step: "Evaluate family coping and support", keyFinding: true, findings: "Family committed but anxious about caregiving responsibilities.", points: 10 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Goals of Care Assessment", result: "Patient prioritizes comfort and family time over life prolongation.", cost: 0, keyTest: true, points: 25 },
      { id: 'i2', test: "Pain Assessment Scale", result: "Moderate to severe pain with breakthrough episodes.", cost: 0, keyTest: true, points: 20 },
      { id: 'i3', test: "Prognosis Discussion", result: "Life expectancy weeks to months based on current trajectory.", cost: 0, keyTest: true, points: 15 },
    ],
    correctDiagnosis: "End-Stage Cancer Requiring Palliative Care",
    differentials: ["Treatable Cancer Complications", "Depression", "Delirium"],
    managementPlan: [
        { id: 'm1', step: "Optimize pain management with long-acting opioids", explanation: "Essential for comfort in end-stage cancer.", correct: true, points: 25 },
        { id: 'm2', step: "Arrange hospice care and family support", explanation: "Provides comprehensive end-of-life care.", correct: true, points: 25 },
        { id: 'm3', step: "Advance care planning and DNR documentation", explanation: "Honors patient's wishes and prevents unwanted interventions.", correct: true, points: 20 },
        { id: 'm4', step: "Recommend aggressive chemotherapy to fight the cancer", explanation: "Inappropriate given patient's goals and prognosis.", correct: false, points: -30 },
    ],
    infoPanel: { title: "Palliative & End-of-Life Care", content: "Palliative care focuses on quality of life and comfort when cure is not possible. Good end-of-life care honors patient values while supporting families through the dying process." },
    detailedInfo: {
      definition: "Palliative care is specialized medical care focused on providing relief from symptoms and stress of serious illness, with the goal of improving quality of life for both patient and family.",
      epidemiology: "Needed by millions globally with serious illness. Most cancer patients can benefit from palliative care. Only 14% of people needing palliative care currently receive it worldwide.",
      symptoms: [
        "Uncontrolled pain and physical discomfort",
        "Shortness of breath and fatigue",
        "Nausea and loss of appetite",
        "Anxiety and emotional distress",
        "Family grief and anticipatory loss",
        "Spiritual concerns and existential questions",
        "Practical concerns about care location",
        "Communication difficulties about prognosis"
      ],
      diagnosis: [
        "Assessment of disease trajectory and prognosis",
        "Comprehensive symptom evaluation",
        "Goals of care discussion",
        "Quality of life assessment",
        "Family and caregiver evaluation",
        "Spiritual and cultural assessment"
      ],
      management: [
        "Aggressive symptom management (pain, nausea, dyspnea)",
        "Psychosocial and spiritual support",
        "Family education and caregiver support",
        "Coordination with hospice services",
        "Advance care planning and documentation",
        "Bereavement support for family"
      ],
      prognosis: "Focus shifts from quantity to quality of life. Good palliative care can improve both symptom control and family satisfaction with care. Early integration improves outcomes and may extend life."
    }
  },
  {
    id: 'level19-unexpected-finding',
    level: 19,
    module: "Oncology & Cancer Care",
    title: "Routine Check Reveals Concern",
    patientProfile: 'A 28-year-old woman presenting for routine gynecological examination.',
    presentingComplaint: 'Just here for my regular check-up. I feel completely fine.',
    historyQuestions: [
      { id: 'h1', question: "Any unusual symptoms or concerns?", keyFinding: false, response: "Nothing really. Maybe some bloating after meals, but I thought it was normal.", points: 5 },
      { id: 'h2', question: "Any family history of cancer?", keyFinding: true, response: "My grandmother had ovarian cancer, and my aunt had breast cancer.", points: 20 },
      { id: 'h3', question: "Have you noticed any changes in your menstrual cycle?", keyFinding: true, response: "It's been a bit irregular lately, and heavier than usual.", points: 15 },
      { id: 'h4', question: "Any abdominal pain or discomfort?", keyFinding: true, response: "Sometimes I feel full quickly when eating, but I thought I was just eating too much.", points: 10 },
    ],
    examinationSystems: {
      "Abdominal Examination": [
        { id: 'e1', step: "Palpate abdomen for masses", keyFinding: true, findings: "Palpable mass in lower abdomen, firm and mobile.", points: 25 },
        { id: 'e2', step: "Check for ascites", keyFinding: true, findings: "Mild abdominal distension with shifting dullness.", points: 20 },
      ],
      "Pelvic Examination": [
        { id: 'e3', step: "Bimanual pelvic examination", keyFinding: true, findings: "Enlarged ovary on right side, approximately 8cm.", points: 25 },
        { id: 'e4', step: "Cervical examination", keyFinding: false, findings: "Cervix appears normal.", points: 0 },
      ]
    },
    investigations: [
      { id: 'i1', test: "Transvaginal Ultrasound", result: "Large complex ovarian mass with solid and cystic components.", cost: 120, keyTest: true, points: 25 },
      { id: 'i2', test: "CA-125 Tumor Marker", result: "Markedly elevated at 450 U/mL (normal <35).", cost: 80, keyTest: true, points: 20 },
      { id: 'i3', test: "CT Scan of Abdomen and Pelvis", result: "8cm ovarian mass with possible peritoneal implants.", cost: 200, keyTest: true, points: 15 },
    ],
    correctDiagnosis: "Suspected Ovarian Cancer",
    differentials: ["Benign Ovarian Cyst", "Endometriosis", "Pelvic Inflammatory Disease"],
    managementPlan: [
        { id: 'm1', step: "Urgent referral to gynecologic oncology", explanation: "Specialized care required for suspected ovarian cancer.", correct: true, points: 30 },
        { id: 'm2', step: "Comprehensive staging workup", explanation: "Essential for treatment planning.", correct: true, points: 20 },
        { id: 'm3', step: "Genetic counseling for BRCA testing", explanation: "Important given family history.", correct: true, points: 15 },
        { id: 'm4', step: "Reassure patient it's likely benign and follow up in 6 months", explanation: "Dangerous delay with concerning findings.", correct: false, points: -30 },
    ],
    infoPanel: { title: "Cancer Screening & Early Detection", content: "Early detection of cancer significantly improves outcomes. Routine examinations can reveal unexpected findings that require prompt evaluation and specialist care." },
    detailedInfo: {
      definition: "Ovarian cancer is a malignant tumor of the ovaries, often called the 'silent killer' because symptoms are subtle until advanced stages. Early detection significantly improves survival.",
      epidemiology: "Fifth most common cancer in women. Lifetime risk 1 in 78. Peak incidence age 55-64. BRCA mutations increase risk significantly. Often diagnosed at advanced stages due to subtle symptoms.",
      symptoms: [
        "Abdominal bloating and distension",
        "Early satiety and loss of appetite",
        "Pelvic or abdominal pain",
        "Urinary urgency or frequency",
        "Unexplained weight loss or gain",
        "Fatigue and weakness",
        "Changes in menstrual patterns",
        "Gastrointestinal symptoms"
      ],
      diagnosis: [
        "Pelvic examination and palpable mass",
        "Transvaginal ultrasound imaging",
        "CT or MRI for staging",
        "CA-125 tumor marker (elevated in 80%)",
        "Tissue biopsy for definitive diagnosis",
        "Genetic testing for hereditary syndromes"
      ],
      management: [
        "Surgical staging and debulking",
        "Chemotherapy (carboplatin and paclitaxel)",
        "Targeted therapy for BRCA mutations",
        "Clinical trial participation when appropriate",
        "Supportive care and symptom management",
        "Long-term surveillance and follow-up"
      ],
      prognosis: "Five-year survival varies by stage: Stage I (90%), Stage II (70%), Stage III (39%), Stage IV (17%). Early detection and optimal surgical debulking improve outcomes significantly."
    }
  },
  {
    id: 'level20-chronic-pain',
    level: 20,
    module: "Pain Management & Chronic Care",
    title: "Long-term Pain Assessment",
    patientProfile: 'A 45-year-old construction worker with chronic back pain affecting daily life.',
    presentingComplaint: 'My back pain has been getting worse over the past year. It is affecting my work and my family life.',
    historyQuestions: [
      { id: 'h1', question: "Describe your pain - when, where, and how severe?", keyFinding: true, response: "Lower back, constant aching that shoots down my right leg. Pain is 7-8 out of 10 most days.", points: 20 },
      { id: 'h2', question: "What treatments have you tried?", keyFinding: true, response: "Ibuprofen helps a little, but I'm taking too much. Physical therapy helped temporarily.", points: 15 },
      { id: 'h3', question: "How is this affecting your daily activities?", keyFinding: true, response: "I can barely work. I'm irritable with my family and not sleeping well.", points: 15 },
      { id: 'h4', question: "Any history of depression or anxiety?", keyFinding: true, response: "I've been feeling down lately. Sometimes I wonder if the pain will ever get better.", points: 10 },
    ],
    examinationSystems: {
      "Musculoskeletal": [
        { id: 'e1', step: "Assess spinal range of motion", keyFinding: true, findings: "Limited lumbar flexion and extension, muscle spasm palpable.", points: 15 },
        { id: 'e2', step: "Neurological examination of legs", keyFinding: true, findings: "Positive straight leg raise test on right, diminished reflexes.", points: 20 },
      ],
      "Functional Assessment": [
        { id: 'e3', step: "Evaluate gait and mobility", keyFinding: true, findings: "Antalgic gait, uses walls for support, difficulty bending.", points: 15 },
        { id: 'e4', step: "Assess psychological impact", keyFinding: true, findings: "Shows signs of depression, frustrated with limitations.", points: 10 },
      ]
    },
    investigations: [
      { id: 'i1', test: "MRI Lumbar Spine", result: "L4-L5 disc herniation with nerve root compression.", cost: 300, keyTest: true, points: 25 },
      { id: 'i2', test: "Pain Disability Index", result: "Severe disability affecting work, recreation, and relationships.", cost: 0, keyTest: true, points: 15 },
      { id: 'i3', test: "Depression Screening (PHQ-9)", result: "Score of 14, indicating moderate depression.", cost: 0, keyTest: true, points: 20 },
    ],
    correctDiagnosis: "Chronic Low Back Pain with Sciatica and Secondary Depression",
    differentials: ["Spinal Stenosis", "Muscle Strain", "Psychological Pain Syndrome"],
    managementPlan: [
        { id: 'm1', step: "Multimodal pain management approach", explanation: "Combines physical, pharmacological, and psychological interventions.", correct: true, points: 25 },
        { id: 'm2', step: "Referral to pain clinic and mental health services", explanation: "Specialized care for complex chronic pain.", correct: true, points: 20 },
        { id: 'm3', step: "Graduated return-to-work program", explanation: "Maintains function while managing pain.", correct: true, points: 15 },
        { id: 'm4', step: "High-dose opioids for long-term pain control", explanation: "Risk of dependence outweighs benefits in chronic non-cancer pain.", correct: false, points: -25 },
    ],
    infoPanel: { title: "Chronic Pain Management", content: "Chronic pain requires comprehensive, multimodal management addressing physical, psychological, and social factors. The goal is improved function and quality of life rather than complete pain elimination." },
    detailedInfo: {
      definition: "Chronic pain is persistent pain lasting >3 months that may persist beyond normal tissue healing time, often becoming a disease state itself affecting physical and psychological well-being.",
      epidemiology: "Affects 20% of adults globally. Low back pain is leading cause of disability worldwide. Often co-occurs with depression and anxiety. Economic burden includes healthcare costs and lost productivity.",
      symptoms: [
        "Persistent pain >3 months duration",
        "Functional impairment and disability",
        "Sleep disturbances",
        "Mood changes (depression, anxiety, irritability)",
        "Social isolation and relationship strain",
        "Decreased work productivity",
        "Fatigue and energy loss",
        "Fear of movement (kinesiophobia)"
      ],
      diagnosis: [
        "Comprehensive pain history and assessment",
        "Physical examination and functional testing",
        "Imaging studies to identify structural causes",
        "Pain scales and functional outcome measures",
        "Psychological screening for mood disorders",
        "Assessment of social and occupational impact"
      ],
      management: [
        "Multimodal approach: physical, pharmacological, psychological",
        "Physical therapy and exercise programs",
        "Cognitive-behavioral therapy for pain",
        "Medications: NSAIDs, anticonvulsants, antidepressants",
        "Interventional procedures when appropriate",
        "Workplace modifications and gradual return to activity"
      ],
      prognosis: "Variable depending on underlying cause and treatment response. Focus on functional improvement rather than complete pain relief. Early intervention and comprehensive care improve long-term outcomes."
    }
  },
  // MORE CASES WILL BE ADDED HERE
];

type GamePhase = 'INTRODUCTION' | 'IN_GAME' | 'LEVEL_COMPLETE';
type InGamePhase = 'HISTORY' | 'EXAMINATION' | 'INVESTIGATION' | 'DIAGNOSIS' | 'MANAGEMENT' | 'FEEDBACK';

const LocumPracticeSimulator = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const multiplayerState = location.state;
  const [currentLevel, setCurrentLevel] = useState(1);
  const [gamePhase, setGamePhase] = useState<GamePhase>('INTRODUCTION');
  const [inGamePhase, setInGamePhase] = useState<InGamePhase>('HISTORY');
  const [score, setScore] = useState(0);
  const [selectedHistory, setSelectedHistory] = useState<string[]>([]);
  const [selectedExams, setSelectedExams] = useState<string[]>([]);
  const [selectedInvestigations, setSelectedInvestigations] = useState<string[]>([]);
  const [selectedManagement, setSelectedManagement] = useState<string[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [feedback, setFeedback] = useState<{ [key: string]: string }>({});
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showInfoPanel, setShowInfoPanel] = useState(false);

  // Multiplayer functionality now handled by UniversalMultiplayerWrapper

  const [playClick] = useSound(clickSoundUrl, { volume: 0.5 });
  const [playWhoosh] = useSound(whooshSoundUrl, { volume: 0.5 });

  // Function to get display title (hide disease name until after diagnosis)
  const getDisplayTitle = (caseData: ClinicalCase) => {
    if (inGamePhase === 'FEEDBACK' || gamePhase === 'LEVEL_COMPLETE') {
      return caseData.title; // Show full title after diagnosis
    }
    
    // Generic titles that don't reveal the diagnosis
    const genericTitles: { [key: string]: string } = {
      'level1-communication': 'Patient Consultation',
      'level2-examination': 'Routine Health Assessment',
      'level3-labs': 'Laboratory Investigation Case',
      'level4-genetics': 'Pediatric Consultation',
      'level5-malaria': 'Febrile Patient Assessment',
      'level6-typhoid': 'Travel Medicine Case',
      'level7-hemorrhagic-fever': 'High-Risk Patient Management',
      'level8-cholera': 'Gastrointestinal Emergency',
      'level9-respiratory-viral': 'Respiratory Illness Evaluation',
      'level10-hypertension-control': 'Cardiovascular Risk Assessment',
      'level11-pediatric-growth': 'Pediatric Development Case',
      'level12-pediatric-infections': 'Childhood Illness Management',
      'level13-neonatal-care': 'Newborn Emergency',
      'level14-complex-case': 'Complex Medical Challenge',
      'level15-crying-baby': 'Infant Emergency Assessment',
      'level16-limping-child': 'Pediatric Mobility Problem',
      'level17-difficult-conversation': 'Family Conference',
      'level18-end-of-life': 'Advanced Care Planning',
      'level19-unexpected-finding': 'Routine Screening Result',
      'level20-chronic-pain': 'Chronic Condition Management'
    };
    
    return genericTitles[caseData.id] || 'Clinical Case Assessment';
  };

  const resetGameState = useCallback(() => {
    setScore(0);
    setSelectedHistory([]);
    setSelectedExams([]);
    setSelectedInvestigations([]);
    setSelectedManagement([]);
    setDiagnosis('');
    setFeedback({});
    setInGamePhase('HISTORY');
  }, [currentLevel]);

  // Answer selection handler
  const handleAnswerSelection = useCallback((answerId: string, phase: InGamePhase) => {
    // Update local state
    switch (phase) {
      case 'HISTORY':
        setSelectedHistory(prev => 
          prev.includes(answerId) 
            ? prev.filter(id => id !== answerId)
            : [...prev, answerId]
        );
        break;
      case 'EXAMINATION':
        setSelectedExams(prev => 
          prev.includes(answerId) 
            ? prev.filter(id => id !== answerId)
            : [...prev, answerId]
        );
        break;
      case 'INVESTIGATION':
        setSelectedInvestigations(prev => 
          prev.includes(answerId) 
            ? prev.filter(id => id !== answerId)
            : [...prev, answerId]
        );
        break;
      case 'MANAGEMENT':
        setSelectedManagement(prev => 
          prev.includes(answerId) 
            ? prev.filter(id => id !== answerId)
            : [...prev, answerId]
        );
        break;
    }
  }, []);

  // Phase transition handler
  const handlePhaseTransition = useCallback((newPhase: InGamePhase) => {
    setInGamePhase(newPhase);
  }, []);

  const handleExit = () => {
    playClick();
    navigate('/games-quizzes');
  };

  const handleNextLevel = () => {
    playWhoosh();
    setCurrentLevel(prev => prev + 1);
    resetGameState();
    setGamePhase('IN_GAME');
  };

  const currentCase = useMemo(() => {
    return LOCUM_PRACTICE_CURRICULUM.find(c => c.level === currentLevel);
  }, [currentLevel]);

  const maxScore = useMemo(() => {
    if (!currentCase) return 0;
    const historyScore = currentCase.historyQuestions.filter(q => q.keyFinding).reduce((sum, q) => sum + q.points, 0);
    const examScore = Object.values(currentCase.examinationSystems).flat().filter(e => e.keyFinding).reduce((sum, e) => sum + e.points, 0);
    const investigationScore = currentCase.investigations.filter(i => i.keyTest).reduce((sum, i) => sum + i.points, 0);
    const managementScore = currentCase.managementPlan.filter(m => m.correct).reduce((sum, m) => sum + m.points, 0);
    return historyScore + examScore + investigationScore + 100 + managementScore; // 100 for correct diagnosis
  }, [currentCase]);

  const handleSubmit = (phase: InGamePhase) => {
    playWhoosh();
    let phaseScore = 0;
    let newFeedback = { ...feedback };

    if (!currentCase) return;

    switch (phase) {
      case 'HISTORY':
        phaseScore = selectedHistory.reduce((acc, id) => {
          const item = currentCase.historyQuestions.find(q => q.id === id);
          return acc + (item?.keyFinding ? item.points : -2);
        }, 0);
        newFeedback.history = `You chose ${selectedHistory.length} questions.`;
        handlePhaseTransition('EXAMINATION');
        break;
      case 'EXAMINATION':
        phaseScore = selectedExams.reduce((acc, id) => {
          const item = Object.values(currentCase.examinationSystems).flat().find(e => e.id === id);
          return acc + (item?.keyFinding ? item.points : -2);
        }, 0);
        newFeedback.examination = `You performed ${selectedExams.length} examinations.`;
        handlePhaseTransition('INVESTIGATION');
        break;
      case 'INVESTIGATION':
        phaseScore = selectedInvestigations.reduce((acc, id) => {
          const item = currentCase.investigations.find(i => i.id === id);
          return acc + (item?.keyTest ? item.points : -2) - (item ? item.cost / 10 : 0);
        }, 0);
        newFeedback.investigation = `You ordered ${selectedInvestigations.length} tests.`;
        handlePhaseTransition('DIAGNOSIS');
        break;
      case 'DIAGNOSIS':
        if (diagnosis === currentCase.correctDiagnosis) {
          phaseScore = 100;
          newFeedback.diagnosis = "Correct! Excellent work.";
        } else {
          phaseScore = -50;
          newFeedback.diagnosis = `Incorrect. The correct diagnosis was ${currentCase.correctDiagnosis}.`;
        }
        handlePhaseTransition('MANAGEMENT');
        break;
      case 'MANAGEMENT':
        phaseScore = selectedManagement.reduce((acc, id) => {
          const item = currentCase.managementPlan.find(m => m.id === id);
          return acc + (item?.correct ? item.points : -5);
        }, 0);
        newFeedback.management = `You selected ${selectedManagement.length} management steps.`;
        handlePhaseTransition('FEEDBACK');
        break;
    }
    
    const newScore = score + phaseScore;
    setScore(newScore);
    setFeedback(newFeedback);
  };
  
  const handleSelection = (id: string, type: 'history' | 'exam' | 'investigation' | 'management') => {
    playClick();
    
    // Use answer selection handler
    const phaseMap = {
      'history': 'HISTORY' as InGamePhase,
      'exam': 'EXAMINATION' as InGamePhase,
      'investigation': 'INVESTIGATION' as InGamePhase,
      'management': 'MANAGEMENT' as InGamePhase
    };
    
    handleAnswerSelection(id, phaseMap[type]);
  };

  useEffect(() => {
    if (inGamePhase === 'FEEDBACK') {
      // Don't auto-transition anymore, let user control when to view info panel
      return;
    }
  }, [inGamePhase]);

  if (gamePhase === 'INTRODUCTION') {
    return (
      <div className="p-6 bg-gray-800 rounded-lg shadow-lg max-w-4xl mx-auto text-center text-white">
        <h1 className="text-4xl font-bold mb-4 text-yellow-400">Welcome to the Locum Practice Simulator</h1>
        <p className="mb-6 text-xl">
          Sharpen your clinical acumen. Face challenging cases, make critical decisions, and test your diagnostic and management skills.
        </p>
        <Button onClick={() => { playWhoosh(); setGamePhase('IN_GAME'); }} className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-3 px-6 rounded-lg text-2xl">
          Start Simulator
        </Button>
      </div>
    );
  }

  if (!currentCase) {
    return (
      <div className="p-6 bg-gray-800 rounded-lg shadow-lg max-w-4xl mx-auto text-center text-white">
        <h1 className="text-4xl font-bold mb-4 text-green-400">Congratulations, Doctor!</h1>
        <p className="text-xl mb-6">You have successfully completed all available clinical cases. Your skills are top-notch.</p>
        <div className="flex justify-center space-x-4">
          <Button onClick={handleExit} className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-lg">
            Return to Main Menu
          </Button>
        </div>
      </div>
    );
  }

  const renderInGamePhase = () => {
    switch (inGamePhase) {
      case 'HISTORY':
        return (
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 flex items-center"><HistoryIcon className="mr-2" />Select History Questions</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                  {currentCase.historyQuestions.map(q => (
                    <Button key={q.id} variant={selectedHistory.includes(q.id) ? "secondary" : "outline"} onClick={() => handleSelection(q.id, 'history')} className="w-full justify-start text-left h-auto whitespace-normal">
                      {q.question}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="bg-gray-700 p-3 rounded-lg">
                <h4 className="font-bold mb-2">Patient Responses:</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {currentCase.historyQuestions.filter(q => selectedHistory.includes(q.id)).map(q => (
                    <p key={q.id} className="text-sm"><strong>Q:</strong> {q.question}<br /><strong>A:</strong> {q.response}</p>
                  ))}
                </div>
              </div>
            </div>
            <Button onClick={() => handleSubmit('HISTORY')} className="mt-4 w-full">Proceed to Examination <ArrowRight className="ml-2" /></Button>
          </CardContent>
        );
      case 'EXAMINATION':
        return (
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 flex items-center"><Stethoscope className="mr-2" />Perform Examinations</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                  {Object.entries(currentCase.examinationSystems).map(([system, steps]) => (
                    <div key={system}>
                      <h4 className="font-bold mt-2">{system}</h4>
                      {steps.map(e => (
                        <Button key={e.id} variant={selectedExams.includes(e.id) ? "secondary" : "outline"} onClick={() => handleSelection(e.id, 'exam')} className="w-full justify-start text-left h-auto whitespace-normal mt-1">
                          {e.step}
                        </Button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-gray-700 p-3 rounded-lg">
                <h4 className="font-bold mb-2">Examination Findings:</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {Object.values(currentCase.examinationSystems).flat().filter(e => selectedExams.includes(e.id)).map(e => (
                    <p key={e.id} className="text-sm"><strong>{e.step}:</strong> {e.findings}</p>
                  ))}
                </div>
              </div>
            </div>
            <Button onClick={() => handleSubmit('EXAMINATION')} className="mt-4 w-full">Proceed to Investigations <ArrowRight className="ml-2" /></Button>
          </CardContent>
        );
      case 'INVESTIGATION':
        return (
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-lg font-semibold mb-2 flex items-center"><Microscope className="mr-2" />Order Investigations</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                  {currentCase.investigations.map(i => (
                    <Button key={i.id} variant={selectedInvestigations.includes(i.id) ? "secondary" : "outline"} onClick={() => handleSelection(i.id, 'investigation')} className="w-full justify-between text-left h-auto whitespace-normal">
                      <span>{i.test}</span><span className="text-xs font-mono">${i.cost}</span>
                    </Button>
                  ))}
                </div>
              </div>
              <div className="bg-gray-700 p-3 rounded-lg">
                <h4 className="font-bold mb-2">Test Results:</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {currentCase.investigations.filter(i => selectedInvestigations.includes(i.id)).map(i => (
                    <p key={i.id} className="text-sm"><strong>{i.test}:</strong> {i.result}</p>
                  ))}
                </div>
              </div>
            </div>
            <Button onClick={() => handleSubmit('INVESTIGATION')} className="mt-4 w-full">Proceed to Diagnosis <ArrowRight className="ml-2" /></Button>
          </CardContent>
        );
      case 'DIAGNOSIS':
        return (
          <CardContent>
            <h3 className="text-lg font-semibold mb-2">Select Diagnosis</h3>
            <div className="flex flex-col space-y-2">
              {[...currentCase.differentials, currentCase.correctDiagnosis].sort().map(d => (
                <Button key={d} variant={diagnosis === d ? "secondary" : "outline"} onClick={() => { playClick(); setDiagnosis(d); }} className="w-full justify-start text-left h-auto whitespace-normal">
                  {d}
                </Button>
              ))}
            </div>
            <Button onClick={() => handleSubmit('DIAGNOSIS')} className="mt-4 w-full" disabled={!diagnosis}>Confirm Diagnosis <ArrowRight className="ml-2" /></Button>
          </CardContent>
        );
      case 'MANAGEMENT':
        return (
          <CardContent>
            <h3 className="text-lg font-semibold mb-2 flex items-center"><Pill className="mr-2" />Select Management Plan</h3>
            <div className="space-y-2">
              {currentCase.managementPlan.map(m => (
                <Button key={m.id} variant={selectedManagement.includes(m.id) ? "secondary" : "outline"} onClick={() => handleSelection(m.id, 'management')} className="w-full justify-start text-left h-auto whitespace-normal">
                  {m.step}
                </Button>
              ))}
            </div>
            <Button onClick={() => handleSubmit('MANAGEMENT')} className="mt-4 w-full">Finalize Plan & Get Feedback <ArrowRight className="ml-2" /></Button>
          </CardContent>
        );
      case 'FEEDBACK':
        return (
          <CardContent>
            <h3 className="text-2xl font-bold text-center text-yellow-400">Case Debrief</h3>
            <div className="mt-4 space-y-3">
              <div className={diagnosis === currentCase.correctDiagnosis ? 'bg-green-900/50 p-3 rounded-lg' : 'bg-red-900/50 p-3 rounded-lg'}>
                <h4 className="font-bold flex items-center">
                  {diagnosis === currentCase.correctDiagnosis ? <CheckCircle className="mr-2 text-green-400" /> : <XCircle className="mr-2 text-red-400" />}
                  Diagnosis
                </h4>
                <p>{feedback.diagnosis}</p>
              </div>
              <div>
                <h4 className="font-bold">Management Choices</h4>
                <ul className="list-disc pl-5 mt-1">
                  {currentCase.managementPlan.map(m => {
                    const chose = selectedManagement.includes(m.id);
                    const correctChoice = m.correct;
                    if (chose && correctChoice) {
                      return <li key={m.id} className="text-green-400">{m.step} (Correctly chosen)</li>
                    }
                    if (chose && !correctChoice) {
                      return <li key={m.id} className="text-red-400">{m.step} (Incorrectly chosen)</li>
                    }
                    if (!chose && correctChoice) {
                      return <li key={m.id} className="text-yellow-400">{m.step} (Missed correct step)</li>
                    }
                    return null;
                  })}
                </ul>
              </div>
              <div className="flex space-x-4 mt-6">
                <Button 
                  onClick={() => { playClick(); setShowInfoPanel(true); }} 
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg flex items-center"
                >
                  <Info className="mr-2 h-4 w-4" />
                  Learn More About {currentCase.correctDiagnosis}
                </Button>
                <Button 
                  onClick={() => { playWhoosh(); setGamePhase('LEVEL_COMPLETE'); }} 
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg"
                >
                  Continue
                </Button>
              </div>
            </div>
          </CardContent>
        );
    }
  };

  if (gamePhase === 'LEVEL_COMPLETE') {
    return (
      <div className="p-6 bg-gray-800 rounded-lg shadow-lg max-w-4xl mx-auto text-center text-white">
        <h1 className="text-4xl font-bold mb-2 text-yellow-400">Case Complete!</h1>
        <h2 className="text-2xl mb-2 text-green-400">Diagnosis: {currentCase.correctDiagnosis}</h2>
        <p className="text-2xl mb-4">Final Score: {Math.round(score)} / {maxScore}</p>
        <Progress value={(score / maxScore) * 100} className="w-full bg-gray-700 [&>*]:bg-yellow-400 mb-6" />
        <div className="flex justify-center space-x-4 mt-6">
          {LOCUM_PRACTICE_CURRICULUM.find(c => c.level === currentLevel + 1) && (
            <Button onClick={handleNextLevel} className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-lg">
              Next Case
            </Button>
          )}
          <Button onClick={() => { playClick(); setGamePhase('INTRODUCTION'); }} className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-lg">
            Back to Menu
          </Button>
          <Button onClick={handleExit} className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-lg">
            Exit Simulator
          </Button>
        </div>
      </div>
    );
  }

  // Main game render with universal multiplayer support
  return (
    <UniversalMultiplayerWrapper
      gameTitle="LOCUM PRACTICE SIMULATOR"
      gameType={multiplayerState?.gameType || "General Practice & Clinical Medicine"}
      gameId={multiplayerState?.gameId || "locum-practice-simulator"}
      onGameStateChange={(state) => {
        console.log('Multiplayer state changed:', state);
        // Handle multiplayer game state changes
        if (state.type === 'player_action') {
          console.log('Multiplayer game state change:', state);
        }
      }}
      onPlayerAction={(action) => {
        console.log('Player action:', action);
        // Handle multiplayer player actions
        if (action.type === 'answer_selected') {
          // Sync player answers across all participants
        }
      }}
      multiplayerOptions={{
        enableVoiceChat: true,
        enableTextChat: true,
        maxPlayers: multiplayerState?.maxPlayers || 12,
        autoJoinRoom: multiplayerState?.autoJoinRoom || false
      }}
      showMultiplayerButton={true}
      className="min-h-screen"
    >
    <div className="p-4 sm:p-6 md:p-8 bg-gray-900 min-h-screen text-white flex items-center justify-center">
      <div className="w-full max-w-4xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentLevel}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="bg-gray-800 border-gray-700 shadow-2xl">
              <CardHeader className="flex flex-row justify-between items-start">
                <div className="flex items-center space-x-4">
                  <div className="flex space-x-2">
                    <Button 
                      onClick={handleExit} 
                      variant="outline" 
                      size="sm"
                      className="flex items-center space-x-1 bg-red-600 hover:bg-red-700 text-white border-red-600"
                    >
                      <Home className="h-4 w-4" />
                      <span>HOME</span>
                    </Button>
                    <Button 
                      onClick={() => { playClick(); setGamePhase('INTRODUCTION'); }} 
                      variant="outline" 
                      size="sm"
                      className="flex items-center space-x-1 bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>MENU</span>
                    </Button>
                    <Button 
                      onClick={() => { playClick(); navigate('/'); }} 
                      variant="outline" 
                      size="sm"
                      className="flex items-center space-x-1 bg-green-600 hover:bg-green-700 border-green-600 text-white"
                    >
                      <Home className="h-4 w-4" />
                      <span>HOME</span>
                    </Button>
                    <Button 
                      onClick={() => { playClick(); setShowHowToPlay(true); }} 
                      variant="outline" 
                      size="sm"
                      className="flex items-center space-x-1 bg-green-600 hover:bg-green-700 text-white border-green-600"
                    >
                      <HelpCircle className="h-4 w-4" />
                      <span>HOW TO PLAY</span>
                    </Button>
                  </div>
                  <div>
                    <CardTitle className="text-2xl text-yellow-400">{getDisplayTitle(currentCase)}</CardTitle>
                    <p className="text-gray-400">Level {currentCase.level}: {currentCase.module}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">Score: {Math.round(score)}</div>
                  <div className="flex items-center justify-end mt-1">
                    <Lightbulb className="h-4 w-4 mr-2 text-yellow-400" />
                    <p className="text-sm text-gray-300">{currentCase.infoPanel.title}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="bg-gray-900 p-4 rounded-lg mb-4">
                  <h3 className="font-bold">Patient Profile:</h3>
                  <p>{currentCase.patientProfile}</p>
                  <h3 className="font-bold mt-2">Presenting Complaint:</h3>
                  <p>{currentCase.presentingComplaint}</p>
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={inGamePhase}
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    transition={{ duration: 0.3 }}
                  >
                    {renderInGamePhase()}
                  </motion.div>
                </AnimatePresence>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* How to Play Dialog */}
      <Dialog open={showHowToPlay} onOpenChange={setShowHowToPlay}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-gray-800 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl text-yellow-400 flex items-center">
              <HelpCircle className="mr-2 h-6 w-6" />
              How to Play - Locum Practice Simulator
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <section>
              <h3 className="text-lg font-bold text-blue-400">🎯 Objective</h3>
              <p>Experience realistic clinical scenarios as a locum doctor. Make decisions, diagnose patients, and manage cases while learning from your choices.</p>
            </section>
            
            <section>
              <h3 className="text-lg font-bold text-green-400">🎮 How to Play</h3>
              <ul className="list-disc list-inside space-y-1">
                <li><strong>History Taking:</strong> Select relevant questions to ask the patient</li>
                <li><strong>Physical Examination:</strong> Choose appropriate examination techniques</li>
                <li><strong>Investigations:</strong> Order diagnostic tests (consider cost vs. benefit)</li>
                <li><strong>Diagnosis:</strong> Select the correct diagnosis from differential options</li>
                <li><strong>Management:</strong> Choose appropriate treatment and management steps</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-bold text-yellow-400">🏆 Scoring System</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-green-300">Points Gained:</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>Key history questions: +10-20 points</li>
                    <li>Important examination findings: +15-20 points</li>
                    <li>Essential investigations: +10-25 points</li>
                    <li>Correct diagnosis: +100 points</li>
                    <li>Appropriate management: +10-25 points</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-red-300">Points Lost:</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>Unnecessary questions: -2 points each</li>
                    <li>Irrelevant examinations: -2 points each</li>
                    <li>Unnecessary tests: -2 points + cost penalty</li>
                    <li>Wrong diagnosis: -50 points</li>
                    <li>Inappropriate management: -5 to -20 points</li>
                  </ul>
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-bold text-purple-400">💡 Tips for Success</h3>
              <ul className="list-disc list-inside space-y-1">
                <li>Focus on the patient's presenting complaint</li>
                <li>Consider cost-effectiveness when ordering tests</li>
                <li>Think about differential diagnoses</li>
                <li>Choose evidence-based management options</li>
                <li>Learn from the detailed information after each case</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-bold text-orange-400">🎓 Learning Features</h3>
              <ul className="list-disc list-inside space-y-1">
                <li>Detailed case debriefing after each scenario</li>
                <li>Comprehensive disease information panels</li>
                <li>Real-world clinical decision making</li>
                <li>Progressive difficulty across different medical specialties</li>
              </ul>
            </section>
          </div>
        </DialogContent>
      </Dialog>

      {/* Disease Information Panel Dialog */}
      <Dialog open={showInfoPanel} onOpenChange={setShowInfoPanel}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto bg-gray-800 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl text-yellow-400 flex items-center">
              <Info className="mr-2 h-6 w-6" />
              {currentCase?.correctDiagnosis} - Comprehensive Overview
            </DialogTitle>
          </DialogHeader>
          {currentCase && (
            <div className="space-y-6">
              <section>
                <h3 className="text-lg font-bold text-blue-400 mb-2">📖 Definition</h3>
                <p className="bg-gray-700 p-3 rounded-lg">{currentCase.detailedInfo.definition}</p>
              </section>

              <section>
                <h3 className="text-lg font-bold text-green-400 mb-2">📊 Epidemiology</h3>
                <p className="bg-gray-700 p-3 rounded-lg">{currentCase.detailedInfo.epidemiology}</p>
              </section>

              <section>
                <h3 className="text-lg font-bold text-yellow-400 mb-2">🔍 Clinical Symptoms</h3>
                <div className="bg-gray-700 p-3 rounded-lg">
                  <ul className="list-disc list-inside space-y-1">
                    {currentCase.detailedInfo.symptoms.map((symptom, index) => (
                      <li key={index}>{symptom}</li>
                    ))}
                  </ul>
                </div>
              </section>

              <section>
                <h3 className="text-lg font-bold text-purple-400 mb-2">🧪 Diagnosis</h3>
                <div className="bg-gray-700 p-3 rounded-lg">
                  <ul className="list-disc list-inside space-y-1">
                    {currentCase.detailedInfo.diagnosis.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              </section>

              <section>
                <h3 className="text-lg font-bold text-orange-400 mb-2">💊 Management</h3>
                <div className="bg-gray-700 p-3 rounded-lg">
                  <ul className="list-disc list-inside space-y-1">
                    {currentCase.detailedInfo.management.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              </section>

              <section>
                <h3 className="text-lg font-bold text-cyan-400 mb-2">🔮 Prognosis</h3>
                <p className="bg-gray-700 p-3 rounded-lg">{currentCase.detailedInfo.prognosis}</p>
              </section>

              <div className="flex justify-center space-x-4 pt-4">
                <Button 
                  onClick={() => { playClick(); setShowInfoPanel(false); }} 
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg"
                >
                  Close
                </Button>
                <Button 
                  onClick={() => { 
                    playWhoosh(); 
                    setShowInfoPanel(false); 
                    setGamePhase('LEVEL_COMPLETE'); 
                  }} 
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg"
                >
                  Continue to Results
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Multiplayer functionality now provided by UniversalMultiplayerWrapper */}
    </div>
    </UniversalMultiplayerWrapper>
  );
};

export default LocumPracticeSimulator;
