
import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft, 
  Play, 
  RotateCcw, 
  Stethoscope,
  Pill,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Award,
  Calculator,
  Microscope,
  Brain,
  FileText,
  Target,
  LogOut,
  Home,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  DollarSign,
  X,
  Zap
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import GlassmorphicCard from '../components/enhanced/GlassmorphicCard';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Patient {
  id: string;
  name: string;
  age: number;
  weight: number;
  gender: string;
  chiefComplaint: string;
  presentIllness: string;
  pastMedicalHistory: string[];
  medications: string[];
  allergies: string[];
  familyHistory: string;
  socialHistory: string;
  symptoms: string[];
  physicalExam: {
    vitals: {
      bloodPressure: string;
      heartRate: number;
      temperature: number;
      respiratoryRate: number;
      oxygenSat: number;
    };
    generalAppearance: string;
    skin: string;
    cardiovascular: string;
    respiratory: string;
    abdomen: string;
    extremities: string;
    neurological: string;
  };
  labValues: {
    pt: number;
    aptt: number;
    inr: number;
    plateletCount: number;
    hemoglobin: number;
    hematocrit: number;
    wbc: number;
    fibrinogen: number;
    dDimer: number;
    factorVIII?: number;
    factorIX?: number;
    vwf?: number;
  };
  correctDiagnosis: string;
  necessaryTests: string[];
  necessaryTreatments: string[];
  minimumRequiredBudget: number; // Precise QUID amount needed for optimal diagnosis and treatment
  difficulty: 'easy' | 'medium' | 'hard';
}

interface DiagnosticTest {
  id: string;
  name: string;
  category: 'basic' | 'specialized' | 'genetic' | 'imaging';
  cost: number;
  timeToResult: number;
  description: string;
  indication: string;
  normalRange: string;
  isNecessaryFor: string[];
}

interface Treatment {
  id: string;
  name: string;
  type: 'anticoagulant' | 'antiplatelet' | 'thrombolytic' | 'reversal' | 'blood_product' | 'hemostatic';
  mechanism: string;
  dosage: string;
  contraindications: string[];
  sideEffects: string[];
  monitoring: string[];
  cost: number;
  indication: string;
  isNecessaryFor: string[];
}

interface Diagnosis {
  id: string;
  name: string;
  category: 'bleeding_disorder' | 'thrombotic_disorder' | 'platelet_disorder' | 'acquired_disorder';
  description: string;
  keyFeatures: string[];
  diagnosticCriteria: string[];
  treatment: string[];
  isCorrectFor: string[];
}

interface GameSession {
  totalPatients: number;
  currentPatientIndex: number;
  startingBudget: number;
  remainingBudget: number;
  hintsUsed: number;
  lifelinesUsed: number;
  eliminationsUsed: { tests: number; diagnoses: number; treatments: number };
  completedCases: number;
  totalScore: number;
}

const Level4 = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [gameStarted, setGameStarted] = useState(false);
  const [level4Complete, setLevel4Complete] = useState(false);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [currentPatient, setCurrentPatient] = useState<Patient | null>(null);
  const [activePatients, setActivePatients] = useState<Patient[]>([]);
  const [selectedTests, setSelectedTests] = useState<DiagnosticTest[]>([]);
  const [testResults, setTestResults] = useState<{[key: string]: any}>({});
  const [selectedDiagnosis, setSelectedDiagnosis] = useState<Diagnosis | null>(null);
  const [selectedTreatments, setSelectedTreatments] = useState<Treatment[]>([]);
  const [revealedSections, setRevealedSections] = useState<{[key: string]: boolean}>({});
  const [eliminatedOptions, setEliminatedOptions] = useState<{
    tests: string[];
    diagnoses: string[];
    treatments: string[];
  }>({ tests: [], diagnoses: [], treatments: [] });
  
  const [gameSession, setGameSession] = useState<GameSession>({
    totalPatients: 15,
    currentPatientIndex: 0,
    startingBudget: 10000, // Calculated to accommodate all 15 cases with some buffer for suboptimal play
    remainingBudget: 10000,
    hintsUsed: 0,
    lifelinesUsed: 0,
    eliminationsUsed: { tests: 0, diagnoses: 0, treatments: 0 },
    completedCases: 0,
    totalScore: 0
  });

  useEffect(() => {
    if (gameStarted && gameSession.currentPatientIndex < activePatients.length) {
      setCurrentPatient(activePatients[gameSession.currentPatientIndex]);
    }
  }, [gameSession.currentPatientIndex, gameStarted, activePatients]);

  // Case completion feedback state
  const [showCaseCompletionDialog, setShowCaseCompletionDialog] = useState(false);
  const [caseCompletionResult, setCaseCompletionResult] = useState<{
    success: boolean;
    message: string;
    details: string;
    scoreChange: number;
    budgetUsed: number;
  } | null>(null);

  const patients: Patient[] = [
    {
      id: '1',
      name: 'Sarah Mitchell',
      age: 28,
      weight: 65,
      gender: 'Female',
      chiefComplaint: 'Easy bruising and heavy menstrual periods',
      presentIllness: 'Patient reports increasing bruising over the past 6 months, particularly after minor trauma. Heavy menstrual bleeding requiring frequent pad changes.',
      pastMedicalHistory: ['No significant past medical history'],
      medications: ['Oral contraceptive pills'],
      allergies: ['NKDA'],
      familyHistory: 'Mother had bleeding problems during childbirth',
      socialHistory: 'Non-smoker, social drinker',
      symptoms: ['Easy bruising', 'Heavy menstrual bleeding', 'Bleeding gums', 'Nosebleeds'],
      physicalExam: {
        vitals: { bloodPressure: '118/76', heartRate: 88, temperature: 36.8, respiratoryRate: 16, oxygenSat: 99 },
        generalAppearance: 'Well-appearing female in no acute distress',
        skin: 'Multiple ecchymoses on arms and legs in various stages of healing',
        cardiovascular: 'Regular rate and rhythm, no murmurs',
        respiratory: 'Clear to auscultation bilaterally',
        abdomen: 'Soft, non-tender, no organomegaly',
        extremities: 'No edema, multiple bruises noted',
        neurological: 'Alert and oriented, no focal deficits'
      },
      labValues: { pt: 12.8, aptt: 54.2, inr: 1.1, plateletCount: 245000, hemoglobin: 10.2, hematocrit: 32.1, wbc: 6800, fibrinogen: 320, dDimer: 0.3 },
      correctDiagnosis: 'von Willebrand Disease Type 1',
      necessaryTests: ['bleeding_time', 'vwf_antigen', 'factor_viii'],
      necessaryTreatments: ['ddavp'],
      minimumRequiredBudget: 700, // 150 + 250 + 300 + 200
      difficulty: 'medium'
    },
    {
      id: '2',
      name: 'Michael Chen',
      age: 12,
      weight: 45,
      gender: 'Male',
      chiefComplaint: 'Recurrent joint swelling and pain',
      presentIllness: 'Patient has history of spontaneous joint bleeds, particularly in knees and elbows. Recent episode after minor fall.',
      pastMedicalHistory: ['Hemophilia A', 'Previous joint bleeds'],
      medications: ['Factor VIII concentrate as needed'],
      allergies: ['NKDA'],
      familyHistory: 'X-linked inheritance, maternal grandfather had bleeding disorder',
      socialHistory: 'Active child, plays sports with precautions',
      symptoms: ['Joint swelling', 'Joint pain', 'Easy bruising', 'Muscle hematomas'],
      physicalExam: {
        vitals: { bloodPressure: '102/65', heartRate: 95, temperature: 36.5, respiratoryRate: 18, oxygenSat: 100 },
        generalAppearance: 'Well-developed male child in mild discomfort',
        skin: 'Multiple bruises of varying ages',
        cardiovascular: 'Regular rate and rhythm',
        respiratory: 'Clear bilaterally',
        abdomen: 'Soft, non-tender',
        extremities: 'Left knee swelling and warmth, limited range of motion',
        neurological: 'Alert and oriented'
      },
      labValues: { pt: 12.5, aptt: 85.3, inr: 1.0, plateletCount: 325000, hemoglobin: 11.8, hematocrit: 35.2, wbc: 7200, fibrinogen: 380, dDimer: 0.2, factorVIII: 2 },
      correctDiagnosis: 'Severe Hemophilia A',
      necessaryTests: ['factor_viii'],
      necessaryTreatments: ['factor_viii_concentrate'],
      minimumRequiredBudget: 650, // 300 + 350
      difficulty: 'medium'
    },
    {
      id: '3',
      name: 'Robert Johnson',
      age: 72,
      weight: 82,
      gender: 'Male',
      chiefComplaint: 'Leg swelling and shortness of breath',
      presentIllness: 'Patient presents with 3-day history of left leg swelling, pain, and warmth. Associated with new onset shortness of breath.',
      pastMedicalHistory: ['Atrial fibrillation', 'Hypertension', 'Recent hip surgery'],
      medications: ['Metformin', 'Lisinopril', 'Metoprolol'],
      allergies: ['Penicillin'],
      familyHistory: 'Father died of heart attack at age 68',
      socialHistory: 'Former smoker (quit 5 years ago), sedentary lifestyle',
      symptoms: ['Leg swelling', 'Leg pain', 'Shortness of breath', 'Chest discomfort'],
      physicalExam: {
        vitals: { bloodPressure: '142/88', heartRate: 94, temperature: 37.1, respiratoryRate: 22, oxygenSat: 92 },
        generalAppearance: 'Elderly male in mild respiratory distress',
        skin: 'No rash or petechiae',
        cardiovascular: 'Irregular rhythm, no murmurs, elevated JVP',
        respiratory: 'Decreased breath sounds at bases',
        abdomen: 'Soft, non-tender',
        extremities: 'Left calf swelling, warmth, tenderness. Positive Wells score',
        neurological: 'Alert and oriented'
      },
      labValues: { pt: 13.5, aptt: 28.2, inr: 1.2, plateletCount: 380000, hemoglobin: 13.8, hematocrit: 41.2, wbc: 11200, fibrinogen: 450, dDimer: 2.8 },
      correctDiagnosis: 'DVT with Pulmonary Embolism',
      necessaryTests: ['duplex_ultrasound', 'ct_angiogram'],
      necessaryTreatments: ['rivaroxaban'],
      minimumRequiredBudget: 950, // 300 + 500 + 150
      difficulty: 'hard'
    },
    {
      id: '4',
      name: 'Maria Rodriguez',
      age: 45,
      weight: 70,
      gender: 'Female',
      chiefComplaint: 'Bleeding from multiple sites and confusion',
      presentIllness: 'Patient developed sepsis following abdominal surgery. Now presents with bleeding from IV sites, petechiae, and altered mental status.',
      pastMedicalHistory: ['Recent abdominal surgery', 'Postoperative sepsis'],
      medications: ['Antibiotics', 'IV fluids', 'Pain medications'],
      allergies: ['NKDA'],
      familyHistory: 'Non-contributory',
      socialHistory: 'Non-smoker, occasional alcohol use',
      symptoms: ['Bleeding from puncture sites', 'Petechiae', 'Confusion', 'Oliguria'],
      physicalExam: {
        vitals: { bloodPressure: '85/50', heartRate: 125, temperature: 38.9, respiratoryRate: 28, oxygenSat: 88 },
        generalAppearance: 'Critically ill female, altered mental status',
        skin: 'Widespread petechiae and purpura, bleeding from IV sites',
        cardiovascular: 'Tachycardic, hypotensive',
        respiratory: 'Tachypneic, bilateral crackles',
        abdomen: 'Surgical incision with some oozing',
        extremities: 'Cool, mottled',
        neurological: 'Confused, oriented to person only'
      },
      labValues: { pt: 22.5, aptt: 65.8, inr: 2.8, plateletCount: 45000, hemoglobin: 7.2, hematocrit: 21.8, wbc: 18500, fibrinogen: 85, dDimer: 8.5 },
      correctDiagnosis: 'Disseminated Intravascular Coagulation (DIC)',
      necessaryTests: ['fibrin_degradation_products', 'antithrombin_iii'],
      necessaryTreatments: ['fresh_frozen_plasma', 'platelets'],
      minimumRequiredBudget: 1050, // 200 + 250 + 300 + 300
      difficulty: 'hard'
    },
    {
      id: '5',
      name: 'Emma Martinez',
      age: 8,
      weight: 28,
      gender: 'Female',
      chiefComplaint: 'Easy bruising and petechiae',
      presentIllness: 'Child developed widespread petechiae and bruising over past 2 weeks. No recent illness or medication changes.',
      pastMedicalHistory: ['Healthy child', 'Recent viral illness 3 weeks ago'],
      medications: ['None'],
      allergies: ['NKDA'],
      familyHistory: 'No autoimmune disorders in family',
      socialHistory: 'Active child, attends school regularly',
      symptoms: ['Easy bruising', 'Petechiae', 'Epistaxis', 'No fever'],
      physicalExam: {
        vitals: { bloodPressure: '95/60', heartRate: 100, temperature: 36.5, respiratoryRate: 20, oxygenSat: 100 },
        generalAppearance: 'Well-appearing child, playful',
        skin: 'Widespread petechiae and purpura, no pallor',
        cardiovascular: 'Regular rate and rhythm',
        respiratory: 'Clear bilaterally',
        abdomen: 'Soft, no splenomegaly',
        extremities: 'Multiple bruises of varying ages',
        neurological: 'Alert and oriented'
      },
      labValues: { pt: 12.0, aptt: 28.5, inr: 1.0, plateletCount: 8000, hemoglobin: 11.8, hematocrit: 35.2, wbc: 6500, fibrinogen: 320, dDimer: 0.2 },
      correctDiagnosis: 'Immune Thrombocytopenic Purpura (ITP)',
      necessaryTests: ['bleeding_time'],
      necessaryTreatments: ['prednisone'],
      minimumRequiredBudget: 200, // 150 + 50
      difficulty: 'medium'
    },
    // African Hematological Cases
    {
      id: '6',
      name: 'Kwame Asante',
      age: 16,
      weight: 52,
      gender: 'Male',
      chiefComplaint: 'Severe bone pain and fatigue',
      presentIllness: 'Patient presents with acute onset of severe bone pain in back and legs, along with fatigue and shortness of breath. History of similar episodes.',
      pastMedicalHistory: ['Known sickle cell disease', 'Previous vaso-occlusive crises'],
      medications: ['Hydroxyurea', 'Folic acid'],
      allergies: ['NKDA'],
      familyHistory: 'Both parents carriers of sickle cell trait',
      socialHistory: 'Student, lives with family in Ghana',
      symptoms: ['Severe bone pain', 'Fatigue', 'Shortness of breath', 'Jaundice'],
      physicalExam: {
        vitals: { bloodPressure: '110/70', heartRate: 110, temperature: 37.8, respiratoryRate: 24, oxygenSat: 94 },
        generalAppearance: 'Adolescent male in moderate distress due to pain',
        skin: 'Mild jaundice, no rash',
        cardiovascular: 'Tachycardic, systolic murmur',
        respiratory: 'Tachypneic, clear lung fields',
        abdomen: 'Soft, mild splenomegaly',
        extremities: 'No edema, tenderness over long bones',
        neurological: 'Alert and oriented'
      },
      labValues: { pt: 13.0, aptt: 30.0, inr: 1.1, plateletCount: 450000, hemoglobin: 7.2, hematocrit: 21.5, wbc: 12000, fibrinogen: 380, dDimer: 0.8 },
      correctDiagnosis: 'Sickle Cell Disease - Vaso-occlusive Crisis',
      necessaryTests: ['hemoglobin_electrophoresis', 'reticulocyte_count'],
      necessaryTreatments: ['hydroxyurea', 'pain_management'],
      minimumRequiredBudget: 450, // 200 + 100 + 100 + 50
      difficulty: 'medium'
    },
    {
      id: '7',
      name: 'Amina Hassan',
      age: 24,
      weight: 58,
      gender: 'Female',
      chiefComplaint: 'Severe anemia and dark urine after taking medication',
      presentIllness: 'Patient developed severe anemia, dark urine, and fatigue 2 days after taking antimalarial medication (primaquine) for malaria prophylaxis.',
      pastMedicalHistory: ['Recent malaria treatment'],
      medications: ['Primaquine (recently started)', 'Artemether-lumefantrine'],
      allergies: ['Unknown'],
      familyHistory: 'Family history of "drug sensitivity"',
      socialHistory: 'Lives in rural Sudan, works as teacher',
      symptoms: ['Severe fatigue', 'Dark urine', 'Pallor', 'Shortness of breath'],
      physicalExam: {
        vitals: { bloodPressure: '100/65', heartRate: 115, temperature: 36.9, respiratoryRate: 22, oxygenSat: 96 },
        generalAppearance: 'Young female appearing pale and fatigued',
        skin: 'Marked pallor, mild jaundice',
        cardiovascular: 'Tachycardic, flow murmur',
        respiratory: 'Tachypneic, clear bilaterally',
        abdomen: 'Soft, mild splenomegaly',
        extremities: 'No edema',
        neurological: 'Alert and oriented'
      },
      labValues: { pt: 12.5, aptt: 28.0, inr: 1.0, plateletCount: 380000, hemoglobin: 5.8, hematocrit: 17.2, wbc: 8500, fibrinogen: 350, dDimer: 0.4 },
      correctDiagnosis: 'G6PD Deficiency with Acute Hemolytic Anemia',
      necessaryTests: ['g6pd_assay', 'reticulocyte_count'],
      necessaryTreatments: ['supportive_care', 'avoid_oxidants'],
      minimumRequiredBudget: 350, // 180 + 100 + 50 + 20
       difficulty: 'medium'
     },
     {
       id: '8',
       name: 'Fatima Diallo',
       age: 32,
       weight: 62,
       gender: 'Female',
       chiefComplaint: 'Severe anemia and recurrent infections',
       presentIllness: 'Patient presents with progressive fatigue, recurrent bacterial infections, and severe anemia. HIV-positive for 5 years, recently started on antiretroviral therapy.',
       pastMedicalHistory: ['HIV infection', 'Recurrent pneumonia', 'Oral thrush'],
       medications: ['Efavirenz', 'Tenofovir', 'Emtricitabine', 'Cotrimoxazole'],
       allergies: ['NKDA'],
       familyHistory: 'Non-contributory',
       socialHistory: 'Lives in Mali, married with 2 children',
       symptoms: ['Severe fatigue', 'Recurrent infections', 'Weight loss', 'Night sweats'],
       physicalExam: {
         vitals: { bloodPressure: '105/68', heartRate: 105, temperature: 37.2, respiratoryRate: 20, oxygenSat: 98 },
         generalAppearance: 'Thin female appearing chronically ill',
         skin: 'Pallor, no rash',
         cardiovascular: 'Tachycardic, no murmurs',
         respiratory: 'Clear bilaterally',
         abdomen: 'Soft, mild hepatosplenomegaly',
         extremities: 'No edema',
         neurological: 'Alert and oriented'
       },
       labValues: { pt: 13.5, aptt: 32.0, inr: 1.2, plateletCount: 85000, hemoglobin: 6.8, hematocrit: 20.4, wbc: 2800, fibrinogen: 280, dDimer: 0.6 },
       correctDiagnosis: 'HIV-Associated Pancytopenia',
       necessaryTests: ['bone_marrow_biopsy', 'cd4_count'],
       necessaryTreatments: ['art_optimization', 'supportive_care'],
       minimumRequiredBudget: 650, // 400 + 150 + 80 + 20
       difficulty: 'hard'
     },
     {
       id: '9',
       name: 'Joseph Mwangi',
       age: 28,
       weight: 68,
       gender: 'Male',
       chiefComplaint: 'Fever, severe anemia, and splenomegaly',
       presentIllness: 'Patient presents with 2-week history of high fever, severe anemia, and abdominal fullness. Lives in malaria-endemic area of Kenya.',
       pastMedicalHistory: ['Recurrent malaria episodes'],
       medications: ['Artemether-lumefantrine (completed course)'],
       allergies: ['NKDA'],
       familyHistory: 'Family history of anemia',
       socialHistory: 'Farmer in rural Kenya, no bed net use',
       symptoms: ['High fever', 'Severe fatigue', 'Abdominal fullness', 'Dark urine'],
       physicalExam: {
         vitals: { bloodPressure: '95/60', heartRate: 120, temperature: 39.2, respiratoryRate: 24, oxygenSat: 95 },
         generalAppearance: 'Young male appearing acutely ill',
         skin: 'Marked pallor, mild jaundice',
         cardiovascular: 'Tachycardic, flow murmur',
         respiratory: 'Tachypneic, clear',
         abdomen: 'Massive splenomegaly, mild hepatomegaly',
         extremities: 'No edema',
         neurological: 'Alert but lethargic'
       },
       labValues: { pt: 14.0, aptt: 35.0, inr: 1.3, plateletCount: 65000, hemoglobin: 4.2, hematocrit: 12.6, wbc: 3200, fibrinogen: 200, dDimer: 1.2 },
       correctDiagnosis: 'Severe Malaria with Hemolytic Anemia',
       necessaryTests: ['malaria_smear', 'reticulocyte_count'],
       necessaryTreatments: ['artesunate', 'blood_transfusion'],
       minimumRequiredBudget: 550, // 120 + 100 + 180 + 150
        difficulty: 'hard'
      },
      {
        id: '10',
        name: 'Aisha Okonkwo',
        age: 19,
        weight: 55,
        gender: 'Female',
        chiefComplaint: 'Fatigue and pale appearance since childhood',
        presentIllness: 'Patient has lifelong history of fatigue and pale appearance. Recently worsened with increased weakness and shortness of breath.',
        pastMedicalHistory: ['Chronic anemia since childhood', 'Multiple blood transfusions'],
        medications: ['Folic acid', 'Iron supplements'],
        allergies: ['NKDA'],
        familyHistory: 'Parents from Mediterranean region, family history of anemia',
        socialHistory: 'University student in Nigeria',
        symptoms: ['Chronic fatigue', 'Pallor', 'Shortness of breath', 'Growth retardation'],
        physicalExam: {
          vitals: { bloodPressure: '100/65', heartRate: 110, temperature: 36.8, respiratoryRate: 22, oxygenSat: 97 },
          generalAppearance: 'Young female with short stature and pallor',
          skin: 'Marked pallor, no jaundice',
          cardiovascular: 'Tachycardic, systolic murmur',
          respiratory: 'Tachypneic, clear',
          abdomen: 'Mild splenomegaly',
          extremities: 'No edema',
          neurological: 'Alert and oriented'
        },
        labValues: { pt: 12.8, aptt: 29.0, inr: 1.1, plateletCount: 520000, hemoglobin: 6.5, hematocrit: 19.5, wbc: 8500, fibrinogen: 380, dDimer: 0.3 },
        correctDiagnosis: 'Beta Thalassemia Major',
        necessaryTests: ['hemoglobin_electrophoresis', 'iron_studies'],
        necessaryTreatments: ['blood_transfusion', 'iron_chelation'],
        minimumRequiredBudget: 650, // 200 + 150 + 150 + 150
        difficulty: 'hard'
      },
      {
        id: '11',
        name: 'Sekou Traore',
        age: 35,
        weight: 72,
        gender: 'Male',
        chiefComplaint: 'Easy bruising and bleeding gums',
        presentIllness: 'Patient developed easy bruising and bleeding gums over past month. Recently diagnosed with HIV and started on antiretroviral therapy.',
        pastMedicalHistory: ['Recently diagnosed HIV infection'],
        medications: ['Efavirenz', 'Tenofovir', 'Emtricitabine'],
        allergies: ['NKDA'],
        familyHistory: 'Non-contributory',
        socialHistory: 'Lives in Burkina Faso, truck driver',
        symptoms: ['Easy bruising', 'Bleeding gums', 'Fatigue', 'Weight loss'],
        physicalExam: {
          vitals: { bloodPressure: '115/75', heartRate: 95, temperature: 36.9, respiratoryRate: 18, oxygenSat: 99 },
          generalAppearance: 'Middle-aged male appearing well',
          skin: 'Multiple petechiae and ecchymoses',
          cardiovascular: 'Regular rate and rhythm',
          respiratory: 'Clear bilaterally',
          abdomen: 'Soft, no organomegaly',
          extremities: 'No edema',
          neurological: 'Alert and oriented'
        },
        labValues: { pt: 13.2, aptt: 31.0, inr: 1.1, plateletCount: 45000, hemoglobin: 11.2, hematocrit: 33.6, wbc: 4200, fibrinogen: 320, dDimer: 0.4 },
        correctDiagnosis: 'HIV-Associated Thrombocytopenia',
        necessaryTests: ['cd4_count', 'hiv_viral_load'],
        necessaryTreatments: ['art_optimization', 'platelet_support'],
        minimumRequiredBudget: 450, // 150 + 100 + 120 + 80
         difficulty: 'medium'
       },
       {
         id: '12',
         name: 'Mariam Kone',
         age: 42,
         weight: 58,
         gender: 'Female',
         chiefComplaint: 'Severe fatigue and frequent infections',
         presentIllness: 'Patient presents with 3-month history of progressive fatigue, recurrent infections, and weight loss. Recently moved from rural Mali.',
         pastMedicalHistory: ['Chronic malnutrition', 'Recurrent malaria'],
         medications: ['Multivitamins', 'Iron supplements'],
         allergies: ['NKDA'],
         familyHistory: 'Family history of anemia',
         socialHistory: 'Subsistence farmer, limited access to healthcare',
         symptoms: ['Severe fatigue', 'Recurrent infections', 'Weight loss', 'Shortness of breath'],
         physicalExam: {
           vitals: { bloodPressure: '90/55', heartRate: 115, temperature: 37.5, respiratoryRate: 24, oxygenSat: 96 },
           generalAppearance: 'Middle-aged female appearing chronically ill',
           skin: 'Marked pallor, no rash',
           cardiovascular: 'Tachycardic, flow murmur',
           respiratory: 'Tachypneic, clear',
           abdomen: 'Mild hepatosplenomegaly',
           extremities: 'No edema',
           neurological: 'Alert but lethargic'
         },
         labValues: { pt: 14.5, aptt: 38.0, inr: 1.4, plateletCount: 95000, hemoglobin: 4.8, hematocrit: 14.4, wbc: 2500, fibrinogen: 180, dDimer: 0.8 },
         correctDiagnosis: 'Severe Iron Deficiency Anemia with Pancytopenia',
         necessaryTests: ['iron_studies', 'bone_marrow_biopsy'],
         necessaryTreatments: ['iron_therapy', 'nutritional_support'],
         minimumRequiredBudget: 700, // 150 + 400 + 100 + 50
         difficulty: 'hard'
       },
       {
         id: '13',
         name: 'Kofi Mensah',
         age: 26,
         weight: 65,
         gender: 'Male',
         chiefComplaint: 'Recurrent leg ulcers and bone pain',
         presentIllness: 'Patient has history of recurrent painful leg ulcers and bone pain episodes. Known sickle cell disease with poor compliance to hydroxyurea.',
         pastMedicalHistory: ['Sickle cell disease', 'Chronic leg ulcers', 'Previous stroke'],
         medications: ['Hydroxyurea (irregular compliance)', 'Folic acid'],
         allergies: ['NKDA'],
         familyHistory: 'Both parents carriers of sickle cell trait',
         socialHistory: 'Lives in Ghana, works as mechanic',
         symptoms: ['Chronic leg ulcers', 'Bone pain', 'Fatigue', 'Shortness of breath'],
         physicalExam: {
           vitals: { bloodPressure: '125/80', heartRate: 100, temperature: 36.7, respiratoryRate: 20, oxygenSat: 96 },
           generalAppearance: 'Young male with chronic illness appearance',
           skin: 'Multiple chronic ulcers on lower legs',
           cardiovascular: 'Regular rate, systolic murmur',
           respiratory: 'Clear bilaterally',
           abdomen: 'Mild splenomegaly',
           extremities: 'Chronic ulcers on both lower legs',
           neurological: 'Alert, mild left-sided weakness'
         },
         labValues: { pt: 13.8, aptt: 32.0, inr: 1.2, plateletCount: 380000, hemoglobin: 8.1, hematocrit: 24.3, wbc: 11500, fibrinogen: 420, dDimer: 1.1 },
         correctDiagnosis: 'Sickle Cell Disease with Chronic Complications',
         necessaryTests: ['hemoglobin_electrophoresis', 'transcranial_doppler'],
         necessaryTreatments: ['hydroxyurea', 'wound_care'],
         minimumRequiredBudget: 500, // 200 + 180 + 100 + 20
          difficulty: 'medium'
        },
        {
          id: '14',
          name: 'Zara Abdullahi',
          age: 29,
          weight: 52,
          gender: 'Female',
          chiefComplaint: 'Severe anemia during pregnancy',
          presentIllness: 'Pregnant woman at 28 weeks gestation presents with severe anemia, fatigue, and shortness of breath. Lives in rural Nigeria with limited prenatal care.',
          pastMedicalHistory: ['Previous pregnancy with anemia', 'Malaria episodes'],
          medications: ['Prenatal vitamins', 'Iron supplements'],
          allergies: ['NKDA'],
          familyHistory: 'Family history of anemia',
          socialHistory: 'Pregnant, lives in rural Nigeria, limited healthcare access',
          symptoms: ['Severe fatigue', 'Shortness of breath', 'Dizziness', 'Palpitations'],
          physicalExam: {
            vitals: { bloodPressure: '105/70', heartRate: 125, temperature: 36.8, respiratoryRate: 26, oxygenSat: 95 },
            generalAppearance: 'Pregnant female appearing pale and fatigued',
            skin: 'Marked pallor, no jaundice',
            cardiovascular: 'Tachycardic, systolic murmur',
            respiratory: 'Tachypneic, clear',
            abdomen: 'Gravid uterus, appropriate for gestational age',
            extremities: 'Mild edema',
            neurological: 'Alert and oriented'
          },
          labValues: { pt: 13.2, aptt: 30.0, inr: 1.1, plateletCount: 180000, hemoglobin: 5.2, hematocrit: 15.6, wbc: 7800, fibrinogen: 450, dDimer: 0.9 },
          correctDiagnosis: 'Severe Iron Deficiency Anemia in Pregnancy',
          necessaryTests: ['iron_studies', 'folate_level'],
          necessaryTreatments: ['iv_iron', 'folic_acid'],
          minimumRequiredBudget: 400, // 150 + 120 + 80 + 50
          difficulty: 'medium'
        },
        {
          id: '15',
          name: 'Ousmane Diarra',
          age: 45,
          weight: 70,
          gender: 'Male',
          chiefComplaint: 'Chronic fatigue and recurrent bleeding',
          presentIllness: 'Patient presents with 6-month history of progressive fatigue, easy bruising, and recurrent nosebleeds. Works as miner in Democratic Republic of Congo.',
          pastMedicalHistory: ['Occupational dust exposure', 'Chronic cough'],
          medications: ['Cough suppressants'],
          allergies: ['NKDA'],
          familyHistory: 'Non-contributory',
          socialHistory: 'Miner, heavy alcohol use, smoker',
          symptoms: ['Chronic fatigue', 'Easy bruising', 'Nosebleeds', 'Weight loss'],
          physicalExam: {
            vitals: { bloodPressure: '120/80', heartRate: 105, temperature: 37.1, respiratoryRate: 22, oxygenSat: 94 },
            generalAppearance: 'Middle-aged male appearing chronically ill',
            skin: 'Pallor, multiple petechiae and ecchymoses',
            cardiovascular: 'Tachycardic, no murmurs',
            respiratory: 'Decreased breath sounds bilaterally',
            abdomen: 'Mild hepatosplenomegaly',
            extremities: 'No edema',
            neurological: 'Alert and oriented'
          },
          labValues: { pt: 16.5, aptt: 42.0, inr: 1.6, plateletCount: 35000, hemoglobin: 6.8, hematocrit: 20.4, wbc: 2200, fibrinogen: 150, dDimer: 1.5 },
          correctDiagnosis: 'Occupational Exposure-Related Pancytopenia',
          necessaryTests: ['bone_marrow_biopsy', 'heavy_metals'],
          necessaryTreatments: ['supportive_care', 'chelation_therapy'],
          minimumRequiredBudget: 800, // 400 + 200 + 150 + 50
          difficulty: 'hard'
        }
      ];
    
       // Memoized data arrays for performance optimization
      const availableTests: DiagnosticTest[] = useMemo(() => [
    {
      id: 'bleeding_time',
      name: 'Bleeding Time',
      category: 'basic',
      cost: 150,
      timeToResult: 30,
      description: 'Measures primary hemostasis and platelet function',
      indication: 'Suspected platelet dysfunction or von Willebrand disease',
      normalRange: '2-7 minutes',
      isNecessaryFor: ['1', '5']
    },
    {
      id: 'factor_viii',
      name: 'Factor VIII Activity',
      category: 'specialized',
      cost: 300,
      timeToResult: 120,
      description: 'Measures Factor VIII clotting activity',
      indication: 'Suspected Hemophilia A or von Willebrand disease',
      normalRange: '50-150%',
      isNecessaryFor: ['1', '2']
    },
    {
      id: 'vwf_antigen',
      name: 'von Willebrand Factor Antigen',
      category: 'specialized',
      cost: 250,
      timeToResult: 180,
      description: 'Quantitative measurement of vWF protein',
      indication: 'Suspected von Willebrand disease',
      normalRange: '60-140%',
      isNecessaryFor: ['1']
    },
    {
      id: 'duplex_ultrasound',
      name: 'Venous Duplex Ultrasound',
      category: 'imaging',
      cost: 400,
      timeToResult: 60,
      description: 'Non-invasive imaging to detect deep vein thrombosis',
      indication: 'Suspected DVT',
      normalRange: 'No evidence of thrombosis',
      isNecessaryFor: ['3']
    },
    {
      id: 'ct_angiogram',
      name: 'CT Pulmonary Angiogram',
      category: 'imaging',
      cost: 800,
      timeToResult: 90,
      description: 'Imaging to detect pulmonary embolism',
      indication: 'Suspected pulmonary embolism',
      normalRange: 'No filling defects',
      isNecessaryFor: ['3']
    },
    {
      id: 'fibrin_degradation_products',
      name: 'Fibrin Degradation Products',
      category: 'specialized',
      cost: 200,
      timeToResult: 45,
      description: 'Measures breakdown products of fibrin',
      indication: 'Suspected DIC or excessive fibrinolysis',
      normalRange: '<10 mg/L',
      isNecessaryFor: ['4']
    },
    {
      id: 'antithrombin_iii',
      name: 'Antithrombin III',
      category: 'specialized',
      cost: 180,
      timeToResult: 120,
      description: 'Natural anticoagulant protein',
      indication: 'Thrombophilia screening or DIC',
      normalRange: '80-120%',
      isNecessaryFor: ['4']
    },
    // Unnecessary tests to create challenge
    {
      id: 'protein_c',
      name: 'Protein C Activity',
      category: 'specialized',
      cost: 200,
      timeToResult: 120,
      description: 'Natural anticoagulant assessment',
      indication: 'Thrombophilia screening',
      normalRange: '70-130%',
      isNecessaryFor: []
    },
    {
      id: 'lupus_anticoagulant',
      name: 'Lupus Anticoagulant',
      category: 'specialized',
      cost: 180,
      timeToResult: 180,
      description: 'Antiphospholipid syndrome screening',
      indication: 'Recurrent thrombosis',
      normalRange: 'Negative',
      isNecessaryFor: []
    },
    // New tests for African hematological cases
    {
      id: 'hemoglobin_electrophoresis',
      name: 'Hemoglobin Electrophoresis',
      category: 'specialized',
      cost: 200,
      timeToResult: 120,
      description: 'Identifies abnormal hemoglobin variants',
      indication: 'Suspected hemoglobinopathy, sickle cell disease, thalassemia',
      normalRange: 'HbA >95%, HbA2 <3.5%, HbF <2%',
      isNecessaryFor: ['6', '9', '12']
    },
    {
      id: 'g6pd_assay',
      name: 'G6PD Enzyme Assay',
      category: 'specialized',
      cost: 150,
      timeToResult: 90,
      description: 'Measures glucose-6-phosphate dehydrogenase activity',
      indication: 'Suspected G6PD deficiency, hemolytic anemia',
      normalRange: '7.0-20.5 U/g Hb',
      isNecessaryFor: ['7']
    },
    {
      id: 'bone_marrow_biopsy',
      name: 'Bone Marrow Biopsy',
      category: 'specialized',
      cost: 800,
      timeToResult: 240,
      description: 'Histological examination of bone marrow',
      indication: 'Pancytopenia, suspected hematological malignancy',
      normalRange: 'Normal cellularity and morphology',
      isNecessaryFor: ['8', '11', '14']
    },
    {
      id: 'cd4_count',
      name: 'CD4+ T Cell Count',
      category: 'specialized',
      cost: 100,
      timeToResult: 60,
      description: 'Measures CD4+ T lymphocyte count',
      indication: 'HIV monitoring, immunodeficiency assessment',
      normalRange: '500-1600 cells/μL',
      isNecessaryFor: ['8', '10']
    },
    {
      id: 'malaria_smear',
      name: 'Malaria Blood Smear',
      category: 'basic',
      cost: 50,
      timeToResult: 30,
      description: 'Microscopic examination for malaria parasites',
      indication: 'Suspected malaria, fever in endemic areas',
      normalRange: 'No parasites seen',
      isNecessaryFor: ['9']
    },
    {
      id: 'iron_studies',
      name: 'Iron Studies Panel',
      category: 'basic',
      cost: 120,
      timeToResult: 60,
      description: 'Serum iron, TIBC, transferrin saturation, ferritin',
      indication: 'Iron deficiency anemia, iron overload',
      normalRange: 'Iron 60-170 μg/dL, TIBC 250-450 μg/dL, Ferritin 15-150 ng/mL',
      isNecessaryFor: ['10', '11', '13']
    },
    {
      id: 'reticulocyte_count',
      name: 'Reticulocyte Count',
      category: 'basic',
      cost: 80,
      timeToResult: 45,
      description: 'Measures immature red blood cells',
      indication: 'Anemia evaluation, bone marrow function',
      normalRange: '0.5-2.5% of RBCs',
      isNecessaryFor: ['6', '7', '9']
    },
    {
      id: 'transcranial_doppler',
      name: 'Transcranial Doppler Ultrasound',
      category: 'imaging',
      cost: 300,
      timeToResult: 60,
      description: 'Assesses cerebral blood flow velocity',
      indication: 'Stroke risk in sickle cell disease',
      normalRange: 'Mean velocity <170 cm/s',
      isNecessaryFor: ['12']
    },
    {
      id: 'folate_level',
      name: 'Serum Folate Level',
      category: 'basic',
      cost: 60,
      timeToResult: 60,
      description: 'Measures folate (vitamin B9) levels',
      indication: 'Megaloblastic anemia, nutritional deficiency',
      normalRange: '2.7-17.0 ng/mL',
      isNecessaryFor: ['13']
    },
    {
      id: 'heavy_metals',
      name: 'Heavy Metals Panel',
      category: 'specialized',
      cost: 250,
      timeToResult: 180,
      description: 'Screens for toxic metal exposure',
      indication: 'Suspected occupational or environmental exposure',
      normalRange: 'Lead <10 μg/dL, Mercury <10 μg/L',
      isNecessaryFor: ['14']
    },
    {
      id: 'hiv_viral_load',
      name: 'HIV Viral Load',
      category: 'specialized',
      cost: 200,
      timeToResult: 120,
      description: 'Quantifies HIV RNA copies in blood',
      indication: 'HIV monitoring, treatment response',
      normalRange: 'Undetectable (<50 copies/mL)',
      isNecessaryFor: ['10']
    }
  ], []);

  const availableTreatments: Treatment[] = useMemo(() => [
    {
      id: 'ddavp',
      name: 'DDAVP (Desmopressin)',
      type: 'hemostatic',
      mechanism: 'Releases vWF and Factor VIII from storage sites',
      dosage: '0.3 mcg/kg IV or 300 mcg intranasal',
      contraindications: ['Type 2B vWD', 'Severe cardiovascular disease', 'Hyponatremia'],
      sideEffects: ['Hyponatremia', 'Headache', 'Facial flushing'],
      monitoring: ['Sodium levels', 'Fluid balance', 'Bleeding assessment'],
      cost: 200,
      indication: 'Mild bleeding disorders, vWD Type 1',
      isNecessaryFor: ['1']
    },
    {
      id: 'factor_viii_concentrate',
      name: 'Factor VIII Concentrate',
      type: 'blood_product',
      mechanism: 'Direct factor replacement',
      dosage: '25-50 units/kg for bleeding episodes',
      contraindications: ['Known inhibitors (relative)'],
      sideEffects: ['Allergic reactions', 'Inhibitor development', 'Thrombosis'],
      monitoring: ['Factor VIII levels', 'Inhibitor screen', 'Clinical response'],
      cost: 800,
      indication: 'Hemophilia A, severe bleeding',
      isNecessaryFor: ['2']
    },
    {
      id: 'rivaroxaban',
      name: 'Rivaroxaban',
      type: 'anticoagulant',
      mechanism: 'Direct Factor Xa inhibitor',
      dosage: '15mg BID x 21 days, then 20mg daily',
      contraindications: ['Active bleeding', 'Severe renal impairment', 'Pregnancy'],
      sideEffects: ['Bleeding', 'GI upset', 'Fatigue'],
      monitoring: ['CBC', 'Renal function', 'Bleeding assessment'],
      cost: 400,
      indication: 'DVT/PE treatment and prevention',
      isNecessaryFor: ['3']
    },
    {
      id: 'fresh_frozen_plasma',
      name: 'Fresh Frozen Plasma',
      type: 'blood_product',
      mechanism: 'Replaces coagulation factors',
      dosage: '10-15 mL/kg',
      contraindications: ['Volume overload', 'IgA deficiency'],
      sideEffects: ['Transfusion reactions', 'Volume overload', 'Infection risk'],
      monitoring: ['Coagulation studies', 'Vital signs', 'Transfusion reactions'],
      cost: 500,
      indication: 'Multiple factor deficiencies, DIC',
      isNecessaryFor: ['4']
    },
    {
      id: 'platelets',
      name: 'Platelet Transfusion',
      type: 'blood_product',
      mechanism: 'Replaces platelets for hemostasis',
      dosage: '1 unit per 10kg body weight',
      contraindications: ['TTP', 'HIT', 'Unnecessary transfusion'],
      sideEffects: ['Transfusion reactions', 'Alloimmunization', 'Infection risk'],
      monitoring: ['Platelet count', 'Bleeding assessment', 'Transfusion reactions'],
      cost: 600,
      indication: 'Severe thrombocytopenia with bleeding',
      isNecessaryFor: ['4']
    },
    {
      id: 'prednisone',
      name: 'Prednisone',
      type: 'hemostatic',
      mechanism: 'Immunosuppression for ITP',
      dosage: '1mg/kg/day for children, 1mg/kg/day for adults',
      contraindications: ['Active infection', 'Live vaccines'],
      sideEffects: ['Hyperglycemia', 'Hypertension', 'Growth suppression'],
      monitoring: ['Platelet count', 'Blood glucose', 'Blood pressure'],
      cost: 50,
      indication: 'Immune thrombocytopenic purpura',
      isNecessaryFor: ['5']
    },
    // Unnecessary treatments
    {
      id: 'warfarin',
      name: 'Warfarin',
      type: 'anticoagulant',
      mechanism: 'Vitamin K antagonist',
      dosage: '2-10mg daily based on INR',
      contraindications: ['Pregnancy', 'Active bleeding'],
      sideEffects: ['Bleeding', 'Skin necrosis', 'Teratogenicity'],
      monitoring: ['INR', 'PT', 'Bleeding assessment'],
      cost: 30,
      indication: 'Long-term anticoagulation',
      isNecessaryFor: []
    },
    // New treatments for African hematological cases
    {
      id: 'hydroxyurea',
      name: 'Hydroxyurea',
      type: 'hemostatic',
      mechanism: 'Increases fetal hemoglobin production, reduces sickling',
      dosage: '15-35 mg/kg/day orally',
      contraindications: ['Pregnancy', 'Severe renal/hepatic impairment'],
      sideEffects: ['Myelosuppression', 'GI upset', 'Skin hyperpigmentation'],
      monitoring: ['CBC', 'HbF levels', 'Renal/hepatic function'],
      cost: 100,
      indication: 'Sickle cell disease prevention',
      isNecessaryFor: ['6', '12']
    },
    {
      id: 'pain_management',
      name: 'Pain Management Protocol',
      type: 'hemostatic',
      mechanism: 'Multimodal analgesia for vaso-occlusive crisis',
      dosage: 'Morphine 0.1-0.15 mg/kg IV q2-4h PRN',
      contraindications: ['Respiratory depression', 'Severe hepatic impairment'],
      sideEffects: ['Sedation', 'Constipation', 'Respiratory depression'],
      monitoring: ['Pain scores', 'Respiratory rate', 'Sedation level'],
      cost: 150,
      indication: 'Sickle cell vaso-occlusive crisis',
      isNecessaryFor: ['6']
    },
    {
      id: 'supportive_care',
      name: 'Supportive Care',
      type: 'hemostatic',
      mechanism: 'Hydration, monitoring, symptomatic treatment',
      dosage: 'IV fluids, monitoring, symptomatic management',
      contraindications: ['Volume overload'],
      sideEffects: ['Fluid overload', 'Electrolyte imbalance'],
      monitoring: ['Vital signs', 'Fluid balance', 'Electrolytes'],
      cost: 100,
      indication: 'General supportive management',
      isNecessaryFor: ['7', '8', '14']
    },
    {
      id: 'avoid_oxidants',
      name: 'Oxidant Avoidance',
      type: 'hemostatic',
      mechanism: 'Prevent further hemolysis by avoiding triggers',
      dosage: 'Education and medication review',
      contraindications: ['None'],
      sideEffects: ['None'],
      monitoring: ['Hemolysis markers', 'Clinical symptoms'],
      cost: 50,
      indication: 'G6PD deficiency management',
      isNecessaryFor: ['7']
    },
    {
      id: 'art_optimization',
      name: 'Antiretroviral Therapy Optimization',
      type: 'hemostatic',
      mechanism: 'Optimize HIV treatment to improve immune function',
      dosage: 'Individualized ART regimen',
      contraindications: ['Drug interactions', 'Organ dysfunction'],
      sideEffects: ['GI upset', 'Metabolic changes', 'Drug interactions'],
      monitoring: ['Viral load', 'CD4 count', 'Drug levels'],
      cost: 300,
      indication: 'HIV-associated cytopenias',
      isNecessaryFor: ['8', '10']
    },
    {
      id: 'artesunate',
      name: 'Artesunate',
      type: 'hemostatic',
      mechanism: 'Antimalarial treatment for severe malaria',
      dosage: '2.4 mg/kg IV at 0, 12, 24h then daily',
      contraindications: ['Known hypersensitivity'],
      sideEffects: ['Delayed hemolysis', 'GI upset', 'Dizziness'],
      monitoring: ['Parasitemia', 'Hemoglobin', 'Clinical response'],
      cost: 200,
      indication: 'Severe malaria treatment',
      isNecessaryFor: ['9']
    },
    {
      id: 'blood_transfusion',
      name: 'Blood Transfusion',
      type: 'blood_product',
      mechanism: 'Replace red blood cells and improve oxygen delivery',
      dosage: '10-15 mL/kg packed RBCs',
      contraindications: ['Volume overload', 'Religious objections'],
      sideEffects: ['Transfusion reactions', 'Iron overload', 'Infections'],
      monitoring: ['Hemoglobin', 'Vital signs', 'Transfusion reactions'],
      cost: 400,
      indication: 'Severe anemia, acute blood loss',
      isNecessaryFor: ['9', '10']
    },
    {
      id: 'iron_chelation',
      name: 'Iron Chelation Therapy',
      type: 'hemostatic',
      mechanism: 'Remove excess iron from repeated transfusions',
      dosage: 'Deferasirox 20-40 mg/kg/day orally',
      contraindications: ['Severe renal/hepatic impairment'],
      sideEffects: ['GI upset', 'Renal dysfunction', 'Hearing loss'],
      monitoring: ['Serum ferritin', 'Renal/hepatic function', 'Audiometry'],
      cost: 300,
      indication: 'Transfusion-related iron overload',
      isNecessaryFor: ['10']
    },
    {
      id: 'wound_care',
      name: 'Wound Care Management',
      type: 'hemostatic',
      mechanism: 'Promote healing of chronic leg ulcers',
      dosage: 'Daily dressing changes, debridement PRN',
      contraindications: ['Active infection without antibiotics'],
      sideEffects: ['Pain during dressing changes'],
      monitoring: ['Wound healing', 'Signs of infection'],
      cost: 100,
      indication: 'Chronic leg ulcers in sickle cell disease',
      isNecessaryFor: ['12']
    },
    {
      id: 'iv_iron',
      name: 'Intravenous Iron',
      type: 'hemostatic',
      mechanism: 'Rapid iron repletion for severe deficiency',
      dosage: 'Iron sucrose 200mg IV 2-3 times weekly',
      contraindications: ['Iron overload', 'Active infection'],
      sideEffects: ['Infusion reactions', 'Hypotension', 'Nausea'],
      monitoring: ['Iron studies', 'Hemoglobin', 'Vital signs'],
      cost: 200,
      indication: 'Severe iron deficiency anemia',
      isNecessaryFor: ['13']
    },
    {
      id: 'folic_acid',
      name: 'Folic Acid Supplementation',
      type: 'hemostatic',
      mechanism: 'Correct folate deficiency, support RBC production',
      dosage: '5mg daily orally',
      contraindications: ['B12 deficiency (relative)'],
      sideEffects: ['GI upset (rare)'],
      monitoring: ['Folate levels', 'Hemoglobin', 'MCV'],
      cost: 20,
      indication: 'Folate deficiency anemia',
      isNecessaryFor: ['13']
    },
    {
      id: 'chelation_therapy',
      name: 'Heavy Metal Chelation',
      type: 'hemostatic',
      mechanism: 'Remove toxic metals from circulation',
      dosage: 'EDTA or DMSA based on metal type',
      contraindications: ['Severe renal impairment'],
      sideEffects: ['Renal toxicity', 'Electrolyte imbalance'],
      monitoring: ['Metal levels', 'Renal function', 'Electrolytes'],
      cost: 400,
      indication: 'Heavy metal poisoning',
      isNecessaryFor: ['14']
    }
  ], []);

  const availableDiagnoses: Diagnosis[] = useMemo(() => [
    {
      id: 'vwd_type1',
      name: 'von Willebrand Disease Type 1',
      category: 'bleeding_disorder',
      description: 'Mild bleeding disorder due to quantitative vWF deficiency',
      keyFeatures: ['Mucocutaneous bleeding', 'Family history', 'Prolonged aPTT', 'Low vWF levels'],
      diagnosticCriteria: ['vWF antigen <50%', 'vWF activity <50%', 'Bleeding symptoms'],
      treatment: ['DDAVP', 'Tranexamic acid', 'vWF concentrates'],
      isCorrectFor: ['1']
    },
    {
      id: 'hemophilia_a',
      name: 'Hemophilia A',
      category: 'bleeding_disorder',
      description: 'X-linked bleeding disorder due to Factor VIII deficiency',
      keyFeatures: ['Joint bleeding', 'Muscle hematomas', 'Prolonged aPTT', 'Family history'],
      diagnosticCriteria: ['Factor VIII <50%', 'Prolonged aPTT', 'Normal PT and platelets'],
      treatment: ['Factor VIII concentrates', 'DDAVP', 'Antifibrinolytics'],
      isCorrectFor: ['2']
    },
    {
      id: 'dic',
      name: 'Disseminated Intravascular Coagulation',
      category: 'acquired_disorder',
      description: 'Systemic activation of coagulation with consumption of factors',
      keyFeatures: ['Bleeding and thrombosis', 'Low platelets', 'Low fibrinogen', 'High D-dimer'],
      diagnosticCriteria: ['Low platelets', 'Prolonged PT/aPTT', 'Low fibrinogen', 'High D-dimer'],
      treatment: ['Treat underlying cause', 'Fresh frozen plasma', 'Platelets', 'Supportive care'],
      isCorrectFor: ['4']
    },
    {
      id: 'itp',
      name: 'Immune Thrombocytopenic Purpura',
      category: 'platelet_disorder',
      description: 'Autoimmune destruction of platelets',
      keyFeatures: ['Isolated thrombocytopenia', 'Mucocutaneous bleeding', 'Normal bone marrow'],
      diagnosticCriteria: ['Platelet count <100,000', 'Normal PT/aPTT', 'Exclusion of other causes'],
      treatment: ['Corticosteroids', 'IVIG', 'Platelet transfusion if bleeding'],
      isCorrectFor: ['5']
    },
    {
      id: 'dvt_pe',
      name: 'Deep Vein Thrombosis with Pulmonary Embolism',
      category: 'thrombotic_disorder',
      description: 'Venous thromboembolism with pulmonary complications',
      keyFeatures: ['Leg swelling', 'Shortness of breath', 'Elevated D-dimer', 'Imaging confirmation'],
      diagnosticCriteria: ['Duplex ultrasound positive', 'CT angiogram positive', 'Clinical probability'],
      treatment: ['Anticoagulation', 'Thrombolysis', 'Supportive care'],
      isCorrectFor: ['3']
    },
    // African Hematological Diagnoses
    {
      id: 'sickle_cell_voc',
      name: 'Sickle Cell Disease - Vaso-occlusive Crisis',
      category: 'acquired_disorder',
      description: 'Acute painful crisis due to sickling of red blood cells',
      keyFeatures: ['Severe bone pain', 'Anemia', 'Jaundice', 'Family history'],
      diagnosticCriteria: ['Hemoglobin electrophoresis', 'Sickle cell test', 'Clinical presentation'],
      treatment: ['Pain management', 'Hydroxyurea', 'Hydration', 'Oxygen'],
      isCorrectFor: ['6']
    },
    {
      id: 'g6pd_deficiency',
      name: 'G6PD Deficiency with Acute Hemolytic Anemia',
      category: 'acquired_disorder',
      description: 'Enzyme deficiency causing hemolysis after oxidant exposure',
      keyFeatures: ['Acute hemolysis', 'Dark urine', 'Jaundice', 'Oxidant trigger'],
      diagnosticCriteria: ['G6PD enzyme assay', 'Hemolysis markers', 'Trigger identification'],
      treatment: ['Oxidant avoidance', 'Supportive care', 'Transfusion if severe'],
      isCorrectFor: ['7']
    },
    {
      id: 'hiv_pancytopenia',
      name: 'HIV-Associated Pancytopenia',
      category: 'acquired_disorder',
      description: 'Bone marrow suppression due to HIV infection',
      keyFeatures: ['Low blood counts', 'Opportunistic infections', 'HIV positive'],
      diagnosticCriteria: ['CD4 count', 'Bone marrow biopsy', 'HIV viral load'],
      treatment: ['Antiretroviral therapy', 'Supportive care', 'Growth factors'],
      isCorrectFor: ['8']
    },
    {
      id: 'severe_malaria',
      name: 'Severe Malaria with Hemolytic Anemia',
      category: 'acquired_disorder',
      description: 'Life-threatening malaria with severe anemia',
      keyFeatures: ['High fever', 'Severe anemia', 'Parasitemia', 'Organ dysfunction'],
      diagnosticCriteria: ['Malaria smear', 'Rapid diagnostic test', 'Clinical severity'],
      treatment: ['Artesunate', 'Blood transfusion', 'Supportive care'],
      isCorrectFor: ['9']
    },
    {
      id: 'beta_thalassemia',
      name: 'Beta Thalassemia Major',
      category: 'bleeding_disorder',
      description: 'Severe inherited anemia requiring regular transfusions',
      keyFeatures: ['Severe anemia', 'Growth retardation', 'Splenomegaly', 'Family history'],
      diagnosticCriteria: ['Hemoglobin electrophoresis', 'Genetic testing', 'Clinical presentation'],
      treatment: ['Blood transfusion', 'Iron chelation', 'Supportive care'],
      isCorrectFor: ['10']
    },
    {
      id: 'hiv_thrombocytopenia',
      name: 'HIV-Associated Thrombocytopenia',
      category: 'platelet_disorder',
      description: 'Low platelet count associated with HIV infection',
      keyFeatures: ['Thrombocytopenia', 'Bleeding tendency', 'HIV positive'],
      diagnosticCriteria: ['Platelet count', 'CD4 count', 'HIV viral load'],
      treatment: ['ART optimization', 'Platelet support', 'Steroids if needed'],
      isCorrectFor: ['11']
    },
    {
      id: 'iron_deficiency_pancytopenia',
      name: 'Severe Iron Deficiency Anemia with Pancytopenia',
      category: 'acquired_disorder',
      description: 'Severe iron deficiency causing multiple cytopenias',
      keyFeatures: ['Severe anemia', 'Low iron studies', 'Fatigue', 'Infections'],
      diagnosticCriteria: ['Iron studies', 'Bone marrow biopsy', 'Clinical presentation'],
      treatment: ['Iron supplementation', 'Nutritional support', 'Treat underlying cause'],
      isCorrectFor: ['12']
    },
    {
      id: 'sickle_cell_chronic',
      name: 'Sickle Cell Disease with Chronic Complications',
      category: 'acquired_disorder',
      description: 'Chronic complications of sickle cell disease',
      keyFeatures: ['Chronic pain', 'Leg ulcers', 'Organ damage', 'Anemia'],
      diagnosticCriteria: ['Hemoglobin electrophoresis', 'Imaging studies', 'Clinical assessment'],
      treatment: ['Hydroxyurea', 'Wound care', 'Pain management', 'Supportive care'],
      isCorrectFor: ['13']
    },
    {
      id: 'iron_deficiency_pregnancy',
      name: 'Severe Iron Deficiency Anemia in Pregnancy',
      category: 'acquired_disorder',
      description: 'Severe anemia during pregnancy due to iron deficiency',
      keyFeatures: ['Severe anemia', 'Pregnancy', 'Fatigue', 'Low iron studies'],
      diagnosticCriteria: ['Iron studies', 'Hemoglobin level', 'Pregnancy confirmation'],
      treatment: ['IV iron', 'Folic acid', 'Nutritional counseling'],
      isCorrectFor: ['14']
    },
    {
      id: 'occupational_pancytopenia',
      name: 'Occupational Exposure-Related Pancytopenia',
      category: 'acquired_disorder',
      description: 'Bone marrow suppression due to toxic exposure',
      keyFeatures: ['Pancytopenia', 'Occupational exposure', 'Bone marrow suppression'],
      diagnosticCriteria: ['Heavy metal levels', 'Bone marrow biopsy', 'Exposure history'],
      treatment: ['Chelation therapy', 'Remove exposure', 'Supportive care'],
      isCorrectFor: ['15']
    },
    // Wrong diagnoses
    {
      id: 'antiphospholipid_syndrome',
      name: 'Antiphospholipid Syndrome',
      category: 'thrombotic_disorder',
      description: 'Autoimmune disorder causing thrombosis',
      keyFeatures: ['Recurrent thrombosis', 'Pregnancy complications', 'Positive antibodies'],
      diagnosticCriteria: ['Clinical criteria', 'Laboratory criteria', 'Positive antibodies'],
      treatment: ['Anticoagulation', 'Low-dose aspirin'],
      isCorrectFor: []
    }
  ], []);

  // Memoized filtered data for performance
  const filteredTests = useMemo(() => 
    availableTests.filter(test => !eliminatedOptions.tests.includes(test.id)),
    [availableTests, eliminatedOptions.tests]
  );

  const filteredDiagnoses = useMemo(() => 
    availableDiagnoses.filter(diagnosis => !eliminatedOptions.diagnoses.includes(diagnosis.id)),
    [availableDiagnoses, eliminatedOptions.diagnoses]
  );

  const filteredTreatments = useMemo(() => 
    availableTreatments.filter(treatment => !eliminatedOptions.treatments.includes(treatment.id)),
    [availableTreatments, eliminatedOptions.treatments]
  );

  // Memoized calculations
  const totalTestCost = useMemo(() => 
    selectedTests.reduce((total, test) => total + test.cost, 0),
    [selectedTests]
  );

  const totalTreatmentCost = useMemo(() => 
    selectedTreatments.reduce((total, treatment) => total + treatment.cost, 0),
    [selectedTreatments]
  );

  const startGame = () => {
    const shuffled = [...patients].sort(() => Math.random() - 0.5).slice(0, 5);
    setActivePatients(shuffled);
    setGameStarted(true);
    setCurrentPatient(shuffled[0]);
    setGameSession(prev => ({ ...prev, currentPatientIndex: 0, totalPatients: 5 }));
    toast({
      title: "🩺 Financial Logic Challenge Started!",
      description: `You have ${gameSession.startingBudget} QUID to diagnose and treat 5 patients. Spend wisely!`,
    });
  };

  const useHint = () => {
    if (gameSession.hintsUsed >= 1) {
      toast({
        title: "Hint Already Used! 💡",
        description: "You can only use one hint per game session.",
        variant: "destructive",
      });
      return;
    }

    if (!currentPatient) return;

    const necessaryTest = availableTests.find(test => 
      currentPatient.necessaryTests.includes(test.id) && 
      !selectedTests.some(t => t.id === test.id)
    );

    if (necessaryTest) {
      toast({
        title: "💡 Hint Used!",
        description: `Consider ordering: ${necessaryTest.name} - ${necessaryTest.indication}`,
      });
    } else {
      toast({
        title: "💡 Hint Used!",
        description: `You've ordered the necessary tests. Focus on the correct diagnosis: ${currentPatient.correctDiagnosis}`,
      });
    }

    setGameSession(prev => ({ ...prev, hintsUsed: prev.hintsUsed + 1 }));
  };

  const useLifeline = () => {
    if (gameSession.lifelinesUsed >= 1) {
      toast({
        title: "Lifeline Already Used! 💰",
        description: "You can only use one lifeline per game session.",
        variant: "destructive",
      });
      return;
    }

    setGameSession(prev => ({ 
      ...prev, 
      lifelinesUsed: prev.lifelinesUsed + 1,
      remainingBudget: prev.remainingBudget + 500
    }));

    toast({
      title: "💰 Lifeline Used!",
      description: "You received 500 QUID emergency funding!",
    });
  };

  const eliminateWrongOption = (type: 'tests' | 'diagnoses' | 'treatments') => {
    if (gameSession.eliminationsUsed[type] >= 1) {
      toast({
        title: "Elimination Already Used! ❌",
        description: `You can only eliminate one wrong ${type.slice(0, -1)} per game session.`,
        variant: "destructive",
      });
      return;
    }

    if (!currentPatient) return;

    let wrongOptions: string[] = [];
    
    if (type === 'tests') {
      wrongOptions = availableTests
        .filter(test => !currentPatient.necessaryTests.includes(test.id))
        .map(test => test.id);
    } else if (type === 'diagnoses') {
      wrongOptions = availableDiagnoses
        .filter(diagnosis => !diagnosis.isCorrectFor.includes(currentPatient.id))
        .map(diagnosis => diagnosis.id);
    } else if (type === 'treatments') {
      wrongOptions = availableTreatments
        .filter(treatment => !currentPatient.necessaryTreatments.includes(treatment.id))
        .map(treatment => treatment.id);
    }

    if (wrongOptions.length > 0) {
      const randomWrongOption = wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
      setEliminatedOptions(prev => ({
        ...prev,
        [type]: [...prev[type], randomWrongOption]
      }));

      setGameSession(prev => ({
        ...prev,
        eliminationsUsed: {
          ...prev.eliminationsUsed,
          [type]: prev.eliminationsUsed[type] + 1
        }
      }));

      toast({
        title: "❌ Wrong Option Eliminated!",
        description: `One incorrect ${type.slice(0, -1)} has been eliminated.`,
      });
    }
  };

  const orderTest = useCallback((test: DiagnosticTest) => {
    if (gameSession.remainingBudget < test.cost) {
      toast({
        title: "Insufficient Funds! 💰",
        description: `You need ${test.cost} QUID but only have ${gameSession.remainingBudget} QUID.`,
        variant: "destructive",
      });
      return;
    }

    if (selectedTests.find(t => t.id === test.id)) {
      toast({
        title: "Test Already Ordered",
        description: `${test.name} has already been ordered.`,
        variant: "destructive",
      });
      return;
    }

    const newSelectedTests = [...selectedTests, test];
    setSelectedTests(newSelectedTests);
    setGameSession(prev => ({ 
      ...prev, 
      remainingBudget: prev.remainingBudget - test.cost,
      totalScore: currentPatient?.necessaryTests.includes(test.id) ? 
        prev.totalScore + 100 : prev.totalScore - 50
    }));
    
    const isNecessary = currentPatient?.necessaryTests.includes(test.id);
    toast({
      title: isNecessary ? "Correct Test Ordered! ✅" : "Unnecessary Test! ⚠️",
      description: `${test.name} ordered. Cost: ${test.cost} QUID. ${isNecessary ? '+100 points' : '-50 points'}`,
      variant: isNecessary ? "default" : "destructive"
    });

    setTimeout(() => {
      const result = generateTestResults(test, currentPatient);
      setTestResults(prev => ({ ...prev, [test.id]: result }));
      toast({
        title: "Results Available! 📊",
        description: `${test.name} results are ready for interpretation.`,
      });
      
      // Check if all necessary tests have been ordered for auto-progression
      if (currentPatient) {
        const necessaryTestsOrdered = currentPatient.necessaryTests.every(testId => 
          newSelectedTests.some(selectedTest => selectedTest.id === testId)
        );
        
        if (necessaryTestsOrdered && isNecessary) {
          setTimeout(() => {
            setRevealedSections(prev => ({ ...prev, diagnosis: true, treatment: true }));
            toast({
              title: "All Required Tests Complete! 🎯",
              description: "Moving to diagnosis and treatment options...",
            });
          }, 1000);
        }
      }
    }, test.timeToResult * 10);
  }, [gameSession.remainingBudget, selectedTests, currentPatient, toast]);

  const generateTestResults = (test: DiagnosticTest, patient: Patient | null) => {
    if (!patient) return null;

    const resultsByPatient: { [key: string]: { [key: string]: string } } = {
      '1': {
        'bleeding_time': '12 minutes (prolonged)',
        'vwf_antigen': '28% (low)',
        'factor_viii': '45% (low)'
      },
      '2': {
        'factor_viii': '2% (critically low)',
        'bleeding_time': '4 minutes (normal)'
      },
      '3': {
        'duplex_ultrasound': 'Extensive DVT in left femoral and popliteal veins',
        'ct_angiogram': 'Bilateral subsegmental pulmonary emboli'
      },
      '4': {
        'fibrin_degradation_products': '45 mg/L (critically high)',
        'antithrombin_iii': '35% (low)'
      },
      '5': {
        'bleeding_time': '15 minutes (prolonged)'
      }
    };

    return resultsByPatient[patient.id]?.[test.id] || 'Normal';
  };

  const selectDiagnosis = useCallback((diagnosis: Diagnosis) => {
    if (!currentPatient) return;
    
    setSelectedDiagnosis(diagnosis);
    const isCorrect = diagnosis.isCorrectFor.includes(currentPatient.id);
    
    setGameSession(prev => ({ 
      ...prev, 
      totalScore: isCorrect ? prev.totalScore + 200 : prev.totalScore - 100
    }));
    
    toast({
      title: isCorrect ? "Correct Diagnosis! 🎯" : "Incorrect Diagnosis! ❌",
      description: `${diagnosis.name} selected. ${isCorrect ? '+200 points' : '-100 points'}`,
      variant: isCorrect ? "default" : "destructive"
    });
  }, [currentPatient, toast]);

  const calculateMinimumCostForPatient = useCallback((patient: Patient) => {
    const necessaryTestsCost = patient.necessaryTests.reduce((total, testId) => {
      const test = availableTests.find(t => t.id === testId);
      return total + (test?.cost || 0);
    }, 0);
    
    const necessaryTreatmentsCost = patient.necessaryTreatments.reduce((total, treatmentId) => {
      const treatment = availableTreatments.find(t => t.id === treatmentId);
      return total + (treatment?.cost || 0);
    }, 0);
    
    return necessaryTestsCost + necessaryTreatmentsCost;
  }, [availableTests, availableTreatments]);

  const evaluateCaseCompletion = useCallback(() => {
    if (!currentPatient || !selectedDiagnosis) return null;

    // Check if diagnosis is correct
    const diagnosisCorrect = selectedDiagnosis.isCorrectFor.includes(currentPatient.id);
    
    // Check if all necessary tests were ordered
    const necessaryTestsOrdered = currentPatient.necessaryTests.every(testId => 
      selectedTests.some(test => test.id === testId)
    );
    
    // Check if all necessary treatments were selected
    const necessaryTreatmentsSelected = currentPatient.necessaryTreatments.every(treatmentId => 
      selectedTreatments.some(treatment => treatment.id === treatmentId)
    );
    
    // Calculate unnecessary tests and treatments
    const unnecessaryTests = selectedTests.filter(test => 
      !currentPatient.necessaryTests.includes(test.id)
    );
    const unnecessaryTreatments = selectedTreatments.filter(treatment => 
      !currentPatient.necessaryTreatments.includes(treatment.id)
    );
    
    // Calculate budget used for this case
    const testsSpent = selectedTests.reduce((total, test) => total + test.cost, 0);
    const treatmentsSpent = selectedTreatments.reduce((total, treatment) => total + treatment.cost, 0);
    const budgetUsed = testsSpent + treatmentsSpent;
    
    // Calculate optimal cost
    const optimalCost = calculateMinimumCostForPatient(currentPatient);
    const efficiency = optimalCost > 0 ? (optimalCost / budgetUsed) * 100 : 100;
    
    // Determine overall success
    const caseSuccess = diagnosisCorrect && necessaryTestsOrdered && necessaryTreatmentsSelected;
    
    // Calculate score change
    let scoreChange = 0;
    if (diagnosisCorrect) scoreChange += 300;
    if (necessaryTestsOrdered) scoreChange += 200;
    if (necessaryTreatmentsSelected) scoreChange += 200;
    if (efficiency >= 90) scoreChange += 100; // Efficiency bonus
    
    // Penalties
    scoreChange -= unnecessaryTests.length * 50;
    scoreChange -= unnecessaryTreatments.length * 75;
    
    // Generate feedback message
    let message = "";
    let details = "";
    
    if (caseSuccess) {
      message = "🎉 Excellent Work! Case Completed Successfully!";
      details = `Perfect diagnosis and treatment plan! You correctly identified ${currentPatient.correctDiagnosis} and provided optimal care.`;
      if (efficiency >= 90) {
        details += " Outstanding cost efficiency!";
      }
    } else {
      message = "⚠️ Case Completed - Areas for Improvement";
      const issues = [];
      if (!diagnosisCorrect) issues.push("incorrect diagnosis");
      if (!necessaryTestsOrdered) issues.push("missing required tests");
      if (!necessaryTreatmentsSelected) issues.push("incomplete treatment plan");
      details = `Issues identified: ${issues.join(", ")}. The correct diagnosis was ${currentPatient.correctDiagnosis}.`;
    }
    
    if (unnecessaryTests.length > 0 || unnecessaryTreatments.length > 0) {
      details += ` Consider cost optimization - ${unnecessaryTests.length} unnecessary tests and ${unnecessaryTreatments.length} unnecessary treatments were selected.`;
    }
    
    return {
      success: caseSuccess,
      message,
      details,
      scoreChange,
      budgetUsed,
      efficiency: Math.round(efficiency),
      diagnosisCorrect,
      necessaryTestsOrdered,
      necessaryTreatmentsSelected
    };
  }, [currentPatient, selectedDiagnosis, selectedTests, selectedTreatments, calculateMinimumCostForPatient]);

  const autoProgressToNextCase = useCallback(() => {
    // Evaluate current case completion first
    const caseEvaluation = evaluateCaseCompletion();
    
    if (caseEvaluation) {
      // Update score based on case performance
      setGameSession(prev => ({
        ...prev,
        totalScore: prev.totalScore + caseEvaluation.scoreChange
      }));
      
      // Show case completion feedback
      setCaseCompletionResult({
        success: caseEvaluation.success,
        message: caseEvaluation.message,
        details: caseEvaluation.details,
        scoreChange: caseEvaluation.scoreChange,
        budgetUsed: caseEvaluation.budgetUsed
      });
      setShowCaseCompletionDialog(true);
      return; // Stop here to show feedback dialog
    }
    
    // This function will be called again from the dialog to actually progress
    proceedToNextCase();
  }, [evaluateCaseCompletion]);
  
  const proceedToNextCase = useCallback(() => {
    const nextIndex = gameSession.currentPatientIndex + 1;
    
    if (nextIndex >= activePatients.length) {
      // Game completed
      setLevel4Complete(true);
      setShowCompletionDialog(true);
      return;
    }

    // Check if budget is insufficient for next case
    const nextPatient = activePatients[nextIndex];
    const estimatedCostForNextCase = calculateMinimumCostForPatient(nextPatient);
    
    if (gameSession.remainingBudget < estimatedCostForNextCase) {
      toast({
        title: "Insufficient Budget! 💰",
        description: `Need ${estimatedCostForNextCase} QUID for next case, but only ${gameSession.remainingBudget} QUID remaining. Game Over!`,
        variant: "destructive",
      });
      setLevel4Complete(true);
      setShowCompletionDialog(true);
      return;
    }

    // Progress to next case
    setGameSession(prev => ({
      ...prev,
      currentPatientIndex: nextIndex,
      completedCases: prev.completedCases + 1
    }));
    
    // Reset selections for new patient
    setSelectedTests([]);
    setSelectedDiagnosis(null);
    setSelectedTreatments([]);
    setShowPatientDetails(false);
    setShowLabResults(false);
    setShowDiagnosisOptions(false);
    setShowTreatmentOptions(false);
    setRevealedSections({});
    setEliminatedOptions({ tests: [], diagnoses: [], treatments: [] });
    
    // Set new patient
    setCurrentPatient(activePatients[nextIndex]);
    
    toast({
      title: "New Patient! 👩‍⚕️",
      description: `Case ${nextIndex + 1} of ${activePatients.length}. Budget: ${gameSession.remainingBudget} QUID`,
    });
  }, [gameSession, activePatients, calculateMinimumCostForPatient, toast]);

  const selectTreatment = useCallback((treatment: Treatment) => {
    if (!currentPatient) return;

    if (gameSession.remainingBudget < treatment.cost) {
      toast({
        title: "Insufficient Funds! 💰",
        description: `You need ${treatment.cost} QUID but only have ${gameSession.remainingBudget} QUID.`,
        variant: "destructive",
      });
      return;
    }

    if (selectedTreatments.find(t => t.id === treatment.id)) {
      toast({
        title: "Treatment Already Selected",
        description: `${treatment.name} has already been added to treatment plan.`,
        variant: "destructive",
      });
      return;
    }

    const newSelectedTreatments = [...selectedTreatments, treatment];
    setSelectedTreatments(newSelectedTreatments);
    const isNecessary = currentPatient.necessaryTreatments.includes(treatment.id);
    
    setGameSession(prev => ({ 
      ...prev, 
      remainingBudget: prev.remainingBudget - treatment.cost,
      totalScore: isNecessary ? prev.totalScore + 150 : prev.totalScore - 75
    }));
    
    toast({
      title: isNecessary ? "Correct Treatment! 💊" : "Unnecessary Treatment! ⚠️",
      description: `${treatment.name} selected. Cost: ${treatment.cost} QUID. ${isNecessary ? '+150 points' : '-75 points'}`,
      variant: isNecessary ? "default" : "destructive"
    });

    // Check if all necessary treatments have been selected for auto-progression
    const necessaryTreatmentsSelected = currentPatient.necessaryTreatments.every(treatmentId => 
      newSelectedTreatments.some(selectedTreatment => selectedTreatment.id === treatmentId)
    );
    
    // Also check if diagnosis has been made
    const diagnosisMade = selectedDiagnosis !== null;
    
    if (necessaryTreatmentsSelected && isNecessary && diagnosisMade) {
      setTimeout(() => {
        toast({
          title: "Treatment Complete! 🏥",
          description: "Patient case ready for evaluation. Proceeding to case review...",
        });
        
        setTimeout(() => {
          autoProgressToNextCase();
        }, 2000);
      }, 1000);
    }
  }, [currentPatient, gameSession.remainingBudget, selectedTreatments, toast, autoProgressToNextCase]);

  const skipToNextCase = useCallback(() => {
    if (!currentPatient) return;

    // Deduct the full minimum required budget as penalty for skipping
    const skipPenalty = currentPatient.minimumRequiredBudget;
    
    setGameSession(prev => ({
      ...prev,
      remainingBudget: Math.max(0, prev.remainingBudget - skipPenalty),
      totalScore: prev.totalScore - 100 // Additional score penalty for skipping
    }));

    toast({
      title: "Case Skipped! ⏭️",
      description: `Penalty: ${skipPenalty} QUID deducted and -100 points for skipping case.`,
      variant: "destructive",
    });
    
    const nextIndex = gameSession.currentPatientIndex + 1;
    
    if (nextIndex >= activePatients.length) {
      // Game completed
      setLevel4Complete(true);
      setShowCompletionDialog(true);
      return;
    }

    // Check if budget is insufficient for next case
    const nextPatient = activePatients[nextIndex];
    const estimatedCostForNextCase = calculateMinimumCostForPatient(nextPatient);
    
    if ((gameSession.remainingBudget - skipPenalty) < estimatedCostForNextCase) {
      toast({
        title: "Insufficient Budget! 💰",
        description: `Need ${estimatedCostForNextCase} QUID for next case, but only ${gameSession.remainingBudget - skipPenalty} QUID remaining. Game Over!`,
        variant: "destructive",
      });
      setLevel4Complete(true);
      setShowCompletionDialog(true);
      return;
    }

    // Progress to next case directly without evaluation
    setGameSession(prev => ({
      ...prev,
      currentPatientIndex: nextIndex,
      completedCases: prev.completedCases + 1,
      remainingBudget: Math.max(0, prev.remainingBudget - skipPenalty)
    }));
    
    // Reset selections for new patient
    setSelectedTests([]);
    setSelectedDiagnosis(null);
    setSelectedTreatments([]);
    setShowPatientDetails(false);
    setShowLabResults(false);
    setShowDiagnosisOptions(false);
    setShowTreatmentOptions(false);
    setRevealedSections({});
    setEliminatedOptions({ tests: [], diagnoses: [], treatments: [] });
    
    // Set new patient
    setCurrentPatient(activePatients[nextIndex]);
    
    toast({
      title: "New Patient! 👩‍⚕️",
      description: `Case ${nextIndex + 1} of ${activePatients.length}. Budget: ${Math.max(0, gameSession.remainingBudget - skipPenalty)} QUID`,
    });
  }, [gameSession, activePatients, calculateMinimumCostForPatient, currentPatient, toast]);

  const nextCase = () => {
    skipToNextCase();
  };
  
  const completeCurrentCase = () => {
    if (!selectedDiagnosis) {
      toast({
        title: "Diagnosis Required! 🩺",
        description: "Please select a diagnosis before completing the case.",
        variant: "destructive",
      });
      return;
    }
    
    if (selectedTreatments.length === 0) {
      toast({
        title: "Treatment Required! 💊",
        description: "Please select at least one treatment before completing the case.",
        variant: "destructive",
      });
      return;
    }
    
    autoProgressToNextCase();
  };
  
  const handleCaseCompletionDialogClose = () => {
    setShowCaseCompletionDialog(false);
    setCaseCompletionResult(null);
    proceedToNextCase();
  };

  const toggleSection = (section: string) => {
    setRevealedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const resetLevel = () => {
    setGameStarted(false);
    setLevel4Complete(false);
    setShowCompletionDialog(false);
    setCurrentPatient(null);
    setSelectedTests([]);
    setTestResults({});
    setSelectedDiagnosis(null);
    setSelectedTreatments([]);
    setRevealedSections({});
    setEliminatedOptions({ tests: [], diagnoses: [], treatments: [] });
    setGameSession({
      totalPatients: 15,
      currentPatientIndex: 0,
      startingBudget: 10000,
      remainingBudget: 10000,
      hintsUsed: 0,
      lifelinesUsed: 0,
      eliminationsUsed: { tests: 0, diagnoses: 0, treatments: 0 },
      completedCases: 0,
      totalScore: 0
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-green-900 p-4 pb-20">
      <div className="container mx-auto">
        <Link to="/" className="inline-flex items-center mb-4 text-blue-300 hover:text-blue-100">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Home
        </Link>

        {/* Header */}
        <GlassmorphicCard intensity="heavy" color="purple" className="p-6 mb-6">
          <div className="flex flex-col lg:flex-row items-center justify-between text-white gap-4">
            <div className="text-center lg:text-left">
              <h1 className="text-3xl lg:text-4xl font-bold mb-2 bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                Level 4: Diagnosis & Treatment Tactician: Financial Logic Challenge
              </h1>
              <p className="text-purple-200 text-base lg:text-lg">Master resource management in medical diagnosis & Treatment</p>
            </div>
            <div className="flex items-center space-x-4 lg:space-x-8">
              <div className="text-center">
                <div className="text-2xl lg:text-3xl font-bold text-yellow-400">{gameSession.totalScore}</div>
                <div className="text-sm text-gray-300">Score</div>
              </div>
              <div className="text-center">
                <div className="text-2xl lg:text-3xl font-bold text-green-400">{gameSession.remainingBudget}</div>
                <div className="text-sm text-gray-300">QUID</div>
              </div>
              <div className="text-center">
                <div className="text-2xl lg:text-3xl font-bold text-blue-400">
                  {gameSession.currentPatientIndex + 1}/{gameSession.totalPatients}
                </div>
                <div className="text-sm text-gray-300">Cases</div>
              </div>
            </div>
          </div>
        </GlassmorphicCard>

        {!gameStarted ? (
          <div className="text-center">
            <GlassmorphicCard intensity="medium" className="p-12">
              <Calculator className="h-24 w-24 text-purple-400 mx-auto mb-6" />
              <h2 className="text-3xl font-bold text-white mb-4">Diagnosis & Treatment Tactician: Financial Logic Challenge</h2>
              <p className="text-white/70 mb-8 text-lg">
                You have exactly 3500 QUID to diagnose and treat 5 patients. Choose wisely - unnecessary tests and treatments will drain your budget!
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-blue-500/20 p-4 rounded-lg backdrop-blur-sm">
                  <Lightbulb className="h-8 w-8 text-yellow-400 mx-auto mb-2" />
                  <h3 className="text-white font-bold">Hint</h3>
                  <p className="text-white/70 text-sm">Get a clue about necessary tests (1x per game)</p>
                </div>
                <div className="bg-green-500/20 p-4 rounded-lg backdrop-blur-sm">
                  <DollarSign className="h-8 w-8 text-green-400 mx-auto mb-2" />
                  <h3 className="text-white font-bold">Lifeline</h3>
                  <p className="text-white/70 text-sm">Emergency 500 QUID funding (1x per game)</p>
                </div>
                <div className="bg-red-500/20 p-4 rounded-lg backdrop-blur-sm">
                  <X className="h-8 w-8 text-red-400 mx-auto mb-2" />
                  <h3 className="text-white font-bold">Eliminate</h3>
                  <p className="text-white/70 text-sm">Remove wrong options (1x per category)</p>
                </div>
              </div>
              <Button onClick={startGame} size="lg" className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 py-4 text-lg transform hover:scale-105 transition-all duration-200">
                <Play className="h-6 w-6 mr-3" />
                Start Challenge
              </Button>
            </GlassmorphicCard>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Game Controls */}
            <div className="flex flex-wrap gap-4 justify-center">
              <Button 
                onClick={useHint}
                disabled={gameSession.hintsUsed >= 1}
                className="bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 transform hover:scale-105 transition-all duration-200"
              >
                <Lightbulb className="h-4 w-4 mr-2" />
                Hint ({1 - gameSession.hintsUsed} left)
              </Button>
              
              <Button 
                onClick={useLifeline}
                disabled={gameSession.lifelinesUsed >= 1}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 transform hover:scale-105 transition-all duration-200"
              >
                <Zap className="h-4 w-4 mr-2" />
                Lifeline 500 QUID ({1 - gameSession.lifelinesUsed} left)
              </Button>
              
              <Button 
                onClick={() => eliminateWrongOption('tests')}
                disabled={gameSession.eliminationsUsed.tests >= 1}
                className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 transform hover:scale-105 transition-all duration-200"
              >
                <X className="h-4 w-4 mr-2" />
                Eliminate Test ({1 - gameSession.eliminationsUsed.tests} left)
              </Button>
              
              <Button 
                onClick={() => eliminateWrongOption('diagnoses')}
                disabled={gameSession.eliminationsUsed.diagnoses >= 1}
                className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 transform hover:scale-105 transition-all duration-200"
              >
                <X className="h-4 w-4 mr-2" />
                Eliminate Diagnosis ({1 - gameSession.eliminationsUsed.diagnoses} left)
              </Button>
              
              <Button 
                onClick={() => eliminateWrongOption('treatments')}
                disabled={gameSession.eliminationsUsed.treatments >= 1}
                className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 transform hover:scale-105 transition-all duration-200"
              >
                <X className="h-4 w-4 mr-2" />
                Eliminate Treatment ({1 - gameSession.eliminationsUsed.treatments} left)
              </Button>
            </div>

            {/* Control Buttons */}
            <div className="flex flex-wrap gap-4 justify-center">
              <Button 
                onClick={() => setShowExitDialog(true)}
                className="bg-red-600 hover:bg-red-700 transform hover:scale-105 transition-all duration-200"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Exit Game
              </Button>
              
              <Button 
                onClick={completeCurrentCase}
                className={`transform hover:scale-105 transition-all duration-200 ${
                  selectedDiagnosis && selectedTreatments.length > 0
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-gray-600 cursor-not-allowed'
                }`}
                disabled={!selectedDiagnosis || selectedTreatments.length === 0}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Complete Case
              </Button>
              
              <Button 
                 onClick={skipToNextCase}
                 className="bg-blue-600 hover:bg-blue-700 transform hover:scale-105 transition-all duration-200"
               >
                 <FileText className="h-4 w-4 mr-2" />
                 Skip to Next Case
               </Button>
            </div>

            {currentPatient && (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Patient Information */}
                <GlassmorphicCard intensity="medium" color="blue" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-2xl font-bold text-white">
                      Patient: {currentPatient.name}
                    </h3>
                    <Badge 
                      className={`${
                        currentPatient.difficulty === 'easy' ? 'bg-green-600' :
                        currentPatient.difficulty === 'medium' ? 'bg-yellow-600' :
                        'bg-red-600'
                      }`}
                    >
                      {currentPatient.difficulty.toUpperCase()}
                    </Badge>
                  </div>
                  
                  <div className="space-y-4 text-white">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p><strong>Age:</strong> {currentPatient.age} years</p>
                        <p><strong>Gender:</strong> {currentPatient.gender}</p>
                        <p><strong>Weight:</strong> {currentPatient.weight} kg</p>
                      </div>
                      <div>
                        <p><strong>BP:</strong> {currentPatient.physicalExam.vitals.bloodPressure}</p>
                        <p><strong>HR:</strong> {currentPatient.physicalExam.vitals.heartRate} bpm</p>
                        <p><strong>O2Sat:</strong> {currentPatient.physicalExam.vitals.oxygenSat}%</p>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-bold text-blue-300 mb-2">Chief Complaint</h4>
                      <p className="text-white/80">{currentPatient.chiefComplaint}</p>
                    </div>
                    
                    <div>
                      <h4 className="font-bold text-green-300 mb-2">Present Illness</h4>
                      <p className="text-white/80 text-sm">{currentPatient.presentIllness}</p>
                    </div>
                    
                    <div>
                      <h4 className="font-bold text-yellow-300 mb-2">Laboratory Values</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <p>PT: {currentPatient.labValues.pt}s</p>
                        <p>aPTT: {currentPatient.labValues.aptt}s</p>
                        <p>INR: {currentPatient.labValues.inr}</p>
                        <p>Platelets: {currentPatient.labValues.plateletCount.toLocaleString()}</p>
                        <p>Hgb: {currentPatient.labValues.hemoglobin} g/dL</p>
                        <p>D-dimer: {currentPatient.labValues.dDimer} mg/L</p>
                      </div>
                    </div>
                  </div>
                </GlassmorphicCard>

                {/* Interactive Sections */}
                <div className="space-y-4">
                  {/* Diagnostic Tests */}
                  <GlassmorphicCard intensity="medium" color="green" className="p-4">
                    <Button
                      onClick={() => toggleSection('tests')}
                      className="w-full flex justify-between items-center bg-transparent hover:bg-white/10 text-white border-none p-4 group transform hover:scale-105 transition-all duration-200"
                    >
                      <div className="flex items-center">
                        <Microscope className="h-5 w-5 mr-2 text-green-400 group-hover:text-green-300" />
                        <span className="text-lg font-bold">Diagnostic Tests</span>
                      </div>
                      {revealedSections['tests'] ? (
                        <div className="flex items-center">
                          <Eye className="h-4 w-4 mr-2" />
                          <ChevronDown className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <EyeOff className="h-4 w-4 mr-2" />
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      )}
                    </Button>
                    
                    {revealedSections['tests'] && (
                      <div className="mt-4 space-y-3">
                        {filteredTests.map((test) => (
                          <div key={test.id} className="bg-white/5 p-3 rounded-lg border border-white/10 hover:bg-white/10 transition-all duration-200">
                            <div className="flex justify-between items-center mb-2">
                              <h4 className="text-white font-bold text-sm">{test.name}</h4>
                              <Badge className="bg-green-600 text-xs">{test.cost} QUID</Badge>
                            </div>
                            <p className="text-white/70 text-xs mb-2">{test.description}</p>
                            <Button
                              size="sm"
                              onClick={() => orderTest(test)}
                              disabled={selectedTests.some(t => t.id === test.id)}
                              className="bg-green-600 hover:bg-green-700 text-xs transform hover:scale-105 transition-all duration-200"
                            >
                              {selectedTests.some(t => t.id === test.id) ? 'Ordered' : 'Order Test'}
                            </Button>
                            {testResults[test.id] && (
                              <div className="mt-2 p-2 bg-blue-600/20 rounded border border-blue-400/30">
                                <p className="text-xs text-blue-300 font-bold">Result:</p>
                                <p className="text-xs text-white">{testResults[test.id]}</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </GlassmorphicCard>

                  {/* Differential Diagnosis */}
                  <GlassmorphicCard intensity="medium" color="purple" className="p-4">
                    <Button
                      onClick={() => toggleSection('diagnosis')}
                      className="w-full flex justify-between items-center bg-transparent hover:bg-white/10 text-white border-none p-4 group transform hover:scale-105 transition-all duration-200"
                    >
                      <div className="flex items-center">
                        <Brain className="h-5 w-5 mr-2 text-purple-400 group-hover:text-purple-300" />
                        <span className="text-lg font-bold">Differential Diagnosis</span>
                      </div>
                      {revealedSections['diagnosis'] ? (
                        <div className="flex items-center">
                          <Eye className="h-4 w-4 mr-2" />
                          <ChevronDown className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <EyeOff className="h-4 w-4 mr-2" />
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      )}
                    </Button>
                    
                    {revealedSections['diagnosis'] && (
                      <div className="mt-4 space-y-3">
                        {filteredDiagnoses.map((diagnosis) => (
                          <div 
                            key={diagnosis.id} 
                            className={`bg-white/5 p-3 rounded-lg border border-white/10 cursor-pointer hover:bg-white/10 transition-all duration-200 transform hover:scale-105 ${
                              selectedDiagnosis?.id === diagnosis.id ? 'ring-2 ring-purple-400' : ''
                            }`}
                            onClick={() => selectDiagnosis(diagnosis)}
                          >
                            <h4 className="text-white font-bold text-sm mb-1">{diagnosis.name}</h4>
                            <p className="text-white/70 text-xs">{diagnosis.description}</p>
                            {selectedDiagnosis?.id === diagnosis.id && (
                              <Badge className="mt-2 bg-purple-600 text-xs">Selected</Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </GlassmorphicCard>

                  {/* Treatment Options */}
                  <GlassmorphicCard intensity="medium" color="red" className="p-4">
                    <Button
                      onClick={() => toggleSection('treatment')}
                      className="w-full flex justify-between items-center bg-transparent hover:bg-white/10 text-white border-none p-4 group transform hover:scale-105 transition-all duration-200"
                    >
                      <div className="flex items-center">
                        <Pill className="h-5 w-5 mr-2 text-red-400 group-hover:text-red-300" />
                        <span className="text-lg font-bold">Treatment Options</span>
                      </div>
                      {revealedSections['treatment'] ? (
                        <div className="flex items-center">
                          <Eye className="h-4 w-4 mr-2" />
                          <ChevronDown className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <EyeOff className="h-4 w-4 mr-2" />
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      )}
                    </Button>
                    
                    {revealedSections['treatment'] && (
                      <div className="mt-4 space-y-3">
                        {filteredTreatments.map((treatment) => (
                          <div key={treatment.id} className="bg-white/5 p-3 rounded-lg border border-white/10 hover:bg-white/10 transition-all duration-200">
                            <div className="flex justify-between items-center mb-2">
                              <h4 className="text-white font-bold text-sm">{treatment.name}</h4>
                              <Badge className="bg-red-600 text-xs">{treatment.cost} QUID</Badge>
                            </div>
                            <p className="text-white/70 text-xs mb-2">{treatment.mechanism}</p>
                            <Button
                              size="sm"
                              onClick={() => selectTreatment(treatment)}
                              disabled={selectedTreatments.some(t => t.id === treatment.id)}
                              className="bg-red-600 hover:bg-red-700 text-xs transform hover:scale-105 transition-all duration-200"
                            >
                              {selectedTreatments.some(t => t.id === treatment.id) ? 'Selected' : 'Select Treatment'}
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </GlassmorphicCard>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Exit Dialog */}
      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent className="bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 border border-red-400/30 backdrop-blur-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-2xl font-bold text-red-400">
              Exit Game?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-lg text-gray-300">
              Are you sure you want to exit? Your current progress will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex justify-center space-x-4">
            <AlertDialogCancel className="border-white/20 text-white hover:bg-white/10">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={async () => {
                const { signOut } = useAuth();
                await signOut();
                navigate('/games-quizzes');
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              <LogOut className="h-4 w-4 mr-2" />
              EXIT GAME
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Case Completion Feedback Dialog */}
      <AlertDialog open={showCaseCompletionDialog} onOpenChange={() => {}}>
        <AlertDialogContent className="max-w-2xl bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 border border-blue-400/30 backdrop-blur-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className={`text-center text-2xl font-bold ${
              caseCompletionResult?.success ? 'text-green-400' : 'text-yellow-400'
            }`}>
              {caseCompletionResult?.message}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-lg text-gray-300">
              {caseCompletionResult?.details}
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          {caseCompletionResult && (
            <div className="py-6">
              <div className="grid grid-cols-2 gap-4 text-center mb-4">
                <div className={`p-4 rounded-lg border ${
                  caseCompletionResult.success 
                    ? 'bg-green-600/20 border-green-400/30' 
                    : 'bg-yellow-600/20 border-yellow-400/30'
                }`}>
                  <div className={`text-2xl font-bold ${
                    caseCompletionResult.scoreChange >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {caseCompletionResult.scoreChange >= 0 ? '+' : ''}{caseCompletionResult.scoreChange}
                  </div>
                  <div className="text-sm text-gray-300">Score Change</div>
                </div>
                <div className="bg-blue-600/20 p-4 rounded-lg border border-blue-400/30">
                  <div className="text-2xl font-bold text-blue-400">{caseCompletionResult.budgetUsed}</div>
                  <div className="text-sm text-gray-300">QUID Spent</div>
                </div>
              </div>
              
              <div className="text-center">
                <div className="text-lg font-semibold text-white mb-2">
                  Current Game Status
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="bg-white/10 p-3 rounded-lg">
                    <div className="text-xl font-bold text-white">{gameSession.totalScore}</div>
                    <div className="text-gray-300">Total Score</div>
                  </div>
                  <div className="bg-white/10 p-3 rounded-lg">
                    <div className="text-xl font-bold text-white">{gameSession.remainingBudget}</div>
                    <div className="text-gray-300">Budget Left</div>
                  </div>
                  <div className="bg-white/10 p-3 rounded-lg">
                    <div className="text-xl font-bold text-white">{gameSession.currentPatientIndex + 1}/{patients.length}</div>
                    <div className="text-gray-300">Cases</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <AlertDialogFooter className="flex justify-center">
            <AlertDialogAction 
              onClick={handleCaseCompletionDialogClose}
              className={`${
                caseCompletionResult?.success 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : 'bg-blue-600 hover:bg-blue-700'
              } text-white font-semibold px-8 py-2`}
            >
              {gameSession.currentPatientIndex + 1 >= activePatients.length ? 'View Final Results' : 'Continue to Next Case'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Game Completion Dialog */}
      <AlertDialog open={showCompletionDialog} onOpenChange={setShowCompletionDialog}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-2xl font-bold text-blue-600">
              🏆 Challenge Complete! 🏆
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-lg">
              Excellent financial management! You've successfully completed the diagnostic challenge!
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <div className="py-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{gameSession.totalScore}</div>
                <div className="text-sm text-gray-600">Final Score</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{gameSession.remainingBudget}</div>
                <div className="text-sm text-gray-600">QUID Remaining</div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{gameSession.completedCases}</div>
                <div className="text-sm text-gray-600">Cases Completed</div>
              </div>
            </div>
          </div>

          <AlertDialogFooter className="flex justify-center space-x-4">
<AlertDialogAction 
              onClick={resetLevel}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Play Again
            </AlertDialogAction>
<AlertDialogAction 
              onClick={() => navigate('/clotquest')}
              className="bg-green-600 hover:bg-green-700"
            >
              <Home className="h-4 w-4 mr-2" />
              GO BACK HOME
            </AlertDialogAction>
<AlertDialogAction 
              onClick={async () => {
                const { signOut } = useAuth();
                await signOut();
                navigate('/games-quizzes');
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              <LogOut className="h-4 w-4 mr-2" />
              EXIT GAME
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default memo(Level4);
