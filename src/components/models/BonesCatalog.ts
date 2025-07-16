// Comprehensive Bone Catalog for 3D Medical Education Platform
// Total: 206 bones (52 single/combined + 154 paired, showing only left side)

export interface BoneData {
  id: string;
  name: string;
  category: string;
  subcategory?: string;
  side?: 'left' | 'right' | 'single';
  description: string;
  clinicalSignificance: string;
  anatomicalDetails: string;
  position: [number, number, number]; // 3D coordinates
  scale: [number, number, number];     // Scale factors
  rotation: [number, number, number];  // Rotation angles
  color: string;                       // Display color
  educationalLevel: 'basic' | 'intermediate' | 'advanced';
  specialties: string[];               // Medical specialties
}

export const BONE_CATALOG: Record<string, BoneData> = {
  // HEAD AND NECK (23 single + 6 paired = 29 total displayed)
  
  // Skull Bones (22 total, some paired)
  'parietal-left': {
    id: 'parietal-left',
    name: 'Left Parietal Bone',
    category: 'skull',
    subcategory: 'cranial-vault',
    side: 'left',
    description: 'Large, curved bone forming the superior and lateral aspects of the cranium',
    clinicalSignificance: 'Common site for cranial fractures and surgical access points',
    anatomicalDetails: 'Quadrilateral shape with four borders and four angles. Thickness varies from 2-8mm',
    position: [-3, 8, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['neurosurgery', 'emergency-medicine', 'radiology']
  },
  
  'temporal-left': {
    id: 'temporal-left',
    name: 'Left Temporal Bone',
    category: 'skull',
    subcategory: 'cranial-base',
    side: 'left',
    description: 'Complex bone housing the middle and inner ear structures',
    clinicalSignificance: 'Contains auditory structures; fractures can cause hearing loss or facial nerve injury',
    anatomicalDetails: 'Four parts: squamous, mastoid, tympanic, and petrous portions',
    position: [-4, 6, -1],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f0ede5',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'neurosurgery', 'emergency-medicine']
  },

  'frontal': {
    id: 'frontal',
    name: 'Frontal Bone',
    category: 'skull',
    subcategory: 'cranial-vault',
    side: 'single',
    description: 'Forms the forehead and superior part of the orbital cavities',
    clinicalSignificance: 'Protects frontal lobe; frontal sinus infections and trauma considerations',
    anatomicalDetails: 'Contains frontal sinuses, supraorbital margins, and glabella',
    position: [0, 7, 2],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['neurosurgery', 'plastic-surgery', 'ophthalmology']
  },

  'occipital': {
    id: 'occipital',
    name: 'Occipital Bone',
    category: 'skull',
    subcategory: 'cranial-base',
    side: 'single',
    description: 'Forms the posterior and inferior aspects of the cranium',
    clinicalSignificance: 'Contains foramen magnum; site of atlanto-occipital articulation',
    anatomicalDetails: 'Four parts around foramen magnum; external occipital protuberance for muscle attachment',
    position: [0, 5, -4],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['neurosurgery', 'orthopedics', 'emergency-medicine']
  },

  'sphenoid': {
    id: 'sphenoid',
    name: 'Sphenoid Bone',
    category: 'skull',
    subcategory: 'cranial-base',
    side: 'single',
    description: 'Butterfly-shaped bone forming the central skull base',
    clinicalSignificance: 'Houses pituitary gland; multiple foramina for cranial nerves',
    anatomicalDetails: 'Body with sella turcica, greater and lesser wings, pterygoid processes',
    position: [0, 5, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#e8e0d4',
    educationalLevel: 'advanced',
    specialties: ['neurosurgery', 'endocrinology', 'otolaryngology']
  },

  'skull-complete': {
    id: 'skull-complete',
    name: 'Complete Human Skull',
    category: 'skull',
    subcategory: 'complete-cranium',
    side: 'single',
    description: 'Complete cranium composed of 22 bones forming the protective enclosure for the brain and sensory organs',
    clinicalSignificance: 'Houses and protects the brain, houses sensory organs, provides attachment sites for muscles of mastication and facial expression',
    anatomicalDetails: 'Consists of 8 cranial bones (neurocranium) and 14 facial bones (viscerocranium) united by sutures. Includes all foramina, sinuses, fossae, and anatomical landmarks',
    position: [0, 6, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f8f5f0',
    educationalLevel: 'advanced',
    specialties: ['neurosurgery', 'maxillofacial-surgery', 'otolaryngology', 'ophthalmology', 'dentistry', 'neurology', 'anatomy']
  },

  'ethmoid': {
    id: 'ethmoid',
    name: 'Ethmoid Bone',
    category: 'skull',
    subcategory: 'cranial-base',
    side: 'single',
    description: 'Delicate bone forming part of nasal cavity and orbit floor',
    clinicalSignificance: 'Contains ethmoidal air cells; olfactory function; CSF leak risk',
    anatomicalDetails: 'Cribriform plate, perpendicular plate, and ethmoidal labyrinths',
    position: [0, 6, 1],
    scale: [0.8, 0.8, 0.8],
    rotation: [0, 0, 0],
    color: '#f8f6f0',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'neurosurgery', 'ophthalmology']
  },

  'mandible': {
    id: 'mandible',
    name: 'Mandible',
    category: 'skull',
    subcategory: 'facial',
    side: 'single',
    description: 'Lower jaw bone; largest and strongest facial bone',
    clinicalSignificance: 'Most commonly fractured facial bone; dental implant considerations',
    anatomicalDetails: 'Horseshoe-shaped with body, rami, and processes; contains mandibular canal',
    position: [0, 3, 1],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['oral-surgery', 'emergency-medicine', 'plastic-surgery']
  },

  'hyoid': {
    id: 'hyoid',
    name: 'Hyoid Bone',
    category: 'neck',
    subcategory: 'laryngeal',
    side: 'single',
    description: 'U-shaped bone suspended in the neck; only bone not articulating with another',
    clinicalSignificance: 'Important for swallowing and speech; forensic significance in strangulation',
    anatomicalDetails: 'Body with greater and lesser horns; muscle attachment for tongue and larynx',
    position: [0, 2, 0.5],
    scale: [0.6, 0.6, 0.6],
    rotation: [0, 0, 0],
    color: '#f0ede5',
    educationalLevel: 'intermediate',
    specialties: ['otolaryngology', 'forensic-medicine', 'surgery']
  },

  // EAR BONES (Left side only)
  'malleus-left': {
    id: 'malleus-left',
    name: 'Left Malleus',
    category: 'ear',
    subcategory: 'ossicles',
    side: 'left',
    description: 'Hammer-shaped ossicle attached to tympanic membrane',
    clinicalSignificance: 'Sound transmission; otosclerosis and ossicular disruption',
    anatomicalDetails: 'Head, neck, manubrium, and processes; 8-9mm length',
    position: [-4.2, 6, -0.5],
    scale: [0.1, 0.1, 0.1],
    rotation: [0, 0, 0],
    color: '#ffffff',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'audiology']
  },

  'incus-left': {
    id: 'incus-left',
    name: 'Left Incus',
    category: 'ear',
    subcategory: 'ossicles',
    side: 'left',
    description: 'Anvil-shaped ossicle connecting malleus and stapes',
    clinicalSignificance: 'Critical for sound transmission; most commonly affected in ossicular trauma',
    anatomicalDetails: 'Body with short and long processes; 7mm length',
    position: [-4.3, 6, -0.6],
    scale: [0.1, 0.1, 0.1],
    rotation: [0, 0, 0],
    color: '#ffffff',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'audiology']
  },

  'stapes-left': {
    id: 'stapes-left',
    name: 'Left Stapes',
    category: 'ear',
    subcategory: 'ossicles',
    side: 'left',
    description: 'Stirrup-shaped ossicle; smallest bone in the human body',
    clinicalSignificance: 'Otosclerosis primarily affects stapes; stapedectomy procedures',
    anatomicalDetails: 'Head, neck, and footplate with anterior and posterior crura; 3.5mm length',
    position: [-4.4, 6, -0.7],
    scale: [0.08, 0.08, 0.08],
    rotation: [0, 0, 0],
    color: '#ffffff',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'audiology']
  },

  // VERTEBRAE (24 total)
  'c1-atlas': {
    id: 'c1-atlas',
    name: 'C1 (Atlas)',
    category: 'vertebrae',
    subcategory: 'cervical',
    side: 'single',
    description: 'First cervical vertebra; ring-shaped without body or spinous process',
    clinicalSignificance: 'Atlanto-occipital articulation; Jefferson fractures; rotatory subluxation',
    anatomicalDetails: 'Anterior and posterior arches with lateral masses; no vertebral body',
    position: [0, 1, -2],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'neurosurgery', 'emergency-medicine']
  },

  'c2-axis': {
    id: 'c2-axis',
    name: 'C2 (Axis)',
    category: 'vertebrae',
    subcategory: 'cervical',
    side: 'single',
    description: 'Second cervical vertebra with characteristic odontoid process (dens)',
    clinicalSignificance: 'Atlantoaxial articulation; hangman fractures; dens fractures',
    anatomicalDetails: 'Body with odontoid process, pedicles, laminae, and bifid spinous process',
    position: [0, 0, -2],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'neurosurgery', 'emergency-medicine']
  },

  // Continue with other cervical vertebrae...
  'c7': {
    id: 'c7',
    name: 'C7 (Vertebra Prominens)',
    category: 'vertebrae',
    subcategory: 'cervical',
    side: 'single',
    description: 'Seventh cervical vertebra with prominent spinous process',
    clinicalSignificance: 'Anatomical landmark; transition to thoracic spine',
    anatomicalDetails: 'Non-bifid spinous process; large transverse processes',
    position: [0, -5, -2],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'physical-therapy', 'radiology']
  },

  // UPPER LIMB BONES (Left side)
  'clavicle-left': {
    id: 'clavicle-left',
    name: 'Left Clavicle',
    category: 'upper-limb',
    subcategory: 'shoulder-girdle',
    side: 'left',
    description: 'S-shaped bone connecting the arm to the body',
    clinicalSignificance: 'Most commonly fractured bone; protects neurovascular bundle',
    anatomicalDetails: 'Medial convex and lateral concave curves; acromial and sternal ends',
    position: [-3, 0, 2],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'emergency-medicine', 'sports-medicine']
  },

  'scapula-left': {
    id: 'scapula-left',
    name: 'Left Scapula',
    category: 'upper-limb',
    subcategory: 'shoulder-girdle',
    side: 'left',
    description: 'Triangular flat bone forming the posterior shoulder girdle',
    clinicalSignificance: 'Rotator cuff attachments; scapular dyskinesis; fracture patterns',
    anatomicalDetails: 'Body, spine, acromion, coracoid process, glenoid cavity, and borders',
    position: [-4, -2, -1],
    scale: [1, 1, 1],
    rotation: [0, 0, 15],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'sports-medicine', 'physical-therapy']
  },

  'humerus-left': {
    id: 'humerus-left',
    name: 'Left Humerus',
    category: 'upper-limb',
    subcategory: 'arm',
    side: 'left',
    description: 'Longest bone of the upper extremity',
    clinicalSignificance: 'Humeral fractures; rotator cuff pathology; spiral groove radial nerve',
    anatomicalDetails: 'Head, neck, greater and lesser tuberosities, shaft, and distal condyles',
    position: [-4, -6, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'sports-medicine', 'emergency-medicine']
  },

  'radius-left': {
    id: 'radius-left',
    name: 'Left Radius',
    category: 'upper-limb',
    subcategory: 'forearm',
    side: 'left',
    description: 'Lateral bone of the forearm; primary weight-bearing bone of wrist',
    clinicalSignificance: 'Colles fractures; DRUJ instability; radial head subluxation',
    anatomicalDetails: 'Head, neck, tuberosity, shaft, and styloid process',
    position: [-3.5, -10, 0.5],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'hand-surgery', 'emergency-medicine']
  },

  'ulna-left': {
    id: 'ulna-left',
    name: 'Left Ulna',
    category: 'upper-limb',
    subcategory: 'forearm',
    side: 'left',
    description: 'Medial bone of the forearm; forms the elbow joint with humerus',
    clinicalSignificance: 'Olecranon fractures; Monteggia fractures; ulnar nerve compression',
    anatomicalDetails: 'Olecranon, coronoid process, radial notch, shaft, and head',
    position: [-4.5, -10, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'hand-surgery', 'emergency-medicine']
  },

  // RIGHT-SIDE PAIRED BONES - FIRST HALF: HEAD & NECK + UPPER LIMB
  
  // HEAD AND NECK - Right Side Paired Bones
  'parietal-right': {
    id: 'parietal-right',
    name: 'Right Parietal Bone',
    category: 'skull',
    subcategory: 'cranial-vault',
    side: 'right',
    description: 'Large, curved bone forming the superior and lateral aspects of the cranium',
    clinicalSignificance: 'Common site for cranial fractures and surgical access points',
    anatomicalDetails: 'Quadrilateral shape with four borders and four angles. Thickness varies from 2-8mm',
    position: [3, 8, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['neurosurgery', 'emergency-medicine', 'radiology']
  },
  
  'temporal-right': {
    id: 'temporal-right',
    name: 'Right Temporal Bone',
    category: 'skull',
    subcategory: 'cranial-base',
    side: 'right',
    description: 'Complex bone housing the middle and inner ear structures',
    clinicalSignificance: 'Contains auditory structures; fractures can cause hearing loss or facial nerve injury',
    anatomicalDetails: 'Four parts: squamous, mastoid, tympanic, and petrous portions',
    position: [4, 6, -1],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f0ede5',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'neurosurgery', 'emergency-medicine']
  },

  'nasal-right': {
    id: 'nasal-right',
    name: 'Right Nasal Bone',
    category: 'skull',
    subcategory: 'facial',
    side: 'right',
    description: 'Small rectangular bone forming the bridge of the nose',
    clinicalSignificance: 'Most commonly fractured facial bone; nasal obstruction considerations',
    anatomicalDetails: 'Articulates with frontal bone, maxilla, and opposite nasal bone',
    position: [0.5, 6.5, 2],
    scale: [0.6, 0.6, 0.6],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['plastic-surgery', 'otolaryngology', 'emergency-medicine']
  },

  'maxilla-right': {
    id: 'maxilla-right',
    name: 'Right Maxilla',
    category: 'skull',
    subcategory: 'facial',
    side: 'right',
    description: 'Upper jaw bone forming part of orbit, nasal cavity, and oral cavity',
    clinicalSignificance: 'Maxillary fractures; dental implant considerations; sinus pathology',
    anatomicalDetails: 'Body with maxillary sinus, alveolar process, frontal process, and zygomatic process',
    position: [2, 4, 1],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['oral-surgery', 'plastic-surgery', 'otolaryngology']
  },

  'zygomatic-right': {
    id: 'zygomatic-right',
    name: 'Right Zygomatic Bone',
    category: 'skull',
    subcategory: 'facial',
    side: 'right',
    description: 'Cheekbone forming lateral wall of orbit and zygomatic arch',
    clinicalSignificance: 'Orbital floor fractures; zygomatic arch fractures; facial asymmetry',
    anatomicalDetails: 'Three processes: frontal, temporal, and maxillary',
    position: [3, 5, 1],
    scale: [0.8, 0.8, 0.8],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['plastic-surgery', 'oral-surgery', 'ophthalmology']
  },

  'palatine-right': {
    id: 'palatine-right',
    name: 'Right Palatine Bone',
    category: 'skull',
    subcategory: 'facial',
    side: 'right',
    description: 'L-shaped bone forming posterior hard palate and nasal cavity floor',
    clinicalSignificance: 'Cleft palate repairs; maxillectomy considerations',
    anatomicalDetails: 'Horizontal and perpendicular plates with orbital and sphenoidal processes',
    position: [1.5, 3, 0.5],
    scale: [0.6, 0.6, 0.6],
    rotation: [0, 0, 0],
    color: '#f0ede5',
    educationalLevel: 'advanced',
    specialties: ['oral-surgery', 'plastic-surgery', 'otolaryngology']
  },

  'lacrimal-right': {
    id: 'lacrimal-right',
    name: 'Right Lacrimal Bone',
    category: 'skull',
    subcategory: 'facial',
    side: 'right',
    description: 'Smallest facial bone located in medial wall of orbit',
    clinicalSignificance: 'Orbital fractures; lacrimal system drainage; tear duct pathology',
    anatomicalDetails: 'Thin, fragile bone with lacrimal groove for tear duct',
    position: [1, 5.5, 1.5],
    scale: [0.4, 0.4, 0.4],
    rotation: [0, 0, 0],
    color: '#f8f6f0',
    educationalLevel: 'advanced',
    specialties: ['ophthalmology', 'plastic-surgery', 'otolaryngology']
  },

  'inferior-concha-right': {
    id: 'inferior-concha-right',
    name: 'Right Inferior Nasal Concha',
    category: 'skull',
    subcategory: 'facial',
    side: 'right',
    description: 'Scroll-shaped bone projecting into nasal cavity',
    clinicalSignificance: 'Turbinate hypertrophy; nasal obstruction; rhinoplasty considerations',
    anatomicalDetails: 'Curved bone with ethmoidal, lacrimal, and maxillary processes',
    position: [1, 5, 1],
    scale: [0.5, 0.5, 0.5],
    rotation: [0, 0, 0],
    color: '#f0ede5',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'plastic-surgery']
  },

  // EAR BONES - Right Side
  'malleus-right': {
    id: 'malleus-right',
    name: 'Right Malleus',
    category: 'ear',
    subcategory: 'ossicles',
    side: 'right',
    description: 'Hammer-shaped ossicle attached to tympanic membrane',
    clinicalSignificance: 'Sound transmission; otosclerosis and ossicular disruption',
    anatomicalDetails: 'Head, neck, manubrium, and processes; 8-9mm length',
    position: [4.2, 6, -0.5],
    scale: [0.1, 0.1, 0.1],
    rotation: [0, 0, 0],
    color: '#ffffff',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'audiology']
  },

  'incus-right': {
    id: 'incus-right',
    name: 'Right Incus',
    category: 'ear',
    subcategory: 'ossicles',
    side: 'right',
    description: 'Anvil-shaped ossicle connecting malleus and stapes',
    clinicalSignificance: 'Critical for sound transmission; most commonly affected in ossicular trauma',
    anatomicalDetails: 'Body with short and long processes; 7mm length',
    position: [4.3, 6, -0.6],
    scale: [0.1, 0.1, 0.1],
    rotation: [0, 0, 0],
    color: '#ffffff',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'audiology']
  },

  'stapes-right': {
    id: 'stapes-right',
    name: 'Right Stapes',
    category: 'ear',
    subcategory: 'ossicles',
    side: 'right',
    description: 'Stirrup-shaped ossicle; smallest bone in the human body',
    clinicalSignificance: 'Otosclerosis primarily affects stapes; stapedectomy procedures',
    anatomicalDetails: 'Head, neck, and footplate with anterior and posterior crura; 3.5mm length',
    position: [4.4, 6, -0.7],
    scale: [0.08, 0.08, 0.08],
    rotation: [0, 0, 0],
    color: '#ffffff',
    educationalLevel: 'advanced',
    specialties: ['otolaryngology', 'audiology']
  },

  // UPPER LIMB BONES - Right Side
  'clavicle-right': {
    id: 'clavicle-right',
    name: 'Right Clavicle',
    category: 'upper-limb',
    subcategory: 'shoulder-girdle',
    side: 'right',
    description: 'S-shaped bone connecting the arm to the body',
    clinicalSignificance: 'Most commonly fractured bone; protects neurovascular bundle',
    anatomicalDetails: 'Medial convex and lateral concave curves; acromial and sternal ends',
    position: [3, 0, 2],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'emergency-medicine', 'sports-medicine']
  },

  'scapula-right': {
    id: 'scapula-right',
    name: 'Right Scapula',
    category: 'upper-limb',
    subcategory: 'shoulder-girdle',
    side: 'right',
    description: 'Triangular flat bone forming the posterior shoulder girdle',
    clinicalSignificance: 'Rotator cuff attachments; scapular dyskinesis; fracture patterns',
    anatomicalDetails: 'Body, spine, acromion, coracoid process, glenoid cavity, and borders',
    position: [4, -2, -1],
    scale: [1, 1, 1],
    rotation: [0, 0, -15],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'sports-medicine', 'physical-therapy']
  },

  'humerus-right': {
    id: 'humerus-right',
    name: 'Right Humerus',
    category: 'upper-limb',
    subcategory: 'arm',
    side: 'right',
    description: 'Longest bone of the upper extremity',
    clinicalSignificance: 'Humeral fractures; rotator cuff pathology; spiral groove radial nerve',
    anatomicalDetails: 'Head, neck, greater and lesser tuberosities, shaft, and distal condyles',
    position: [4, -6, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'sports-medicine', 'emergency-medicine']
  },

  'radius-right': {
    id: 'radius-right',
    name: 'Right Radius',
    category: 'upper-limb',
    subcategory: 'forearm',
    side: 'right',
    description: 'Lateral bone of the forearm; primary weight-bearing bone of wrist',
    clinicalSignificance: 'Colles fractures; DRUJ instability; radial head subluxation',
    anatomicalDetails: 'Head, neck, tuberosity, shaft, and styloid process',
    position: [3.5, -10, 0.5],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'hand-surgery', 'emergency-medicine']
  },

  'ulna-right': {
    id: 'ulna-right',
    name: 'Right Ulna',
    category: 'upper-limb',
    subcategory: 'forearm',
    side: 'right',
    description: 'Medial bone of the forearm; forms the elbow joint with humerus',
    clinicalSignificance: 'Olecranon fractures; Monteggia fractures; ulnar nerve compression',
    anatomicalDetails: 'Olecranon, coronoid process, radial notch, shaft, and head',
    position: [4.5, -10, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'hand-surgery', 'emergency-medicine']
  },

  // ===== LOWER LIMB - RIGHT SIDE BONES (Second Installment) =====
  
  'hip-right': {
    id: 'hip-right',
    name: 'Right Hip Bone',
    category: 'pelvis',
    subcategory: 'hip-bones',
    side: 'right',
    description: 'Right innominate bone formed by fusion of ilium, ischium, and pubis',
    clinicalSignificance: 'Forms acetabulum for hip joint; common fracture site in elderly',
    anatomicalDetails: 'Composed of ilium (superior), ischium (posteroinferior), and pubis (anteroinferior)',
    position: [3, -5, 0],
    scale: [1.0, 1.0, 1.0],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'anatomy', 'trauma-surgery']
  },

  'femur-right': {
    id: 'femur-right',
    name: 'Right Femur',
    category: 'lower-limb',
    subcategory: 'thigh',
    side: 'right',
    description: 'Right thighbone; longest and strongest bone in the body',
    clinicalSignificance: 'Common fracture site; femoral neck fractures high mortality in elderly',
    anatomicalDetails: 'Head articulates with acetabulum; condyles form knee joint with tibia',
    position: [3, -8, 0],
    scale: [1.0, 1.0, 1.0],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'anatomy', 'sports-medicine']
  },

  'patella-right': {
    id: 'patella-right',
    name: 'Right Patella',
    category: 'lower-limb',
    subcategory: 'knee',
    side: 'right',
    description: 'Right kneecap; largest sesamoid bone in the body',
    clinicalSignificance: 'Protects knee joint; can dislocate laterally; fractures from direct trauma',
    anatomicalDetails: 'Triangular bone embedded in quadriceps tendon; articulates with femoral trochlea',
    position: [3, -12, 0.5],
    scale: [0.8, 0.8, 0.8],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'sports-medicine', 'anatomy']
  },

  'tibia-right': {
    id: 'tibia-right',
    name: 'Right Tibia',
    category: 'lower-limb',
    subcategory: 'leg',
    side: 'right',
    description: 'Right shinbone; larger medial bone of the leg',
    clinicalSignificance: 'Weight-bearing bone; plateau fractures affect knee; shaft fractures common',
    anatomicalDetails: 'Proximal end forms knee joint; distal end forms ankle joint medially',
    position: [3, -15, 0],
    scale: [1.0, 1.0, 1.0],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'anatomy', 'trauma-surgery']
  },

  'fibula-right': {
    id: 'fibula-right',
    name: 'Right Fibula',
    category: 'lower-limb',
    subcategory: 'leg',
    side: 'right',
    description: 'Right smaller lateral bone of the leg',
    clinicalSignificance: 'Non-weight bearing; lateral malleolus forms ankle mortise; muscle attachments',
    anatomicalDetails: 'Thin bone lateral to tibia; head articulates with tibia proximally',
    position: [3.5, -15, 0],
    scale: [1.0, 1.0, 1.0],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'basic',
    specialties: ['orthopedics', 'anatomy', 'sports-medicine']
  },

  'talus-right': {
    id: 'talus-right',
    name: 'Right Talus',
    category: 'lower-limb',
    subcategory: 'foot-tarsal',
    side: 'right',
    description: 'Right ankle bone connecting leg to foot',
    clinicalSignificance: 'No muscle attachments; poor blood supply; avascular necrosis risk',
    anatomicalDetails: 'Articulates with tibia, fibula, calcaneus, and navicular',
    position: [3, -18, 0],
    scale: [0.8, 0.8, 0.8],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'calcaneus-right': {
    id: 'calcaneus-right',
    name: 'Right Calcaneus',
    category: 'lower-limb',
    subcategory: 'foot-tarsal',
    side: 'right',
    description: 'Right heel bone; largest tarsal bone',
    clinicalSignificance: 'Achilles tendon insertion; calcaneal fractures from falls',
    anatomicalDetails: 'Forms heel; articulates with talus superiorly and cuboid anteriorly',
    position: [3, -18.5, -0.5],
    scale: [1.0, 1.0, 1.0],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'sports-medicine']
  },

  'navicular-right': {
    id: 'navicular-right',
    name: 'Right Navicular',
    category: 'lower-limb',
    subcategory: 'foot-tarsal',
    side: 'right',
    description: 'Right boat-shaped tarsal bone',
    clinicalSignificance: 'Key bone in medial longitudinal arch; stress fractures in athletes',
    anatomicalDetails: 'Articulates with talus posteriorly and three cuneiforms anteriorly',
    position: [3, -19, 0.3],
    scale: [0.7, 0.7, 0.7],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'sports-medicine']
  },

  'cuboid-right': {
    id: 'cuboid-right',
    name: 'Right Cuboid',
    category: 'lower-limb',
    subcategory: 'foot-tarsal',
    side: 'right',
    description: 'Right cube-shaped lateral tarsal bone',
    clinicalSignificance: 'Part of lateral column of foot; peroneus longus groove',
    anatomicalDetails: 'Articulates with calcaneus, lateral cuneiform, and 4th-5th metatarsals',
    position: [3.5, -19, 0],
    scale: [0.7, 0.7, 0.7],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'medial-cuneiform-right': {
    id: 'medial-cuneiform-right',
    name: 'Right Medial Cuneiform',
    category: 'lower-limb',
    subcategory: 'foot-tarsal',
    side: 'right',
    description: 'Right largest cuneiform bone',
    clinicalSignificance: 'Supports medial longitudinal arch; first metatarsal articulation',
    anatomicalDetails: 'Wedge-shaped; articulates with navicular, intermediate cuneiform, and 1st metatarsal',
    position: [2.7, -19.5, 0.2],
    scale: [0.6, 0.6, 0.6],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'intermediate-cuneiform-right': {
    id: 'intermediate-cuneiform-right',
    name: 'Right Intermediate Cuneiform',
    category: 'lower-limb',
    subcategory: 'foot-tarsal',
    side: 'right',
    description: 'Right middle cuneiform bone',
    clinicalSignificance: 'Smallest cuneiform; second metatarsal articulation',
    anatomicalDetails: 'Wedge-shaped; articulates with navicular and 2nd metatarsal',
    position: [3, -19.5, 0.2],
    scale: [0.5, 0.5, 0.5],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'lateral-cuneiform-right': {
    id: 'lateral-cuneiform-right',
    name: 'Right Lateral Cuneiform',
    category: 'lower-limb',
    subcategory: 'foot-tarsal',
    side: 'right',
    description: 'Right lateral cuneiform bone',
    clinicalSignificance: 'Third metatarsal articulation; intermediate size cuneiform',
    anatomicalDetails: 'Wedge-shaped; articulates with navicular, cuboid, and 3rd metatarsal',
    position: [3.3, -19.5, 0.1],
    scale: [0.6, 0.6, 0.6],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'metatarsal-1-right': {
    id: 'metatarsal-1-right',
    name: 'Right 1st Metatarsal',
    category: 'lower-limb',
    subcategory: 'foot-metatarsal',
    side: 'right',
    description: 'Right first metatarsal bone (big toe)',
    clinicalSignificance: 'Thickest metatarsal; bears most weight; bunion formation site',
    anatomicalDetails: 'Articulates with medial cuneiform proximally and proximal phalanx distally',
    position: [2.7, -20.5, 0.1],
    scale: [0.8, 0.8, 0.8],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'sports-medicine']
  },

  'metatarsal-2-right': {
    id: 'metatarsal-2-right',
    name: 'Right 2nd Metatarsal',
    category: 'lower-limb',
    subcategory: 'foot-metatarsal',
    side: 'right',
    description: 'Right second metatarsal bone',
    clinicalSignificance: 'Longest metatarsal; march fracture site; Morton neuroma',
    anatomicalDetails: 'Articulates with intermediate cuneiform and second toe phalanges',
    position: [3, -20.5, 0.1],
    scale: [0.7, 0.7, 0.7],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'sports-medicine']
  },

  'metatarsal-3-right': {
    id: 'metatarsal-3-right',
    name: 'Right 3rd Metatarsal',
    category: 'lower-limb',
    subcategory: 'foot-metatarsal',
    side: 'right',
    description: 'Right third metatarsal bone',
    clinicalSignificance: 'Central metatarsal; stress fracture risk in athletes',
    anatomicalDetails: 'Articulates with lateral cuneiform and third toe phalanges',
    position: [3.3, -20.5, 0.1],
    scale: [0.7, 0.7, 0.7],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'sports-medicine']
  },

  'metatarsal-4-right': {
    id: 'metatarsal-4-right',
    name: 'Right 4th Metatarsal',
    category: 'lower-limb',
    subcategory: 'foot-metatarsal',
    side: 'right',
    description: 'Right fourth metatarsal bone',
    clinicalSignificance: 'Fourth toe support; Morton neuroma between 3rd and 4th',
    anatomicalDetails: 'Articulates with cuboid and fourth toe phalanges',
    position: [3.6, -20.5, 0],
    scale: [0.7, 0.7, 0.7],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'metatarsal-5-right': {
    id: 'metatarsal-5-right',
    name: 'Right 5th Metatarsal',
    category: 'lower-limb',
    subcategory: 'foot-metatarsal',
    side: 'right',
    description: 'Right fifth metatarsal bone (little toe)',
    clinicalSignificance: 'Jones fracture site; peroneus brevis insertion; lateral foot support',
    anatomicalDetails: 'Articulates with cuboid and fifth toe phalanges; prominent base',
    position: [3.9, -20.5, 0],
    scale: [0.7, 0.7, 0.7],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'sports-medicine']
  },

  'proximal-phalanx-great-toe-right': {
    id: 'proximal-phalanx-great-toe-right',
    name: 'Right Great Toe Proximal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right proximal phalanx of the big toe',
    clinicalSignificance: 'Largest toe phalanx; hallux valgus deformity; gout attacks',
    anatomicalDetails: 'Only has two phalanges (proximal and distal); thickest toe bone',
    position: [2.7, -21.5, 0.1],
    scale: [0.6, 0.6, 0.6],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'rheumatology']
  },

  'distal-phalanx-great-toe-right': {
    id: 'distal-phalanx-great-toe-right',
    name: 'Right Great Toe Distal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right distal phalanx of the big toe',
    clinicalSignificance: 'Nail bed support; ingrown toenail complications',
    anatomicalDetails: 'Terminal bone of great toe; supports nail and toe tip',
    position: [2.7, -22.2, 0.1],
    scale: [0.5, 0.5, 0.5],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'dermatology']
  },

  'proximal-phalanx-2nd-toe-right': {
    id: 'proximal-phalanx-2nd-toe-right',
    name: 'Right 2nd Toe Proximal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right proximal phalanx of the second toe',
    clinicalSignificance: 'Hammer toe deformity; claw toe formation',
    anatomicalDetails: 'First of three phalanges in second toe',
    position: [3, -21.5, 0.1],
    scale: [0.5, 0.5, 0.5],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'middle-phalanx-2nd-toe-right': {
    id: 'middle-phalanx-2nd-toe-right',
    name: 'Right 2nd Toe Middle Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right middle phalanx of the second toe',
    clinicalSignificance: 'Central bone in hammer toe deformity',
    anatomicalDetails: 'Intermediate bone of second toe',
    position: [3, -22, 0.1],
    scale: [0.4, 0.4, 0.4],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'distal-phalanx-2nd-toe-right': {
    id: 'distal-phalanx-2nd-toe-right',
    name: 'Right 2nd Toe Distal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right distal phalanx of the second toe',
    clinicalSignificance: 'Terminal bone; nail support',
    anatomicalDetails: 'Final bone of second toe',
    position: [3, -22.4, 0.1],
    scale: [0.3, 0.3, 0.3],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'proximal-phalanx-3rd-toe-right': {
    id: 'proximal-phalanx-3rd-toe-right',
    name: 'Right 3rd Toe Proximal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right proximal phalanx of the third toe',
    clinicalSignificance: 'Middle toe deformities; pressure point formation',
    anatomicalDetails: 'First of three phalanges in third toe',
    position: [3.3, -21.5, 0.1],
    scale: [0.5, 0.5, 0.5],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'middle-phalanx-3rd-toe-right': {
    id: 'middle-phalanx-3rd-toe-right',
    name: 'Right 3rd Toe Middle Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right middle phalanx of the third toe',
    clinicalSignificance: 'Intermediate bone in toe deformities',
    anatomicalDetails: 'Central bone of third toe',
    position: [3.3, -22, 0.1],
    scale: [0.4, 0.4, 0.4],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'distal-phalanx-3rd-toe-right': {
    id: 'distal-phalanx-3rd-toe-right',
    name: 'Right 3rd Toe Distal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right distal phalanx of the third toe',
    clinicalSignificance: 'Terminal bone; nail and soft tissue support',
    anatomicalDetails: 'Final bone of third toe',
    position: [3.3, -22.4, 0.1],
    scale: [0.3, 0.3, 0.3],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'proximal-phalanx-4th-toe-right': {
    id: 'proximal-phalanx-4th-toe-right',
    name: 'Right 4th Toe Proximal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right proximal phalanx of the fourth toe',
    clinicalSignificance: 'Lesser toe deformities; pressure points',
    anatomicalDetails: 'First of three phalanges in fourth toe',
    position: [3.6, -21.5, 0],
    scale: [0.5, 0.5, 0.5],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'middle-phalanx-4th-toe-right': {
    id: 'middle-phalanx-4th-toe-right',
    name: 'Right 4th Toe Middle Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right middle phalanx of the fourth toe',
    clinicalSignificance: 'Central component of lesser toe deformities',
    anatomicalDetails: 'Intermediate bone of fourth toe',
    position: [3.6, -22, 0],
    scale: [0.4, 0.4, 0.4],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'distal-phalanx-4th-toe-right': {
    id: 'distal-phalanx-4th-toe-right',
    name: 'Right 4th Toe Distal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right distal phalanx of the fourth toe',
    clinicalSignificance: 'Terminal segment; nail bed support',
    anatomicalDetails: 'Final bone of fourth toe',
    position: [3.6, -22.4, 0],
    scale: [0.3, 0.3, 0.3],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'proximal-phalanx-5th-toe-right': {
    id: 'proximal-phalanx-5th-toe-right',
    name: 'Right 5th Toe Proximal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right proximal phalanx of the fifth toe (little toe)',
    clinicalSignificance: 'Smallest toe; bunionette formation; lateral foot trauma',
    anatomicalDetails: 'First bone of little toe; often has only two phalanges',
    position: [3.9, -21.5, 0],
    scale: [0.4, 0.4, 0.4],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'intermediate',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'middle-phalanx-5th-toe-right': {
    id: 'middle-phalanx-5th-toe-right',
    name: 'Right 5th Toe Middle Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right middle phalanx of the fifth toe',
    clinicalSignificance: 'Often fused or absent; variable anatomy',
    anatomicalDetails: 'May be rudimentary or absent in some individuals',
    position: [3.9, -22, 0],
    scale: [0.3, 0.3, 0.3],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },

  'distal-phalanx-5th-toe-right': {
    id: 'distal-phalanx-5th-toe-right',
    name: 'Right 5th Toe Distal Phalanx',
    category: 'lower-limb',
    subcategory: 'foot-phalanges',
    side: 'right',
    description: 'Right distal phalanx of the fifth toe',
    clinicalSignificance: 'Terminal bone of little toe; nail support',
    anatomicalDetails: 'Final bone of fifth toe; often small',
    position: [3.9, -22.3, 0],
    scale: [0.3, 0.3, 0.3],
    rotation: [0, 0, 0],
    color: '#f4f1e8',
    educationalLevel: 'advanced',
    specialties: ['orthopedics', 'podiatry', 'anatomy']
  },
};

export const BONE_CATEGORIES = {
  'skull': {
    name: 'Skull',
    description: 'Cranial and facial bones protecting the brain and sensory organs',
    color: '#3b82f6',
    bones: Object.keys(BONE_CATALOG).filter(key => BONE_CATALOG[key].category === 'skull')
  },
  'vertebrae': {
    name: 'Vertebrae',
    description: 'Segmented bones forming the spinal column',
    color: '#10b981',
    bones: Object.keys(BONE_CATALOG).filter(key => BONE_CATALOG[key].category === 'vertebrae')
  },
  'upper-limb': {
    name: 'Upper Limb',
    description: 'Bones of the arms, forearms, and hands',
    color: '#f59e0b',
    bones: Object.keys(BONE_CATALOG).filter(key => BONE_CATALOG[key].category === 'upper-limb')
  },
  'lower-limb': {
    name: 'Lower Limb',
    description: 'Bones of the thighs, legs, and feet',
    color: '#ef4444',
    bones: Object.keys(BONE_CATALOG).filter(key => BONE_CATALOG[key].category === 'lower-limb')
  },
  'thorax': {
    name: 'Thorax',
    description: 'Chest bones including ribs and sternum',
    color: '#8b5cf6',
    bones: Object.keys(BONE_CATALOG).filter(key => BONE_CATALOG[key].category === 'thorax')
  },
  'pelvis': {
    name: 'Pelvis',
    description: 'Pelvic bones and sacral vertebrae',
    color: '#06b6d4',
    bones: Object.keys(BONE_CATALOG).filter(key => BONE_CATALOG[key].category === 'pelvis')
  },
  'ear': {
    name: 'Ear Ossicles',
    description: 'Tiny bones of the middle ear',
    color: '#84cc16',
    bones: Object.keys(BONE_CATALOG).filter(key => BONE_CATALOG[key].category === 'ear')
  },
  'neck': {
    name: 'Neck',
    description: 'Hyoid and other neck bones',
    color: '#f97316',
    bones: Object.keys(BONE_CATALOG).filter(key => BONE_CATALOG[key].category === 'neck')
  }
};

export const EDUCATIONAL_HOTSPOTS: Record<string, Array<{
  position: [number, number, number];
  title: string;
  description: string;
  type: 'anatomy' | 'clinical' | 'function';
  details?: string;
}>> = {
  'femur-left': [
    {
      position: [0, 1.5, 0],
      title: 'Femoral Head',
      description: 'Ball-shaped proximal end that articulates with the acetabulum',
      type: 'anatomy',
      details: 'The femoral head is covered with articular cartilage except for the fovea capitis where the ligamentum teres attaches.'
    },
    {
      position: [0, -1.5, 0],
      title: 'Femoral Condyles',
      description: 'Distal articular surfaces for knee joint formation',
      type: 'anatomy',
      details: 'Medial and lateral condyles articulate with the tibia and menisci to form the knee joint.'
    },
    {
      position: [0.3, 1.2, 0],
      title: 'Greater Trochanter',
      description: 'Muscle attachment site for hip abductors',
      type: 'function',
      details: 'Site of attachment for gluteus medius, gluteus minimus, and other hip stabilizing muscles.'
    }
  ],
  'humerus-left': [
    {
      position: [0, 1.8, 0],
      title: 'Humeral Head',
      description: 'Proximal articular surface forming shoulder joint',
      type: 'anatomy',
      details: 'Forms ball-and-socket joint with glenoid fossa of scapula.'
    },
    {
      position: [0, -1.5, 0.2],
      title: 'Capitulum',
      description: 'Lateral condyle articulating with radius',
      type: 'anatomy',
      details: 'Smooth, rounded surface that articulates with the radial head during elbow flexion.'
    }
  ],
  'skull-frontal': [
    {
      position: [0, 0.5, 0.8],
      title: 'Frontal Sinuses',
      description: 'Air-filled spaces reducing skull weight',
      type: 'anatomy',
      details: 'Paired sinuses that can become infected causing frontal headaches.'
    },
    {
      position: [0, -0.3, 0.6],
      title: 'Supraorbital Margin',
      description: 'Protective ridge above eye socket',
      type: 'function',
      details: 'Provides protection for the eye and attachment for corrugator supercilii muscle.'
    }
  ],
  'vertebra-c1': [
    {
      position: [0, 0, 0.3],
      title: 'Anterior Arch',
      description: 'Articulation site for odontoid process',
      type: 'anatomy',
      details: 'Forms synovial joint with dens of C2, allowing head rotation.'
    },
    {
      position: [0, 0, -0.3],
      title: 'Posterior Arch',
      description: 'Houses vertebral artery groove',
      type: 'clinical',
      details: 'Vertebral artery passes here - important during cervical manipulation.'
    }
  ],
  'tibia-left': [
    {
      position: [0, 1.5, 0.3],
      title: 'Tibial Plateau',
      description: 'Weight-bearing surface of knee joint',
      type: 'function',
      details: 'Medial and lateral plateaus support body weight and distribute forces.'
    },
    {
      position: [0, -1.8, 0],
      title: 'Medial Malleolus',
      description: 'Ankle joint stabilizer',
      type: 'anatomy',
      details: 'Forms medial aspect of ankle mortise, preventing excessive ankle eversion.'
    }
  ]
};

export const MUSCLE_ATTACHMENTS: Record<string, Array<{
  position: [number, number, number];
  muscle: string;
  type: 'origin' | 'insertion';
}>> = {
  'femur-left': [
    { position: [0.3, 1.2, 0], muscle: 'Gluteus Medius', type: 'insertion' },
    { position: [0.2, 0.8, 0], muscle: 'Gluteus Minimus', type: 'insertion' },
    { position: [0, 0, 0.2], muscle: 'Vastus Lateralis', type: 'origin' },
    { position: [0, 0, -0.2], muscle: 'Vastus Medialis', type: 'origin' },
    { position: [0, -0.5, 0.1], muscle: 'Gastrocnemius', type: 'origin' }
  ],
  'humerus-left': [
    { position: [0.2, 0.8, 0], muscle: 'Deltoid', type: 'insertion' },
    { position: [0, 0.3, 0.2], muscle: 'Pectoralis Major', type: 'insertion' },
    { position: [0, 0.3, -0.2], muscle: 'Latissimus Dorsi', type: 'insertion' },
    { position: [0, -0.8, 0.1], muscle: 'Brachialis', type: 'origin' },
    { position: [0, -0.5, -0.1], muscle: 'Triceps Brachii', type: 'origin' }
  ],
  'tibia-left': [
    { position: [0.2, 1.0, 0.3], muscle: 'Semimembranosus', type: 'insertion' },
    { position: [0.3, 0.8, 0.3], muscle: 'Sartorius', type: 'insertion' },
    { position: [0.3, 0.6, 0.3], muscle: 'Gracilis', type: 'insertion' },
    { position: [0, 0, 0.3], muscle: 'Tibialis Anterior', type: 'origin' },
    { position: [0, -0.5, -0.2], muscle: 'Soleus', type: 'origin' }
  ],
  'scapula-left': [
    { position: [0, 0.8, 0], muscle: 'Deltoid', type: 'origin' },
    { position: [-0.3, 0.5, 0], muscle: 'Supraspinatus', type: 'origin' },
    { position: [-0.3, 0, 0], muscle: 'Infraspinatus', type: 'origin' },
    { position: [-0.3, -0.5, 0], muscle: 'Teres Minor', type: 'origin' },
    { position: [0.2, -0.8, 0], muscle: 'Triceps Brachii', type: 'origin' }
  ]
};

export const CLINICAL_CORRELATIONS: Record<string, Array<{
  condition: string;
  description: string;
  significance: string;
}>> = {
  'femur-left': [
    {
      condition: 'Femoral Neck Fracture',
      description: 'Common fracture in elderly due to osteoporosis, often from falls',
      significance: 'High morbidity and mortality; requires surgical intervention'
    },
    {
      condition: 'Avascular Necrosis',
      description: 'Death of bone tissue due to poor blood supply to femoral head',
      significance: 'Can lead to collapse of femoral head and need for joint replacement'
    }
  ],
  'humerus-left': [
    {
      condition: 'Midshaft Fracture',
      description: 'Often associated with radial nerve injury',
      significance: 'Can cause wrist drop and loss of thumb extension'
    },
    {
      condition: 'Supracondylar Fracture',
      description: 'Most common elbow fracture in children',
      significance: 'Risk of compartment syndrome and vascular injury'
    }
  ],
  'skull-frontal': [
    {
      condition: 'Frontal Sinusitis',
      description: 'Inflammation of frontal sinuses causing headache',
      significance: 'Can lead to complications like brain abscess if untreated'
    },
    {
      condition: 'Frontal Bone Fracture',
      description: 'High-energy trauma can fracture frontal bone',
      significance: 'May involve brain injury and require neurosurgical evaluation'
    }
  ],
  'vertebra-c1': [
    {
      condition: 'Jefferson Fracture',
      description: 'Burst fracture of C1 from axial loading',
      significance: 'Potentially unstable; requires careful management'
    },
    {
      condition: 'Atlanto-occipital Dislocation',
      description: 'Separation between skull and C1',
      significance: 'Often fatal injury; requires immediate stabilization'
    }
  ],
  'tibia-left': [
    {
      condition: 'Tibial Plateau Fracture',
      description: 'Fracture of weight-bearing surface, often from car accidents',
      significance: 'Can lead to post-traumatic arthritis and knee instability'
    },
    {
      condition: 'Compartment Syndrome',
      description: 'Increased pressure in leg compartments after tibial fracture',
      significance: 'Emergency requiring immediate fasciotomy to prevent necrosis'
    }
  ]
};
