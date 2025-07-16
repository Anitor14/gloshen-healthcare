import React, { 
  useRef, 
  useState, 
  useEffect, 
  useMemo, 
  useCallback,
  Suspense,
  memo 
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { 
  OrbitControls, 
  Html, 
  Environment, 
  ContactShadows, 
  Text3D,
  Center,
  useTexture,
  Decal,
  Float
} from '@react-three/drei';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ChevronLeft, 
  RotateCcw, 
  Eye, 
  EyeOff, 
  Play, 
  Pause,
  Info,
  BookOpen,
  Activity,
  Stethoscope,
  GraduationCap,
  Maximize2,
  Download,
  Share2
} from 'lucide-react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { BONE_CATALOG, BoneData } from './BonesCatalog';

// Universal anatomical feature types
interface AnatomicalFeature {
  name: string;
  description: string;
  position: [number, number, number];
  significance: string;
  type?: string;
}

interface VascularGroove extends AnatomicalFeature {
  vessel: string;
  bloodSupply: string;
}

interface MuscleAttachment extends AnatomicalFeature {
  muscle: string;
  attachmentType: 'origin' | 'insertion';
  function: string;
  innervation?: string;
}

interface LigamentalAttachment extends AnatomicalFeature {
  ligament: string;
  jointFunction: string;
  stabilization: string;
}

interface ClinicalCorrelation {
  condition: string;
  description: string;
  mechanism?: string;
  complications?: string;
  treatment?: string;
  riskFactors?: string;
  presentation?: string;
  imaging?: string;
}

// Comprehensive anatomical data structure for any bone
interface BoneAnatomicalData {
  bonySulci: AnatomicalFeature[];
  vascularGrooves: VascularGroove[];
  shaftFeatures: AnatomicalFeature[];
  ligamentalAttachments: LigamentalAttachment[];
  muscularAttachments: MuscleAttachment[];
  majorParts: AnatomicalFeature[];
  clinicalCorrelations: ClinicalCorrelation[];
  educationalContent: {
    basicAnatomy: string[];
    clinicalRelevance: string[];
    developmentalAnatomy: string[];
    biomechanics?: string[];
  };
}

// Data factory for generating anatomical data for each bone
const generateBoneAnatomicalData = (boneId: string): BoneAnatomicalData => {
  const boneData = BONE_CATALOG[boneId];
  
  // Base template that will be customized per bone
  const baseData: BoneAnatomicalData = {
    bonySulci: [],
    vascularGrooves: [],
    shaftFeatures: [],
    ligamentalAttachments: [],
    muscularAttachments: [],
    majorParts: [],
    clinicalCorrelations: [],
    educationalContent: {
      basicAnatomy: [],
      clinicalRelevance: [],
      developmentalAnatomy: []
    }
  };

  // Customize data based on bone type
  switch (boneData.category) {
    case 'skull':
      return generateSkullBoneData(boneId, boneData);
    case 'vertebrae':
      return generateVertebraData(boneId, boneData);
    case 'upper-limb':
      return generateUpperLimbBoneData(boneId, boneData);
    case 'lower-limb':
      return generateLowerLimbBoneData(boneId, boneData);
    case 'thorax':
      return generateThoraxBoneData(boneId, boneData);
    case 'pelvis':
      return generatePelvisBoneData(boneId, boneData);
    case 'ear':
      return generateEarBoneData(boneId, boneData);
    case 'neck':
      return generateNeckBoneData(boneId, boneData);
    default:
      return baseData;
  }
};

// Skull bone data generator
const generateSkullBoneData = (boneId: string, boneData: BoneData): BoneAnatomicalData => {
  const commonSkullFeatures = {
    bonySulci: [
      {
        name: 'Sutural Lines',
        description: 'Fibrous joints between skull bones',
        position: [0, 0.5, 0] as [number, number, number],
        significance: 'Allow for brain growth in infants, fuse with age'
      }
    ],
    vascularGrooves: [
      {
        name: 'Meningeal Grooves',
        description: 'Channels for middle meningeal vessels',
        position: [0.3, 0.2, 0] as [number, number, number],
        significance: 'Epidural hematoma risk if fractured',
        vessel: 'Middle meningeal artery',
        bloodSupply: 'Dura mater and skull'
      }
    ],
    shaftFeatures: [],
    ligamentalAttachments: [],
    muscularAttachments: [
      {
        name: 'Temporalis',
        description: 'Temporal muscle attachment',
        position: [0.4, 0, 0] as [number, number, number],
        significance: 'Jaw closure and chewing',
        muscle: 'Temporalis',
        attachmentType: 'origin' as const,
        function: 'Jaw elevation and retraction'
      }
    ],
    majorParts: [],
    clinicalCorrelations: [],
    educationalContent: {
      basicAnatomy: [
        `The ${boneData.name} forms part of the skull protecting the brain`,
        'Skull bones are flat bones with outer and inner tables',
        'Connected by sutures that allow growth and then fuse'
      ],
      clinicalRelevance: [
        'Skull fractures can cause brain injury',
        'Suture premature fusion causes craniosynostosis',
        'Vascular grooves mark fracture danger zones'
      ],
      developmentalAnatomy: [
        'Skull bones develop from neural crest cells',
        'Intramembranous ossification predominates',
        'Fontanelles close by 18-24 months'
      ]
    }
  };

  // Specific data based on skull bone
  switch (boneId) {
    case 'frontal':
      return {
        ...commonSkullFeatures,
        bonySulci: [
          ...commonSkullFeatures.bonySulci,
          {
            name: 'Frontal Crest',
            description: 'Internal ridge for falx cerebri attachment',
            position: [0, 0, -0.3] as [number, number, number],
            significance: 'Attachment point for dural membrane'
          }
        ],
        majorParts: [
          {
            name: 'Frontal Sinuses',
            description: 'Air-filled cavities in frontal bone',
            position: [0, 0.3, 0.5] as [number, number, number],
            significance: 'Reduce skull weight, voice resonance'
          },
          {
            name: 'Supraorbital Margin',
            description: 'Protective ridge above orbits',
            position: [0, -0.2, 0.6] as [number, number, number],
            significance: 'Protects eyes from trauma'
          }
        ],
        clinicalCorrelations: [
          {
            condition: 'Frontal Sinusitis',
            description: 'Inflammation of frontal sinuses',
            presentation: 'Frontal headache, tenderness',
            complications: 'Intracranial extension, meningitis',
            treatment: 'Antibiotics, surgical drainage if severe'
          },
          {
            condition: 'Frontal Bone Fracture',
            description: 'High-energy trauma to forehead',
            mechanism: 'Motor vehicle accidents, falls',
            complications: 'Brain injury, CSF leak, sinus involvement',
            treatment: 'Neurosurgical evaluation, repair if displaced'
          }
        ]
      };
      
    case 'parietal-left':
      return {
        ...commonSkullFeatures,
        bonySulci: [
          ...commonSkullFeatures.bonySulci,
          {
            name: 'Parietal Eminence',
            description: 'Most prominent part of parietal bone',
            position: [0, 0.5, 0] as [number, number, number],
            significance: 'Point of maximum growth during development'
          }
        ],
        clinicalCorrelations: [
          {
            condition: 'Parietal Fracture',
            description: 'Most common skull fracture site',
            mechanism: 'Lateral impact to head',
            complications: 'Epidural or subdural hematoma',
            treatment: 'Observation vs. surgical evacuation'
          }
        ]
      };
      
    default:
      return commonSkullFeatures;
  }
};

// Vertebra data generator
const generateVertebraData = (boneId: string, boneData: BoneData): BoneAnatomicalData => {
  return {
    bonySulci: [
      {
        name: 'Vertebral Foramen',
        description: 'Central opening for spinal cord',
        position: [0, 0, 0] as [number, number, number],
        significance: 'Houses spinal cord and meninges'
      },
      {
        name: 'Transverse Foramen',
        description: 'Opening in transverse processes',
        position: [0.3, 0, 0] as [number, number, number],
        significance: 'Passage for vertebral arteries (C1-C6)'
      }
    ],
    vascularGrooves: [
      {
        name: 'Vertebral Artery Groove',
        description: 'Channel for vertebral artery',
        position: [0.3, 0, -0.2] as [number, number, number],
        significance: 'Critical for brain blood supply',
        vessel: 'Vertebral artery',
        bloodSupply: 'Posterior circulation of brain'
      }
    ],
    majorParts: [
      {
        name: 'Vertebral Body',
        description: 'Weight-bearing portion',
        position: [0, 0, 0.3] as [number, number, number],
        significance: 'Primary load-bearing structure'
      },
      {
        name: 'Spinous Process',
        description: 'Posterior projection',
        position: [0, 0, -0.4] as [number, number, number],
        significance: 'Muscle and ligament attachments'
      }
    ],
    ligamentalAttachments: [
      {
        name: 'Anterior Longitudinal Ligament',
        description: 'Runs along anterior vertebral bodies',
        position: [0, 0, 0.4] as [number, number, number],
        significance: 'Prevents hyperextension',
        ligament: 'ALL',
        jointFunction: 'Spinal stability',
        stabilization: 'Anterior column support'
      }
    ],
    muscularAttachments: [
      {
        name: 'Erector Spinae',
        description: 'Deep back muscles',
        position: [0.2, 0, -0.3] as [number, number, number],
        significance: 'Spinal extension and posture',
        muscle: 'Erector spinae group',
        attachmentType: 'insertion' as const,
        function: 'Spinal extension, lateral bending'
      }
    ],
    clinicalCorrelations: [
      {
        condition: 'Compression Fracture',
        description: 'Collapse of vertebral body',
        mechanism: 'Osteoporosis, trauma',
        complications: 'Kyphosis, neurological compromise',
        treatment: 'Bracing, vertebroplasty, kyphoplasty'
      },
      {
        condition: 'Spinal Stenosis',
        description: 'Narrowing of spinal canal',
        mechanism: 'Degenerative changes, hypertrophy',
        presentation: 'Neurogenic claudication',
        treatment: 'Conservative vs. decompressive surgery'
      }
    ],
    educationalContent: {
      basicAnatomy: [
        'Vertebrae form the spinal column protecting the spinal cord',
        'Each vertebra has a body, arch, and processes',
        'Intervertebral discs provide cushioning and movement'
      ],
      clinicalRelevance: [
        'Spinal alignment is crucial for neurological function',
        'Osteoporotic fractures commonly affect vertebrae',
        'Spinal stenosis increases with age'
      ],
      developmentalAnatomy: [
        'Vertebrae develop from somites',
        'Primary ossification centers appear at 8 weeks',
        'Fusion complete by 25 years'
      ]
    },
    shaftFeatures: []
  };
};

// Upper limb bone data generator
const generateUpperLimbBoneData = (boneId: string, boneData: BoneData): BoneAnatomicalData => {
  const commonUpperLimbFeatures = {
    bonySulci: [],
    vascularGrooves: [],
    shaftFeatures: [],
    ligamentalAttachments: [],
    muscularAttachments: [],
    majorParts: [],
    clinicalCorrelations: [],
    educationalContent: {
      basicAnatomy: [
        `The ${boneData.name} is part of the upper extremity`,
        'Upper limb bones are optimized for mobility and fine motor control',
        'Articulations allow complex movements'
      ],
      clinicalRelevance: [
        'Upper limb fractures affect function significantly',
        'Nerve injuries can cause permanent disability',
        'Rehabilitation is crucial for optimal outcomes'
      ],
      developmentalAnatomy: [
        'Upper limb develops from lateral plate mesoderm',
        'Endochondral ossification predominates',
        'Growth plates close in predictable sequence'
      ]
    }
  };

  switch (boneId) {
    case 'humerus-left':
      return {
        ...commonUpperLimbFeatures,
        bonySulci: [
          {
            name: 'Spiral Groove',
            description: 'Posterior groove for radial nerve',
            position: [0.2, 0, -0.3] as [number, number, number],
            significance: 'Radial nerve vulnerable to injury'
          },
          {
            name: 'Intertubercular Groove',
            description: 'Bicipital groove between tuberosities',
            position: [0, 1.3, 0.2] as [number, number, number],
            significance: 'Contains biceps tendon'
          }
        ],
        vascularGrooves: [
          {
            name: 'Deltoid Branch Groove',
            description: 'Channel for posterior humeral circumflex artery',
            position: [0.3, 0.8, -0.2] as [number, number, number],
            significance: 'Blood supply to deltoid muscle',
            vessel: 'Posterior humeral circumflex artery',
            bloodSupply: 'Deltoid muscle, humeral head'
          }
        ],
        majorParts: [
          {
            name: 'Humeral Head',
            description: 'Proximal articular surface',
            position: [0, 1.8, 0] as [number, number, number],
            significance: 'Forms shoulder joint with glenoid'
          },
          {
            name: 'Greater Tuberosity',
            description: 'Lateral prominence',
            position: [0.3, 1.5, 0] as [number, number, number],
            significance: 'Rotator cuff muscle attachments'
          },
          {
            name: 'Capitulum',
            description: 'Lateral condyle',
            position: [0.2, -1.6, 0] as [number, number, number],
            significance: 'Articulates with radial head'
          },
          {
            name: 'Trochlea',
            description: 'Medial condyle',
            position: [-0.2, -1.6, 0] as [number, number, number],
            significance: 'Articulates with ulnar trochlear notch'
          }
        ],
        muscularAttachments: [
          {
            name: 'Deltoid',
            description: 'Primary shoulder abductor',
            position: [0.3, 0.5, 0] as [number, number, number],
            significance: 'Main shoulder movement muscle',
            muscle: 'Deltoid',
            attachmentType: 'insertion' as const,
            function: 'Shoulder abduction, flexion, extension'
          },
          {
            name: 'Pectoralis Major',
            description: 'Chest muscle',
            position: [0, 0.8, 0.3] as [number, number, number],
            significance: 'Arm adduction and internal rotation',
            muscle: 'Pectoralis major',
            attachmentType: 'insertion' as const,
            function: 'Arm adduction, flexion, internal rotation'
          }
        ],
        clinicalCorrelations: [
          {
            condition: 'Humeral Shaft Fracture',
            description: 'Mid-shaft fracture with radial nerve risk',
            mechanism: 'Direct trauma, fall on outstretched hand',
            complications: 'Radial nerve palsy, nonunion',
            treatment: 'Plate fixation or intramedullary nail'
          },
          {
            condition: 'Proximal Humerus Fracture',
            description: 'Fracture of humeral head/neck',
            mechanism: 'Fall on outstretched hand in elderly',
            complications: 'Avascular necrosis, stiffness',
            treatment: 'Conservative vs. arthroplasty'
          }
        ],
        shaftFeatures: [
          {
            name: 'Deltoid Tuberosity',
            description: 'Rough area for deltoid insertion',
            position: [0.3, 0.5, 0] as [number, number, number],
            significance: 'Major muscle attachment site'
          }
        ],
        ligamentalAttachments: [
          {
            name: 'Glenohumeral Ligaments',
            description: 'Shoulder joint capsular ligaments',
            position: [0, 1.6, 0] as [number, number, number],
            significance: 'Shoulder stability',
            ligament: 'Superior, middle, inferior GH ligaments',
            jointFunction: 'Shoulder stability',
            stabilization: 'Prevent dislocation'
          }
        ]
      };
      
    default:
      return commonUpperLimbFeatures;
  }
};

// Lower limb bone data generator  
const generateLowerLimbBoneData = (boneId: string, boneData: BoneData): BoneAnatomicalData => {
  if (boneId === 'femur-left') {
    // Return the detailed femur data we already defined
    return {
      bonySulci: [
        {
          name: 'Spiral Line',
          description: 'Continuation of linea aspera curving around posterior shaft',
          position: [-0.1, 0.3, -0.4] as [number, number, number],
          significance: 'Attachment site for adductor muscles and intermuscular septum'
        },
        {
          name: 'Gluteal Tuberosity Groove',
          description: 'Rough area for gluteus maximus attachment',
          position: [0.2, 1.2, -0.3] as [number, number, number],
          significance: 'Primary attachment site for gluteus maximus muscle'
        },
        {
          name: 'Nutrient Foramen Groove',
          description: 'Channel for nutrient artery in mid-shaft',
          position: [0, 0, -0.2] as [number, number, number],
          significance: 'Primary blood supply to the diaphysis'
        }
      ],
      vascularGrooves: [
        {
          name: 'Nutrient Foramen',
          description: 'Main arterial entry point at mid-shaft posteromedial',
          position: [0.1, 0, -0.2] as [number, number, number],
          significance: 'Primary blood supply to cortical bone',
          vessel: 'Nutrient artery from profunda femoris',
          bloodSupply: 'Diaphyseal cortical bone'
        }
      ],
      shaftFeatures: [
        {
          name: 'Linea Aspera',
          description: 'Prominent posterior ridge with medial and lateral lips',
          position: [0, 0, -0.4] as [number, number, number],
          significance: 'Major muscle attachment site - thigh adductors and extensors'
        }
      ],
      ligamentalAttachments: [
        {
          name: 'Ligamentum Teres',
          description: 'Round ligament of hip',
          position: [0.1, 1.8, 0.1] as [number, number, number],
          significance: 'Stabilizes hip joint, carries artery to femoral head',
          ligament: 'Ligamentum teres',
          jointFunction: 'Hip stability',
          stabilization: 'Secondary hip stabilizer'
        }
      ],
      muscularAttachments: [
        {
          name: 'Gluteus Maximus',
          description: 'Primary hip extensor',
          position: [0.3, 1.1, -0.2] as [number, number, number],
          significance: 'Hip extension and external rotation',
          muscle: 'Gluteus maximus',
          attachmentType: 'insertion' as const,
          function: 'Hip extension and external rotation'
        },
        {
          name: 'Vastus Lateralis',
          description: 'Lateral quadriceps muscle',
          position: [0.2, 0.3, -0.3] as [number, number, number],
          significance: 'Knee extension',
          muscle: 'Vastus lateralis',
          attachmentType: 'origin' as const,
          function: 'Knee extension'
        }
      ],
      majorParts: [
        {
          name: 'Femoral Head',
          description: 'Spherical articular surface with fovea',
          position: [0, 1.8, 0] as [number, number, number],
          significance: 'Articulates with acetabulum, weight-bearing surface'
        },
        {
          name: 'Greater Trochanter',
          description: 'Large lateral projection',
          position: [0.4, 1.3, 0] as [number, number, number],
          significance: 'Hip abductor muscle attachments'
        },
        {
          name: 'Medial Condyle',
          description: 'Larger, more prominent condyle',
          position: [-0.3, -1.8, 0] as [number, number, number],
          significance: 'Knee joint articulation, weight-bearing'
        }
      ],
      clinicalCorrelations: [
        {
          condition: 'Femoral Neck Fracture',
          description: 'Intracapsular fracture common in elderly',
          mechanism: 'Low-energy fall in osteoporotic bone',
          complications: 'Avascular necrosis, nonunion',
          treatment: 'Hemiarthroplasty or total hip replacement'
        },
        {
          condition: 'Femoral Shaft Fracture',
          description: 'High-energy trauma to mid-shaft',
          mechanism: 'Motor vehicle accident, sports injury',
          complications: 'Fat embolism, compartment syndrome',
          treatment: 'Intramedullary nailing'
        }
      ],
      educationalContent: {
        basicAnatomy: [
          'The femur is the longest and strongest bone in the human body',
          'It extends from the hip to the knee and bears the full weight of the body',
          'The bone has a slight anterior bow and medial angulation at the neck'
        ],
        clinicalRelevance: [
          'Hip fractures are a leading cause of morbidity in the elderly',
          'The femoral neck is a watershed area with poor blood supply',
          'Understanding muscle attachments is crucial for rehabilitation'
        ],
        developmentalAnatomy: [
          'The femur develops from multiple ossification centers',
          'Primary center appears at 7 weeks of gestation',
          'Secondary centers appear from birth to 4 years'
        ]
      }
    };
  }
  
  // Default lower limb data for other bones
  return {
    bonySulci: [],
    vascularGrooves: [],
    shaftFeatures: [],
    ligamentalAttachments: [],
    muscularAttachments: [],
    majorParts: [],
    clinicalCorrelations: [],
    educationalContent: {
      basicAnatomy: [
        `The ${boneData.name} is part of the lower extremity`,
        'Lower limb bones are optimized for weight-bearing and locomotion',
        'Strong muscle attachments provide power for movement'
      ],
      clinicalRelevance: [
        'Lower limb fractures can significantly impact mobility',
        'Weight-bearing considerations affect treatment',
        'Rehabilitation focuses on strength and function'
      ],
      developmentalAnatomy: [
        'Lower limb develops from lateral plate mesoderm',
        'Endochondral ossification predominates',
        'Growth plates close later than upper limb'
      ]
    }
  };
};

// Thorax bone data generator
const generateThoraxBoneData = (boneId: string, boneData: BoneData): BoneAnatomicalData => {
  return {
    bonySulci: [
      {
        name: 'Costal Grooves',
        description: 'Grooves for intercostal vessels and nerves',
        position: [0, 0, -0.2] as [number, number, number],
        significance: 'Neurovascular bundle protection'
      }
    ],
    vascularGrooves: [
      {
        name: 'Intercostal Groove',
        description: 'Channel for intercostal artery, vein, and nerve',
        position: [0, 0, -0.2] as [number, number, number],
        significance: 'Critical neurovascular structures',
        vessel: 'Intercostal artery and vein',
        bloodSupply: 'Thoracic wall'
      }
    ],
    majorParts: [],
    ligamentalAttachments: [],
    muscularAttachments: [
      {
        name: 'Intercostal Muscles',
        description: 'Muscles between ribs',
        position: [0, 0, 0] as [number, number, number],
        significance: 'Respiratory mechanics',
        muscle: 'External and internal intercostals',
        attachmentType: 'origin' as const,
        function: 'Inspiration and expiration'
      }
    ],
    clinicalCorrelations: [
      {
        condition: 'Rib Fracture',
        description: 'Common chest trauma injury',
        mechanism: 'Direct trauma, CPR',
        complications: 'Pneumothorax, hemothorax',
        treatment: 'Pain control, pulmonary hygiene'
      }
    ],
    educationalContent: {
      basicAnatomy: [
        'Thoracic bones form the chest cage protecting vital organs',
        'Ribs articulate with vertebrae and sternum',
        'Flexible structure allows respiratory movements'
      ],
      clinicalRelevance: [
        'Rib fractures can cause serious complications',
        'Chest wall integrity is crucial for breathing',
        'Surgical approaches utilize intercostal spaces'
      ],
      developmentalAnatomy: [
        'Ribs develop from costal processes of vertebrae',
        'Cartilaginous portions remain flexible',
        'Number and shape vary with genetic conditions'
      ]
    },
    shaftFeatures: []
  };
};

// Pelvis bone data generator
const generatePelvisBoneData = (boneId: string, boneData: BoneData): BoneAnatomicalData => {
  return {
    bonySulci: [
      {
        name: 'Acetabular Fossa',
        description: 'Central depression in acetabulum',
        position: [0, 0, 0] as [number, number, number],
        significance: 'Non-articular area for ligament attachment'
      }
    ],
    vascularGrooves: [
      {
        name: 'Obturator Groove',
        description: 'Channel for obturator vessels',
        position: [0.2, -0.5, 0] as [number, number, number],
        significance: 'Neurovascular passage to thigh',
        vessel: 'Obturator artery and nerve',
        bloodSupply: 'Medial thigh muscles'
      }
    ],
    majorParts: [
      {
        name: 'Acetabulum',
        description: 'Hip socket',
        position: [0, 0, 0] as [number, number, number],
        significance: 'Articulates with femoral head'
      },
      {
        name: 'Iliac Crest',
        description: 'Superior border of ilium',
        position: [0, 0.8, 0] as [number, number, number],
        significance: 'Muscle attachments, bone graft source'
      }
    ],
    ligamentalAttachments: [
      {
        name: 'Sacroiliac Ligaments',
        description: 'Strong ligaments stabilizing SI joint',
        position: [0, 0, -0.3] as [number, number, number],
        significance: 'Pelvic stability',
        ligament: 'Anterior and posterior SI ligaments',
        jointFunction: 'Weight transfer from spine to legs',
        stabilization: 'Prevents pelvic shear'
      }
    ],
    muscularAttachments: [
      {
        name: 'Gluteus Maximus',
        description: 'Large buttock muscle',
        position: [0, 0.5, -0.2] as [number, number, number],
        significance: 'Hip extension and stability',
        muscle: 'Gluteus maximus',
        attachmentType: 'origin' as const,
        function: 'Hip extension, external rotation'
      }
    ],
    clinicalCorrelations: [
      {
        condition: 'Pelvic Fracture',
        description: 'High-energy trauma to pelvis',
        mechanism: 'Motor vehicle accident, fall from height',
        complications: 'Hemorrhage, urogenital injury',
        treatment: 'Hemodynamic stabilization, fixation'
      },
      {
        condition: 'Acetabular Fracture',
        description: 'Fracture of hip socket',
        mechanism: 'Dashboard injury, fall',
        complications: 'Post-traumatic arthritis',
        treatment: 'Open reduction internal fixation'
      }
    ],
    educationalContent: {
      basicAnatomy: [
        'Pelvis connects spine to lower limbs',
        'Formed by fusion of ilium, ischium, and pubis',
        'Sexual dimorphism affects pelvic shape'
      ],
      clinicalRelevance: [
        'Pelvic fractures can be life-threatening',
        'Obstetric considerations in female pelvis',
        'Weight-bearing through sacroiliac joints'
      ],
      developmentalAnatomy: [
        'Three bones fuse at acetabulum by age 16',
        'Sex differences appear at puberty',
        'Pelvic shape affects childbirth'
      ]
    },
    shaftFeatures: []
  };
};

// Ear bone data generator
const generateEarBoneData = (boneId: string, boneData: BoneData): BoneAnatomicalData => {
  return {
    bonySulci: [],
    vascularGrooves: [],
    shaftFeatures: [],
    ligamentalAttachments: [
      {
        name: 'Ossicular Ligaments',
        description: 'Small ligaments supporting ear bones',
        position: [0, 0, 0] as [number, number, number],
        significance: 'Maintain ossicular chain integrity',
        ligament: 'Superior, lateral, posterior ligaments',
        jointFunction: 'Sound transmission',
        stabilization: 'Prevent ossicular displacement'
      }
    ],
    muscularAttachments: [
      {
        name: 'Stapedius',
        description: 'Smallest muscle in body',
        position: [0, 0, 0] as [number, number, number],
        significance: 'Protects inner ear from loud sounds',
        muscle: 'Stapedius',
        attachmentType: 'insertion' as const,
        function: 'Dampens stapes movement'
      }
    ],
    majorParts: [],
    clinicalCorrelations: [
      {
        condition: 'Otosclerosis',
        description: 'Abnormal bone growth affecting stapes',
        mechanism: 'Genetic predisposition',
        presentation: 'Progressive hearing loss',
        treatment: 'Stapedectomy surgery'
      },
      {
        condition: 'Ossicular Disruption',
        description: 'Traumatic separation of ear bones',
        mechanism: 'Head trauma, pressure changes',
        complications: 'Conductive hearing loss',
        treatment: 'Ossicular reconstruction'
      }
    ],
    educationalContent: {
      basicAnatomy: [
        'Smallest bones in the human body',
        'Form a chain transmitting sound vibrations',
        'Located in middle ear cavity'
      ],
      clinicalRelevance: [
        'Critical for normal hearing',
        'Surgical repair can restore hearing',
        'Otosclerosis commonly affects these bones'
      ],
      developmentalAnatomy: [
        'Develop from first and second pharyngeal arches',
        'Reach adult size before birth',
        'Part of both skeletal and auditory systems'
      ]
    }
  };
};

// Neck bone data generator
const generateNeckBoneData = (boneId: string, boneData: BoneData): BoneAnatomicalData => {
  return {
    bonySulci: [],
    vascularGrooves: [],
    shaftFeatures: [],
    ligamentalAttachments: [
      {
        name: 'Hyoid Ligaments',
        description: 'Connections to temporal bone and thyroid',
        position: [0, 0, 0] as [number, number, number],
        significance: 'Suspends hyoid in neck',
        ligament: 'Stylohyoid and thyrohyoid ligaments',
        jointFunction: 'Swallowing and speech',
        stabilization: 'Maintains hyoid position'
      }
    ],
    muscularAttachments: [
      {
        name: 'Suprahyoid Muscles',
        description: 'Muscles above hyoid bone',
        position: [0, 0.2, 0] as [number, number, number],
        significance: 'Elevate hyoid during swallowing',
        muscle: 'Digastric, mylohyoid, geniohyoid',
        attachmentType: 'insertion' as const,
        function: 'Hyoid elevation, mouth opening'
      },
      {
        name: 'Infrahyoid Muscles',
        description: 'Muscles below hyoid bone',
        position: [0, -0.2, 0] as [number, number, number],
        significance: 'Depress hyoid, stabilize larynx',
        muscle: 'Sternohyoid, omohyoid, thyrohyoid',
        attachmentType: 'insertion' as const,
        function: 'Hyoid depression, larynx stabilization'
      }
    ],
    majorParts: [
      {
        name: 'Body',
        description: 'Central portion of hyoid',
        position: [0, 0, 0] as [number, number, number],
        significance: 'Main attachment point'
      },
      {
        name: 'Greater Horns',
        description: 'Lateral projections',
        position: [0.3, 0, 0] as [number, number, number],
        significance: 'Muscle and ligament attachments'
      }
    ],
    clinicalCorrelations: [
      {
        condition: 'Hyoid Fracture',
        description: 'Rare but significant injury',
        mechanism: 'Manual strangulation, hanging',
        complications: 'Airway compromise',
        treatment: 'Airway management, forensic investigation'
      }
    ],
    educationalContent: {
      basicAnatomy: [
        'Only bone not articulating with another bone',
        'Suspended by muscles and ligaments',
        'U-shaped with body and two pairs of horns'
      ],
      clinicalRelevance: [
        'Important for swallowing and speech',
        'Fracture suggests strangulation',
        'Surgical landmark for neck procedures'
      ],
      developmentalAnatomy: [
        'Develops from second and third pharyngeal arches',
        'Ossification begins in first year',
        'Fusion of parts occurs in middle age'
      ]
    }
  };
};

export { 
  generateBoneAnatomicalData,
  type BoneAnatomicalData,
  type AnatomicalFeature,
  type VascularGroove,
  type MuscleAttachment,
  type LigamentalAttachment,
  type ClinicalCorrelation
};
