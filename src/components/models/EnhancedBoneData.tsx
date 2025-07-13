import { EnhancedBoneData } from './UniversalBoneModel';

// Enhanced Femur Anatomical Data with Netter Atlas accuracy
export const ENHANCED_FEMUR_DATA: EnhancedBoneData = {
  // Base data from BonesCatalog
  id: 'femur-left',
  name: 'Left Femur',
  category: 'lower-limb',
  subcategory: 'thigh',
  side: 'left',
  description: 'Longest and strongest bone in the human body, extending from hip to knee',
  clinicalSignificance: 'Weight-bearing bone; common fracture sites include neck, shaft, and supracondylar region',
  anatomicalDetails: 'Consists of head, neck, greater and lesser trochanters, shaft, and distal condyles',
  position: [-2, -15, 0],
  scale: [1, 1, 1],
  rotation: [0, 0, 0],
  color: '#f4f1e8',
  educationalLevel: 'basic',
  specialties: ['orthopedics', 'trauma-surgery', 'geriatrics', 'sports-medicine'],

  // Enhanced anatomical features
  bonySulci: [
    {
      name: 'Spiral Line (Linea Aspera Continuation)',
      description: 'Curved ridge extending from linea aspera around the upper third of posterior shaft',
      position: [-0.1, 0.8, -0.35],
      significance: 'Attachment site for vastus medialis and adductor magnus; important surgical landmark',
      clinicalNote: 'Used for muscle reattachment during femoral shaft repair'
    },
    {
      name: 'Gluteal Tuberosity Groove',
      description: 'Rough, elongated area on posterior aspect of upper femur',
      position: [0.25, 1.1, -0.25],
      significance: 'Primary insertion site for gluteus maximus muscle; hip extension power',
      clinicalNote: 'Prominent in athletes; enlarges with heavy lifting activities'
    },
    {
      name: 'Nutrient Foramen Groove',
      description: 'Oblique channel in middle third of posterior shaft, directed proximally',
      position: [0.05, 0.2, -0.3],
      significance: 'Entry point for nutrient artery; critical for bone viability during healing',
      clinicalNote: 'Must be preserved during intramedullary nailing procedures'
    },
    {
      name: 'Intercondylar Groove (Posterior)',
      description: 'Deep depression between medial and lateral condyles posteriorly',
      position: [0, -1.7, -0.4],
      significance: 'Houses cruciate ligaments; contains intercondylar vessels and nerves',
      clinicalNote: 'Site of posterior cruciate ligament avulsion fractures'
    },
    {
      name: 'Adductor Tubercle',
      description: 'Small prominence on medial supracondylar line',
      position: [-0.15, -1.2, -0.1],
      significance: 'Insertion point for adductor magnus tendon',
      clinicalNote: 'Palpable landmark for medial knee approach surgery'
    }
  ],

  vascularGrooves: [
    {
      name: 'Nutrient Foramen (Primary)',
      description: 'Large foramen in middle third of posterior shaft, posteromedial aspect',
      position: [0.08, 0.2, -0.28],
      vessel: 'Nutrient artery from perforating branch of profunda femoris',
      significance: 'Supplies 70% of cortical bone blood flow; critical for fracture healing',
      pathology: 'Compromised in avascular necrosis and delayed union'
    },
    {
      name: 'Perforating Vessel Grooves',
      description: 'Multiple small channels along linea aspera for perforating arteries',
      position: [0, 0.5, -0.38],
      vessel: 'First, second, and third perforating arteries from profunda femoris',
      significance: 'Secondary blood supply to cortical bone and surrounding muscles',
      pathology: 'Damaged in high-energy trauma causing compartment syndrome'
    },
    {
      name: 'Metaphyseal Vascular Channels (Proximal)',
      description: 'Network of small foramina near femoral neck and trochanters',
      position: [0.1, 1.4, 0.1],
      vessel: 'Metaphyseal arteries from medial and lateral circumflex femoral arteries',
      significance: 'Blood supply to growing bone in children; collateral circulation in adults',
      pathology: 'Disrupted in femoral neck fractures leading to avascular necrosis'
    },
    {
      name: 'Metaphyseal Vascular Channels (Distal)',
      description: 'Foramina around distal metaphysis near condyles',
      position: [0, -1.5, 0.2],
      vessel: 'Genicular arteries and muscular branches',
      significance: 'Blood supply to distal femur and knee joint',
      pathology: 'Important in supracondylar fracture healing'
    }
  ],

  shaftFeatures: [
    {
      name: 'Linea Aspera (Medial Lip)',
      description: 'Prominent medial ridge of the posterior femoral shaft',
      position: [-0.08, 0.3, -0.4],
      significance: 'Attachment for adductor longus, adductor brevis, and adductor magnus',
      texture: 'Rough, elevated bone surface with multiple muscle fiber impressions'
    },
    {
      name: 'Linea Aspera (Lateral Lip)',
      description: 'Prominent lateral ridge of the posterior femoral shaft',
      position: [0.08, 0.3, -0.4],
      significance: 'Origin for vastus lateralis and attachment for gluteus maximus',
      texture: 'Sharp, well-defined ridge more prominent than medial lip'
    },
    {
      name: 'Pectineal Line',
      description: 'Upper medial continuation of linea aspera extending to lesser trochanter',
      position: [-0.12, 1.0, -0.2],
      significance: 'Attachment site for pectineus muscle',
      texture: 'Smooth ridge becoming rougher distally'
    },
    {
      name: 'Gluteal Tuberosity',
      description: 'Upper lateral continuation of linea aspera, rough elevated area',
      position: [0.3, 1.0, -0.15],
      significance: 'Insertion of gluteus maximus muscle; hip stabilization',
      texture: 'Very rough surface with prominent muscle attachment marks'
    },
    {
      name: 'Medial Supracondylar Line',
      description: 'Lower medial continuation of linea aspera toward medial condyle',
      position: [-0.15, -0.8, -0.25],
      significance: 'Origin for vastus medialis; attachment for adductor magnus',
      texture: 'Gradually smoothing ridge'
    },
    {
      name: 'Lateral Supracondylar Line',
      description: 'Lower lateral continuation toward lateral condyle',
      position: [0.15, -0.8, -0.25],
      significance: 'Origin for short head of biceps femoris; attachment for lateral intermuscular septum',
      texture: 'Sharp ridge with muscle fiber impressions'
    },
    {
      name: 'Anterior Surface',
      description: 'Smooth anterior aspect of femoral shaft',
      position: [0, 0.2, 0.3],
      significance: 'Origin for vastus intermedius muscle',
      texture: 'Relatively smooth with subtle muscle attachment areas'
    },
    {
      name: 'Medial Surface',
      description: 'Smooth medial aspect between linea aspera and anterior border',
      position: [-0.25, 0.2, 0],
      significance: 'Relatively free of muscle attachments; surgical approach site',
      texture: 'Smooth cortical bone surface'
    },
    {
      name: 'Lateral Surface',
      description: 'Lateral aspect between linea aspera and anterior border',
      position: [0.25, 0.2, 0],
      significance: 'Covered by vastus lateralis muscle',
      texture: 'Smooth with subtle vastus lateralis origin markings'
    }
  ],

  ligamentalAttachments: [
    {
      name: 'Ligamentum Teres (Round Ligament)',
      description: 'Short, strong ligament from fovea capitis to acetabular notch',
      position: [0.12, 1.85, 0.08],
      attachment: 'Fovea capitis femoris (small depression on femoral head)',
      function: 'Stabilizes hip joint; carries artery to femoral head in children',
      pathology: 'Torn in hip dislocations; carries risk of avascular necrosis'
    },
    {
      name: 'Hip Joint Capsule (Anterior)',
      description: 'Fibrous capsule attachment around femoral neck anteriorly',
      position: [0.1, 1.6, 0.25],
      attachment: 'Intertrochanteric line extending to base of femoral neck',
      function: 'Maintains synovial environment; provides joint stability',
      pathology: 'Damaged in femoral neck fractures affecting healing'
    },
    {
      name: 'Hip Joint Capsule (Posterior)',
      description: 'Posterior capsular attachment to femoral neck',
      position: [0.1, 1.5, -0.2],
      attachment: 'Intertrochanteric crest, proximal to neck junction',
      function: 'Posterior hip stability; limits hyperextension',
      pathology: 'Site of posterior hip dislocation'
    },
    {
      name: 'Medial Collateral Ligament (Femoral Attachment)',
      description: 'Strong medial knee stabilizer attachment',
      position: [-0.25, -1.75, 0.1],
      attachment: 'Medial epicondyle of femur',
      function: 'Prevents valgus stress; stabilizes medial knee',
      pathology: 'Torn in knee valgus injuries; "unhappy triad"'
    },
    {
      name: 'Lateral Collateral Ligament (Femoral Attachment)',
      description: 'Lateral knee stabilizer attachment',
      position: [0.25, -1.75, 0.05],
      attachment: 'Lateral epicondyle of femur',
      function: 'Prevents varus stress; lateral knee stability',
      pathology: 'Less commonly injured than medial collateral ligament'
    },
    {
      name: 'Posterior Cruciate Ligament',
      description: 'Primary posterior knee stabilizer',
      position: [0.05, -1.8, -0.35],
      attachment: 'Lateral aspect of medial condyle in intercondylar notch',
      function: 'Prevents posterior translation of tibia on femur',
      pathology: 'Torn in dashboard injuries; posterior knee instability'
    },
    {
      name: 'Anterior Cruciate Ligament',
      description: 'Primary anterior knee stabilizer',
      position: [-0.05, -1.8, -0.25],
      attachment: 'Posteromedial aspect of lateral condyle',
      function: 'Prevents anterior translation and internal rotation of tibia',
      pathology: 'Most commonly torn knee ligament; sports injuries'
    }
  ],

  muscularAttachments: [
    {
      name: 'Gluteus Maximus',
      position: [0.32, 1.05, -0.2],
      type: 'insertion',
      attachment: 'Gluteal tuberosity and iliotibial tract',
      function: 'Hip extension, external rotation; stair climbing, rising from sitting',
      innervation: 'Inferior gluteal nerve (L5, S1, S2)'
    },
    {
      name: 'Gluteus Medius',
      position: [0.35, 1.35, 0.05],
      type: 'insertion',
      attachment: 'Lateral surface of greater trochanter',
      function: 'Hip abduction; prevents pelvic drop during single-leg stance',
      innervation: 'Superior gluteal nerve (L4, L5, S1)'
    },
    {
      name: 'Gluteus Minimus',
      position: [0.25, 1.25, 0.15],
      type: 'insertion',
      attachment: 'Anterior border of greater trochanter',
      function: 'Hip abduction and internal rotation',
      innervation: 'Superior gluteal nerve (L4, L5, S1)'
    },
    {
      name: 'Piriformis',
      position: [0.15, 1.15, -0.15],
      type: 'insertion',
      attachment: 'Superior border of greater trochanter',
      function: 'Hip external rotation; deep hip stabilizer',
      innervation: 'Nerve to piriformis (S1, S2)'
    },
    {
      name: 'Iliopsoas',
      position: [-0.15, 1.0, 0.1],
      type: 'insertion',
      attachment: 'Lesser trochanter',
      function: 'Hip flexion; primary hip flexor muscle',
      innervation: 'Femoral nerve (L2, L3, L4) and nerve to psoas'
    },
    {
      name: 'Adductor Magnus',
      position: [-0.1, 0.4, -0.42],
      type: 'insertion',
      attachment: 'Medial lip of linea aspera and adductor tubercle',
      function: 'Hip adduction and extension; thigh stabilization',
      innervation: 'Obturator nerve and sciatic nerve'
    },
    {
      name: 'Adductor Longus',
      position: [-0.08, 0.8, -0.38],
      type: 'insertion',
      attachment: 'Middle third of medial lip of linea aspera',
      function: 'Hip adduction and flexion',
      innervation: 'Obturator nerve (L2, L3, L4)'
    },
    {
      name: 'Adductor Brevis',
      position: [-0.06, 1.2, -0.35],
      type: 'insertion',
      attachment: 'Upper third of medial lip of linea aspera',
      function: 'Hip adduction and flexion',
      innervation: 'Obturator nerve (L2, L3, L4)'
    },
    {
      name: 'Vastus Lateralis',
      position: [0.12, 0.2, -0.35],
      type: 'origin',
      attachment: 'Lateral lip of linea aspera and greater trochanter',
      function: 'Knee extension; largest component of quadriceps',
      innervation: 'Femoral nerve (L2, L3, L4)'
    },
    {
      name: 'Vastus Medialis',
      position: [-0.18, -0.6, -0.22],
      type: 'origin',
      attachment: 'Medial supracondylar line and medial lip of linea aspera',
      function: 'Knee extension; patellar stabilization (VMO component)',
      innervation: 'Femoral nerve (L2, L3, L4)'
    },
    {
      name: 'Vastus Intermedius',
      position: [0, 0.3, 0.25],
      type: 'origin',
      attachment: 'Anterior and lateral surfaces of femoral shaft',
      function: 'Knee extension; deep quadriceps component',
      innervation: 'Femoral nerve (L2, L3, L4)'
    },
    {
      name: 'Biceps Femoris (Short Head)',
      position: [0.18, -0.9, -0.28],
      type: 'origin',
      attachment: 'Lateral supracondylar line and lateral lip of linea aspera',
      function: 'Knee flexion and external rotation',
      innervation: 'Common peroneal division of sciatic nerve'
    },
    {
      name: 'Gastrocnemius (Medial Head)',
      position: [-0.22, -1.68, -0.25],
      type: 'origin',
      attachment: 'Posterior aspect of medial condyle above medial epicondyle',
      function: 'Knee flexion and plantar flexion of ankle',
      innervation: 'Tibial nerve (S1, S2)'
    },
    {
      name: 'Gastrocnemius (Lateral Head)',
      position: [0.22, -1.68, -0.25],
      type: 'origin',
      attachment: 'Posterior aspect of lateral condyle above lateral epicondyle',
      function: 'Knee flexion and plantar flexion of ankle',
      innervation: 'Tibial nerve (S1, S2)'
    },
    {
      name: 'Plantaris',
      position: [0.15, -1.55, -0.3],
      type: 'origin',
      attachment: 'Lower part of lateral supracondylar line',
      function: 'Weak knee flexion and plantar flexion',
      innervation: 'Tibial nerve (S1, S2)'
    },
    {
      name: 'Popliteus',
      position: [0.28, -1.72, -0.15],
      type: 'origin',
      attachment: 'Lateral condyle in groove below lateral epicondyle',
      function: 'Unlocks knee from extension; internal rotation of tibia',
      innervation: 'Tibial nerve (L4, L5, S1)'
    }
  ],

  majorParts: [
    {
      name: 'Femoral Head',
      description: 'Spherical articular surface forming ball of ball-and-socket hip joint',
      position: [0.15, 1.8, 0.05],
      significance: 'Weight-bearing surface; covered with articular cartilage except fovea',
      variations: 'Size varies with body habitus; larger in males'
    },
    {
      name: 'Femoral Neck',
      description: 'Connects femoral head to shaft at 125° angle (angle of inclination)',
      position: [0.08, 1.55, 0],
      significance: 'Vascular watershed area; common fracture site in elderly',
      variations: 'Angle decreases with age (coxa vara); increases in children'
    },
    {
      name: 'Fovea Capitis',
      description: 'Small depression on femoral head for ligamentum teres attachment',
      position: [0.22, 1.82, 0.08],
      significance: 'Non-articular area; contains blood vessels in children',
      variations: 'May be absent or very small in some individuals'
    },
    {
      name: 'Greater Trochanter',
      description: 'Large, prominent lateral projection for muscle attachment',
      position: [0.45, 1.3, 0],
      significance: 'Palpable landmark; hip abductor muscle attachments',
      variations: 'More prominent in males; varies with muscle development'
    },
    {
      name: 'Lesser Trochanter',
      description: 'Smaller posteromedial projection below neck',
      position: [-0.18, 1.05, -0.12],
      significance: 'Iliopsoas insertion; important surgical landmark',
      variations: 'Size correlates with hip flexor strength'
    },
    {
      name: 'Intertrochanteric Line',
      description: 'Anterior ridge connecting trochanters',
      position: [0.12, 1.18, 0.22],
      significance: 'Hip joint capsule attachment; surgical approach landmark',
      variations: 'May be very prominent or subtle'
    },
    {
      name: 'Intertrochanteric Crest',
      description: 'Posterior ridge connecting trochanters with quadrate tubercle',
      position: [0.15, 1.18, -0.28],
      significance: 'Muscle attachments; posterior hip joint capsule',
      variations: 'Quadrate tubercle prominence varies'
    },
    {
      name: 'Femoral Shaft (Body)',
      description: 'Long cylindrical portion with slight anterior bow',
      position: [0, 0.2, 0],
      significance: 'Weight transmission; muscle origins and insertions',
      variations: 'Length varies significantly; bow angle individual'
    },
    {
      name: 'Medial Condyle',
      description: 'Larger, more prominent medial articular surface',
      position: [-0.32, -1.75, 0.05],
      significance: 'Primary weight-bearing surface of knee; ACL attachment',
      variations: 'Size proportional to body weight'
    },
    {
      name: 'Lateral Condyle',
      description: 'Smaller lateral articular surface, more prominent anteriorly',
      position: [0.32, -1.75, 0.05],
      significance: 'Weight-bearing; PCL and LCL attachments',
      variations: 'Shape varies with knee mechanics'
    },
    {
      name: 'Medial Epicondyle',
      description: 'Medial bony prominence above condyle',
      position: [-0.35, -1.65, 0.08],
      significance: 'MCL attachment; adductor tubercle location',
      variations: 'Prominence varies with ligament stress'
    },
    {
      name: 'Lateral Epicondyle',
      description: 'Lateral bony prominence above condyle',
      position: [0.35, -1.65, 0.08],
      significance: 'LCL attachment; popliteus groove location',
      variations: 'May have prominent groove for popliteus'
    },
    {
      name: 'Intercondylar Notch (Fossa)',
      description: 'Deep depression between condyles posteriorly',
      position: [0, -1.78, -0.35],
      significance: 'Cruciate ligament attachments; synovial membrane reflection',
      variations: 'Depth varies; narrow notch may predispose to ACL injury'
    },
    {
      name: 'Patellar Surface (Trochlear Groove)',
      description: 'Anterior articulating surface for patella with central groove',
      position: [0, -1.58, 0.32],
      significance: 'Patellofemoral joint; tracking determines knee function',
      variations: 'Groove depth varies; shallow groove causes patellar instability'
    }
  ],

  clinicalCorrelations: [
    {
      condition: 'Femoral Neck Fracture',
      description: 'Intracapsular fracture common in elderly with osteoporosis',
      mechanism: 'Low-energy fall, typically from standing height',
      complications: 'Avascular necrosis (15-30%), nonunion, loss of reduction',
      treatment: 'Hemiarthroplasty or total hip replacement; ORIF in young patients',
      prognosis: 'Good with appropriate treatment; mortality risk in elderly'
    },
    {
      condition: 'Intertrochanteric Fracture',
      description: 'Extracapsular fracture through trochanteric region',
      mechanism: 'Fall on greater trochanter; osteoporotic bone',
      complications: 'Malunion, coxa vara, implant failure, leg length discrepancy',
      treatment: 'Sliding hip screw or intramedullary nail fixation',
      prognosis: 'Generally good healing; lower AVN risk than neck fractures'
    },
    {
      condition: 'Femoral Shaft Fracture',
      description: 'High-energy fracture of femoral diaphysis',
      mechanism: 'Motor vehicle accident, sports injury, pathological fracture',
      complications: 'Fat embolism syndrome, acute compartment syndrome, malunion',
      treatment: 'Intramedullary nailing (gold standard); plate fixation in select cases',
      prognosis: 'Excellent with appropriate treatment; early mobilization important'
    },
    {
      condition: 'Supracondylar Femur Fracture',
      description: 'Fracture in distal femur above condyles',
      mechanism: 'High-energy trauma or low-energy in osteoporotic bone',
      complications: 'Vascular injury, knee stiffness, malunion, arthritis',
      treatment: 'Locking plate fixation or retrograde intramedullary nail',
      prognosis: 'Good with anatomic reduction; requires aggressive rehabilitation'
    },
    {
      condition: 'Avascular Necrosis of Femoral Head',
      description: 'Death of bone tissue due to compromised blood supply',
      mechanism: 'Steroid use, alcohol abuse, trauma, sickle cell disease',
      complications: 'Femoral head collapse, secondary arthritis, hip dysfunction',
      treatment: 'Core decompression (early), osteotomy, or hip replacement',
      prognosis: 'Depends on stage at diagnosis; advanced cases require replacement'
    },
    {
      condition: 'Hip Osteoarthritis',
      description: 'Degenerative joint disease affecting hip',
      mechanism: 'Age-related wear, developmental dysplasia, trauma, obesity',
      complications: 'Progressive pain, stiffness, functional limitation',
      treatment: 'Conservative management; total hip replacement for end-stage',
      prognosis: 'Progressive condition; excellent outcomes with hip replacement'
    },
    {
      condition: 'Greater Trochanteric Bursitis',
      description: 'Inflammation of bursa over greater trochanter',
      mechanism: 'Overuse, direct trauma, hip abductor weakness',
      complications: 'Chronic pain, functional limitation, sleep disturbance',
      treatment: 'Rest, NSAIDs, physical therapy, steroid injection',
      prognosis: 'Generally good with conservative treatment'
    },
    {
      condition: 'Stress Fracture',
      description: 'Fatigue fracture from repetitive loading',
      mechanism: 'Overuse in athletes, military training, osteoporosis',
      complications: 'Complete fracture, delayed healing, recurrence',
      treatment: 'Rest, activity modification, gradual return to activity',
      prognosis: 'Excellent with appropriate rest; prevention important'
    }
  ],

  educationalContent: {
    basicAnatomy: [
      'The femur is the longest and strongest bone in the human body, measuring approximately 26% of total body height',
      'It extends from the hip joint proximally to the knee joint distally, serving as the primary weight-bearing bone of the lower extremity',
      'The bone demonstrates a slight anterior bow and medial angulation at the neck, optimizing load distribution during weight-bearing',
      'Structurally, it consists of a proximal end (head, neck, and trochanters), a shaft (body), and a distal end (condyles and epicondyles)',
      'The femoral head forms a ball-and-socket joint with the acetabulum, allowing for extensive range of motion in multiple planes',
      'The neck-shaft angle (angle of inclination) averages 125° in adults, providing optimal mechanical advantage for hip function'
    ],
    clinicalRelevance: [
      'Hip fractures, particularly femoral neck fractures, represent a leading cause of morbidity and mortality in the elderly population',
      'The femoral neck is a vascular watershed area with retrograde blood flow, making it susceptible to avascular necrosis',
      'Understanding muscle attachment sites is crucial for rehabilitation protocols and surgical approaches',
      'The linea aspera serves as a key anatomical landmark for muscle reattachment during femoral shaft repairs',
      'Proper fracture reduction and fixation are essential to prevent complications such as malunion, nonunion, and post-traumatic arthritis',
      'The greater trochanter serves as a palpable landmark for hip injections and surgical approaches'
    ],
    developmentalAnatomy: [
      'The femur develops from multiple ossification centers, with the primary center appearing at 7 weeks of gestation',
      'Secondary ossification centers appear sequentially: distal end at birth, femoral head at 4-6 months, greater trochanter at 2-4 years, and lesser trochanter at 8-12 years',
      'The proximal femoral epiphysis (femoral head) is particularly vulnerable to disruption, as in slipped capital femoral epiphysis (SCFE)',
      'Fusion of all ossification centers is typically complete by 18-20 years of age',
      'The neck-shaft angle decreases from approximately 150° at birth to 125° in adults',
      'Blood supply to the femoral head changes dramatically during development, transitioning from multiple sources to primarily lateral circumflex vessels'
    ],
    comparativeAnatomy: [
      'Human femurs are uniquely adapted for bipedal locomotion, with a pronounced neck-shaft angle not seen in quadrupedal mammals',
      'The bicondylar angle (femoral shaft angulation) is specific to humans and essential for efficient bipedal gait',
      'The prominent linea aspera reflects the powerful hip and thigh musculature required for upright posture',
      'Compared to other primates, human femurs show greater cortical thickness and trabecular density to handle increased loading'
    ]
  },

  matrixComposition: {
    compactBone: 'Dense cortical bone forms the shaft with maximum thickness (4-8mm) at mid-shaft to resist bending forces. Haversian systems align with primary stress patterns.',
    cancellous: 'Trabecular bone fills the epiphyses and metaphyses, arranged along stress trajectories (Ward\'s triangle, compression and tension trabeculae). Provides shock absorption and metabolic reserve.',
    medullary: 'Central medullary cavity contains yellow bone marrow in adults, red marrow in children. Cavity expands with age and reduces cortical thickness.',
    periosteum: 'Outer fibrous layer provides blood supply via periosteal vessels and serves as attachment site for muscles and ligaments. Essential for fracture healing.',
    endosteum: 'Inner lining of medullary cavity containing osteoblasts and osteoclasts. Critical for bone remodeling and repair processes.'
  },

  biomechanics: {
    loadBearing: 'Femur experiences forces up to 3-4 times body weight during normal walking, reaching 6-8 times during running. Load is transmitted primarily through the medial cortex in compression and lateral cortex in tension.',
    stressDistribution: 'Stress patterns follow trabecular architecture: compression trabeculae from medial cortex to femoral head, tension trabeculae from lateral cortex to greater trochanter. Ward\'s triangle represents relative stress-free zone.',
    failurePattern: 'Typical failure occurs in tension (lateral cortex) before compression. Neck fractures often spiral from superior to inferior. Shaft fractures may be transverse (bending) or spiral (torsion) depending on mechanism.'
  }
};

// Enhanced Skull Anatomical Data with Netter Atlas accuracy
export const ENHANCED_SKULL_DATA: EnhancedBoneData = {
  // Base data
  id: 'skull-complete',
  name: 'Complete Human Skull',
  category: 'axial-skeleton',
  subcategory: 'cranium',
  side: 'bilateral',
  description: 'Complete cranium composed of 22 bones forming the protective enclosure for the brain and sensory organs',
  clinicalSignificance: 'Houses and protects the brain, houses sensory organs, provides attachment sites for muscles of mastication and facial expression',
  anatomicalDetails: 'Consists of 8 cranial bones (neurocranium) and 14 facial bones (viscerocranium) united by sutures',
  position: [0, 0, 0],
  scale: [1, 1, 1],
  rotation: [0, 0, 0],
  color: '#f8f5f0',
  educationalLevel: 'advanced',
  specialties: ['neurosurgery', 'maxillofacial-surgery', 'otolaryngology', 'ophthalmology', 'dentistry', 'neurology'],

  // Enhanced anatomical features - Sutures
  bonySulci: [
    {
      name: 'Coronal Suture',
      description: 'Transverse suture separating frontal bone from parietal bones',
      position: [0, 0.5, 0.8],
      significance: 'Primary growth site of skull; allows brain expansion during development',
      clinicalNote: 'Premature fusion causes craniosynostosis; landmark for neurosurgical approaches'
    },
    {
      name: 'Sagittal Suture',
      description: 'Midline suture between the two parietal bones',
      position: [0, 0, 1.2],
      significance: 'Provides bilateral symmetry; major growth site during infancy',
      clinicalNote: 'Contains superior sagittal sinus; important surgical landmark'
    },
    {
      name: 'Lambdoid Suture',
      description: 'Posterior suture separating parietal bones from occipital bone',
      position: [0, -0.8, 0.6],
      significance: 'Lambda-shaped suture; posterior boundary of parietal bones',
      clinicalNote: 'Contains lambdoid ossicles; distinguishes from parietal fractures'
    },
    {
      name: 'Squamous Suture',
      description: 'Lateral suture between temporal and parietal bones',
      position: [1.2, 0.2, 0.4],
      significance: 'Overlapping suture pattern; temporal fossa boundary',
      clinicalNote: 'Surgical approach landmark for temporal craniotomy'
    },
    {
      name: 'Frontonasal Suture',
      description: 'Vertical suture between frontal bone and nasal bones',
      position: [0, 0.6, -0.8],
      significance: 'Forms nasal bridge; articulation with facial skeleton',
      clinicalNote: 'Important in facial fracture patterns; nasal reconstruction'
    },
    {
      name: 'Frontomaxillary Suture',
      description: 'Suture between frontal process of maxilla and frontal bone',
      position: [0.4, 0.3, -0.6],
      significance: 'Medial orbital wall boundary; facial buttress system',
      clinicalNote: 'Common fracture site in facial trauma; orbital floor involvement'
    },
    {
      name: 'Zygomaticomaxillary Suture',
      description: 'Suture between zygomatic bone and maxilla',
      position: [0.8, -0.2, -0.4],
      significance: 'Forms prominence of cheek; part of zygomatic arch',
      clinicalNote: 'Tripod fracture pattern involves this suture'
    },
    {
      name: 'Temporozygomatic Suture',
      description: 'Suture between temporal process and zygomatic bone',
      position: [1.0, -0.1, -0.2],
      significance: 'Forms zygomatic arch; lateral facial support',
      clinicalNote: 'Important in zygomatic arch fractures; TMJ function'
    },
    {
      name: 'Sphenofrontal Suture',
      description: 'Suture between sphenoid and frontal bones in temporal fossa',
      position: [0.6, 0.4, 0.2],
      significance: 'Greater wing of sphenoid articulation; middle cranial fossa',
      clinicalNote: 'Surgical landmark for pterional approach'
    },
    {
      name: 'Sphenoparietal Suture',
      description: 'Suture between sphenoid greater wing and parietal bone',
      position: [1.0, 0.3, 0.3],
      significance: 'Temporal fossa boundary; lateral skull base',
      clinicalNote: 'Important in temporal bone fractures'
    }
  ],

  // Major Foramina and their contents
  vascularGrooves: [
    {
      name: 'Foramen Magnum',
      description: 'Large opening in occipital bone for spinal cord passage',
      position: [0, -1.2, -0.8],
      vessel: 'Vertebral arteries, anterior and posterior spinal arteries',
      significance: 'Largest foramen; junction between brain and spinal cord',
      pathology: 'Site of brain herniation; foramen magnum stenosis'
    },
    {
      name: 'Carotid Canal',
      description: 'Bilateral canals in temporal bone for internal carotid arteries',
      position: [0.8, -0.6, -0.6],
      vessel: 'Internal carotid artery and sympathetic plexus',
      significance: 'Primary cerebral blood supply; skull base entry point',
      pathology: 'Carotid artery injury in skull base fractures'
    },
    {
      name: 'Jugular Foramen',
      description: 'Large opening between temporal and occipital bones',
      position: [0.9, -0.9, -0.5],
      vessel: 'Internal jugular vein, sigmoid sinus',
      significance: 'Major venous drainage; cranial nerves IX, X, XI passage',
      pathology: 'Jugular foramen syndrome; glomus tumors'
    },
    {
      name: 'Optic Canal',
      description: 'Bilateral openings in sphenoid bone for optic nerves',
      position: [0.3, 0.1, -0.7],
      vessel: 'Ophthalmic artery',
      significance: 'Vision pathway; connects middle cranial fossa to orbit',
      pathology: 'Optic nerve compression; sphenoid wing meningiomas'
    },
    {
      name: 'Superior Orbital Fissure',
      description: 'Triangular opening between greater and lesser sphenoid wings',
      position: [0.4, 0.0, -0.5],
      vessel: 'Superior ophthalmic vein',
      significance: 'Multiple cranial nerves passage (III, IV, V1, VI)',
      pathology: 'Superior orbital fissure syndrome; orbital fractures'
    },
    {
      name: 'Foramen Rotundum',
      description: 'Round opening in sphenoid greater wing',
      position: [0.6, -0.1, -0.4],
      vessel: 'Maxillary artery branches',
      significance: 'Maxillary nerve (V2) passage to pterygopalatine fossa',
      pathology: 'Trigeminal neuralgia; maxillary nerve block site'
    },
    {
      name: 'Foramen Ovale',
      description: 'Oval opening in sphenoid greater wing',
      position: [0.7, -0.3, -0.4],
      vessel: 'Accessory meningeal artery, emissary veins',
      significance: 'Mandibular nerve (V3) passage; infratemporal fossa',
      pathology: 'Trigeminal neuralgia; mandibular nerve procedures'
    },
    {
      name: 'Foramen Spinosum',
      description: 'Small opening in sphenoid greater wing',
      position: [0.8, -0.2, -0.3],
      vessel: 'Middle meningeal artery and vein',
      significance: 'Primary meningeal blood supply; dural circulation',
      pathology: 'Epidural hematoma from middle meningeal artery injury'
    },
    {
      name: 'Internal Acoustic Meatus',
      description: 'Opening in temporal bone for cranial nerves VII and VIII',
      position: [1.1, -0.4, 0.2],
      vessel: 'Labyrinthine artery',
      significance: 'Hearing and balance nerve pathways; facial nerve',
      pathology: 'Acoustic neuroma; facial nerve paralysis'
    },
    {
      name: 'Stylomastoid Foramen',
      description: 'Opening between styloid and mastoid processes',
      position: [1.0, -0.8, -0.3],
      vessel: 'Stylomastoid artery',
      significance: 'Facial nerve (VII) exit from skull',
      pathology: 'Bell\'s palsy; facial nerve surgery access'
    },
    {
      name: 'Hypoglossal Canal',
      description: 'Bilateral canals in occipital bone',
      position: [0.4, -1.1, -0.7],
      vessel: 'Hypoglossal nerve vessels',
      significance: 'Hypoglossal nerve (XII) passage for tongue innervation',
      pathology: 'Hypoglossal nerve palsy; tongue deviation'
    },
    {
      name: 'Cribriform Plate Foramina',
      description: 'Multiple small openings in ethmoid bone',
      position: [0, 0.3, -0.9],
      vessel: 'Anterior ethmoidal vessels',
      significance: 'Olfactory nerve (I) fiber bundles; smell sensation',
      pathology: 'Anosmia from frontal trauma; CSF rhinorrhea'
    }
  ],

  // Cranial Fossae and Interior Features
  shaftFeatures: [
    {
      name: 'Anterior Cranial Fossa',
      description: 'Anterior skull base housing frontal lobes',
      position: [0, 0.4, -0.5],
      significance: 'Contains frontal lobes; olfactory apparatus; anterior circulation',
      texture: 'Smooth with orbital plates and cribriform plate'
    },
    {
      name: 'Middle Cranial Fossa',
      description: 'Central skull base with sella turcica and temporal lobes',
      position: [0, 0, -0.3],
      significance: 'Houses temporal lobes, pituitary gland, carotid arteries',
      texture: 'Complex with multiple foramina and bony landmarks'
    },
    {
      name: 'Posterior Cranial Fossa',
      description: 'Posterior skull base containing cerebellum and brainstem',
      position: [0, -0.6, -0.2],
      significance: 'Houses cerebellum, brainstem, fourth ventricle',
      texture: 'Deep with prominent internal occipital protuberance'
    },
    {
      name: 'Sella Turcica',
      description: 'Saddle-shaped depression in sphenoid bone',
      position: [0, 0, -0.4],
      significance: 'Houses pituitary gland; surrounded by clinoid processes',
      texture: 'Smooth depression with anterior and posterior clinoids'
    },
    {
      name: 'Clivus',
      description: 'Sloping surface from dorsum sellae to foramen magnum',
      position: [0, -0.3, -0.6],
      significance: 'Supports brainstem; surgical approach landmark',
      texture: 'Smooth sloping bone surface'
    },
    {
      name: 'Internal Occipital Protuberance',
      description: 'Central prominence on internal occipital surface',
      position: [0, -0.8, 0.4],
      significance: 'Attachment for falx cerebri and tentorium cerebelli',
      texture: 'Prominent bony projection with cruciate eminence'
    },
    {
      name: 'Frontal Crest',
      description: 'Midline ridge on internal frontal bone',
      position: [0, 0.6, 0.0],
      significance: 'Attachment for falx cerebri; anterior dural reflections',
      texture: 'Sharp midline ridge'
    },
    {
      name: 'Temporal Lines',
      description: 'Curved ridges on temporal and parietal bones',
      position: [1.1, 0.1, 0.6],
      significance: 'Attachment for temporalis fascia and muscle',
      texture: 'Curved ridges defining temporal fossa boundaries'
    },
    {
      name: 'Diploë',
      description: 'Spongy bone layer between inner and outer skull tables',
      position: [0, 0, 0.8],
      significance: 'Contains diploic veins; shock absorption; weight reduction',
      texture: 'Cancellous bone with vascular channels'
    }
  ],

  // Paranasal Sinuses
  ligamentalAttachments: [
    {
      name: 'Frontal Sinus',
      description: 'Air-filled spaces in frontal bone above eyebrows',
      position: [0, 0.5, -0.7],
      attachment: 'Mucosa continuous with nasal cavity via frontonasal duct',
      function: 'Reduces skull weight; voice resonance; insulation',
      pathology: 'Frontal sinusitis; mucoceles; fracture complications'
    },
    {
      name: 'Maxillary Sinus (Antrum of Highmore)',
      description: 'Largest paranasal sinuses in maxillary bones',
      position: [0.6, -0.2, -0.8],
      attachment: 'Mucosa drains via middle meatus through maxillary ostium',
      function: 'Reduces facial weight; voice resonance; tooth root relations',
      pathology: 'Maxillary sinusitis; dental complications; oro-antral fistula'
    },
    {
      name: 'Ethmoid Air Cells',
      description: 'Multiple small air cells in ethmoid bone',
      position: [0.2, 0.1, -0.9],
      attachment: 'Drain into superior and middle meatus',
      function: 'Humidify inspired air; olfactory function support',
      pathology: 'Ethmoidal sinusitis; polyps; anosmia'
    },
    {
      name: 'Sphenoid Sinus',
      description: 'Large air spaces in sphenoid bone body',
      position: [0, -0.1, -0.5],
      attachment: 'Drains into sphenoethmoidal recess',
      function: 'Reduces skull weight; surrounds pituitary gland',
      pathology: 'Sphenoid sinusitis; pituitary surgery access; CSF leaks'
    },
    {
      name: 'Mastoid Air Cells',
      description: 'Pneumatized spaces in temporal bone mastoid process',
      position: [1.2, -0.7, 0.1],
      attachment: 'Connected to middle ear via aditus ad antrum',
      function: 'Middle ear pressure regulation; mastoid development',
      pathology: 'Mastoiditis; chronic otitis media; cholesteatoma'
    }
  ],

  // Muscle Attachments
  muscularAttachments: [
    {
      name: 'Temporalis',
      position: [1.0, 0.2, 0.5],
      type: 'origin',
      attachment: 'Temporal fossa and temporal fascia',
      function: 'Elevation and retraction of mandible; mastication',
      innervation: 'Deep temporal nerves from mandibular division (V3)'
    },
    {
      name: 'Masseter',
      position: [0.9, -0.3, -0.1],
      type: 'origin',
      attachment: 'Zygomatic arch and maxillary process of zygomatic bone',
      function: 'Elevation of mandible; powerful mastication',
      innervation: 'Masseteric nerve from mandibular division (V3)'
    },
    {
      name: 'Medial Pterygoid',
      position: [0.4, -0.4, -0.6],
      type: 'origin',
      attachment: 'Medial surface of lateral pterygoid plate and palatine bone',
      function: 'Elevation and protrusion of mandible',
      innervation: 'Nerve to medial pterygoid from mandibular division (V3)'
    },
    {
      name: 'Lateral Pterygoid',
      position: [0.5, -0.2, -0.5],
      type: 'origin',
      attachment: 'Lateral surface of lateral pterygoid plate and sphenoid greater wing',
      function: 'Protrusion and lateral movement of mandible; mouth opening',
      innervation: 'Nerve to lateral pterygoid from mandibular division (V3)'
    },
    {
      name: 'Occipitofrontalis (Frontal Belly)',
      position: [0, 0.7, -0.4],
      type: 'origin',
      attachment: 'Frontal bone above supraorbital margin',
      function: 'Raises eyebrows; wrinkles forehead; facial expression',
      innervation: 'Facial nerve (VII) temporal branches'
    },
    {
      name: 'Occipitofrontalis (Occipital Belly)',
      position: [0, -1.0, 0.3],
      type: 'origin',
      attachment: 'Highest nuchal line of occipital bone',
      function: 'Tightens scalp; assists in eyebrow elevation',
      innervation: 'Facial nerve (VII) posterior auricular branch'
    },
    {
      name: 'Superior Oblique',
      position: [0.1, 0.2, -0.6],
      type: 'origin',
      attachment: 'Body of sphenoid bone near optic canal',
      function: 'Eye movement: intorsion, depression, abduction',
      innervation: 'Trochlear nerve (IV)'
    },
    {
      name: 'Superior Rectus',
      position: [0.2, 0.1, -0.6],
      type: 'origin',
      attachment: 'Common tendinous ring at orbital apex',
      function: 'Eye movement: elevation, adduction, intorsion',
      innervation: 'Oculomotor nerve (III) superior division'
    },
    {
      name: 'Levator Palpebrae Superioris',
      position: [0.25, 0.15, -0.6],
      type: 'origin',
      attachment: 'Lesser wing of sphenoid above optic canal',
      function: 'Elevates upper eyelid; maintains eyelid position',
      innervation: 'Oculomotor nerve (III) and sympathetic fibers'
    },
    {
      name: 'Sternocleidomastoid',
      position: [0.8, -1.1, -0.2],
      type: 'insertion',
      attachment: 'Mastoid process of temporal bone',
      function: 'Head rotation and flexion; neck stabilization',
      innervation: 'Accessory nerve (XI) and cervical plexus'
    },
    {
      name: 'Splenius Capitis',
      position: [0.6, -0.9, 0.1],
      type: 'insertion',
      attachment: 'Mastoid process and lateral superior nuchal line',
      function: 'Head extension and rotation; neck stabilization',
      innervation: 'Dorsal rami of middle cervical nerves'
    },
    {
      name: 'Semispinalis Capitis',
      position: [0, -1.0, 0.2],
      type: 'insertion',
      attachment: 'Between superior and inferior nuchal lines',
      function: 'Head extension; maintains cervical lordosis',
      innervation: 'Dorsal rami of cervical nerves'
    },
    {
      name: 'Trapezius',
      position: [0.4, -1.1, 0.1],
      type: 'insertion',
      attachment: 'Superior nuchal line and external occipital protuberance',
      function: 'Head extension; scapular elevation and stabilization',
      innervation: 'Accessory nerve (XI) and cervical plexus'
    }
  ],

  // Major Skull Bones
  majorParts: [
    {
      name: 'Frontal Bone',
      description: 'Forms forehead and anterior part of skull roof',
      position: [0, 0.6, -0.2],
      significance: 'Houses frontal sinuses; forms superior orbital margins',
      variations: 'May have persistent metopic suture; frontal boss prominence varies'
    },
    {
      name: 'Parietal Bones (Bilateral)',
      description: 'Large bones forming sides and roof of skull',
      position: [0.8, 0.2, 0.8],
      significance: 'Primary components of skull vault; major growth areas',
      variations: 'Parietal eminences vary; may have parietal foramina'
    },
    {
      name: 'Occipital Bone',
      description: 'Forms back and base of skull',
      position: [0, -1.0, 0.2],
      significance: 'Contains foramen magnum; major muscle attachments',
      variations: 'External occipital protuberance prominence varies with muscle development'
    },
    {
      name: 'Temporal Bones (Bilateral)',
      description: 'Complex bones forming sides of skull and middle ear',
      position: [1.1, -0.2, 0.2],
      significance: 'House inner ear structures; TMJ articulation; styloid processes',
      variations: 'Mastoid development varies; styloid process length variable'
    },
    {
      name: 'Sphenoid Bone',
      description: 'Central bone forming middle cranial fossa and skull base',
      position: [0, 0, -0.4],
      significance: 'Sella turcica for pituitary; multiple foramina; pterygoid processes',
      variations: 'Clinoid process development varies; sphenoid sinus size variable'
    },
    {
      name: 'Ethmoid Bone',
      description: 'Complex bone forming part of nasal cavity and orbit',
      position: [0, 0.2, -0.8],
      significance: 'Cribriform plate for olfaction; orbital medial walls; nasal septum',
      variations: 'Ethmoidal air cell development highly variable'
    },
    {
      name: 'Maxillae (Bilateral)',
      description: 'Upper jaw bones forming middle facial skeleton',
      position: [0.5, -0.1, -0.8],
      significance: 'House upper teeth; form maxillary sinuses; orbital floors',
      variations: 'Maxillary sinus size varies; alveolar process height with tooth loss'
    },
    {
      name: 'Mandible',
      description: 'Lower jaw bone, only movable skull bone',
      position: [0, -0.6, -0.9],
      significance: 'Houses lower teeth; TMJ articulation; major muscle attachments',
      variations: 'Mandibular angle varies; mental protuberance prominence differs'
    },
    {
      name: 'Zygomatic Bones (Bilateral)',
      description: 'Cheek bones forming prominence of cheeks',
      position: [0.8, -0.1, -0.3],
      significance: 'Form zygomatic arches; lateral orbital margins; facial buttresses',
      variations: 'Malar prominence varies significantly between individuals'
    },
    {
      name: 'Nasal Bones (Bilateral)',
      description: 'Small bones forming bridge of nose',
      position: [0.15, 0.4, -1.0],
      significance: 'Form nasal bridge; articulate with frontal and maxillary bones',
      variations: 'Size and shape highly variable; may be absent in some individuals'
    },
    {
      name: 'Lacrimal Bones (Bilateral)',
      description: 'Smallest facial bones in medial orbital walls',
      position: [0.3, 0.1, -0.7],
      significance: 'House lacrimal apparatus; part of nasolacrimal duct',
      variations: 'Size varies; may be partially absent'
    },
    {
      name: 'Palatine Bones (Bilateral)',
      description: 'L-shaped bones forming posterior hard palate and nasal cavity',
      position: [0.4, -0.3, -0.7],
      significance: 'Complete hard palate; form part of nasal cavity and orbit',
      variations: 'Palatine process size varies; greater palatine foramen position'
    },
    {
      name: 'Inferior Nasal Conchae (Bilateral)',
      description: 'Scroll-like bones in lateral nasal walls',
      position: [0.2, -0.1, -0.9],
      significance: 'Increase nasal surface area; turbulent airflow creation',
      variations: 'Size and curvature vary; may be hypertrophied'
    },
    {
      name: 'Vomer',
      description: 'Thin bone forming posterior nasal septum',
      position: [0, -0.2, -0.8],
      significance: 'Forms nasal septum with ethmoid; separates nasal cavities',
      variations: 'Often deviated; size varies significantly'
    }
  ],

  // Clinical Conditions
  clinicalCorrelations: [
    {
      condition: 'Skull Fractures',
      description: 'Fractures involving calvarium or skull base from trauma',
      mechanism: 'Direct impact, falls, motor vehicle accidents, assault',
      complications: 'Intracranial hemorrhage, CSF leaks, cranial nerve injury, brain contusion',
      treatment: 'Observation, surgical repair, cranioplasty for large defects',
      prognosis: 'Depends on associated brain injury; simple fractures heal well'
    },
    {
      condition: 'Craniosynostosis',
      description: 'Premature fusion of one or more cranial sutures',
      mechanism: 'Genetic mutations, developmental abnormalities',
      complications: 'Cranial deformity, increased intracranial pressure, developmental delays',
      treatment: 'Surgical correction (cranial vault remodeling), distraction osteogenesis',
      prognosis: 'Good with early intervention; depends on number of sutures involved'
    },
    {
      condition: 'Temporal Bone Fractures',
      description: 'Fractures through temporal bone involving inner ear structures',
      mechanism: 'Lateral impact to head, falls, motor vehicle accidents',
      complications: 'Hearing loss, facial nerve paralysis, vertigo, CSF otorrhea',
      treatment: 'Conservative management, facial nerve repair, tympanoplasty',
      prognosis: 'Variable depending on fracture type and neural involvement'
    },
    {
      condition: 'Orbital Fractures',
      description: 'Fractures involving orbital bones, commonly orbital floor',
      mechanism: 'Direct facial trauma, sports injuries, assault',
      complications: 'Diplopia, enophthalmos, infraorbital nerve numbness, visual impairment',
      treatment: 'Observation, surgical repair with implants, forced duction testing',
      prognosis: 'Good with appropriate treatment; depends on muscle entrapment'
    },
    {
      condition: 'Le Fort Fractures',
      description: 'Complex midface fractures involving maxilla and associated bones',
      mechanism: 'High-energy facial trauma, motor vehicle accidents',
      complications: 'Malocclusion, facial deformity, CSF leaks, anosmia, diplopia',
      treatment: 'Open reduction internal fixation, dental occlusion restoration',
      prognosis: 'Good functional outcomes with proper treatment'
    },
    {
      condition: 'Maxillary Sinusitis',
      description: 'Inflammation of maxillary sinus mucosa',
      mechanism: 'Viral/bacterial infection, dental infection, allergies',
      complications: 'Chronic sinusitis, orbital cellulitis, intracranial spread',
      treatment: 'Antibiotics, decongestants, endoscopic sinus surgery',
      prognosis: 'Excellent with appropriate treatment'
    },
    {
      condition: 'TMJ Disorders',
      description: 'Temporomandibular joint dysfunction and pain',
      mechanism: 'Bruxism, trauma, arthritis, disk displacement',
      complications: 'Chronic pain, limited mouth opening, joint degeneration',
      treatment: 'Conservative therapy, splints, arthroscopy, joint replacement',
      prognosis: 'Variable; many improve with conservative treatment'
    },
    {
      condition: 'Acoustic Neuroma',
      description: 'Benign tumor of eighth cranial nerve',
      mechanism: 'Schwann cell proliferation, genetic factors (NF2)',
      complications: 'Hearing loss, facial weakness, brainstem compression',
      treatment: 'Observation, stereotactic radiosurgery, microsurgical resection',
      prognosis: 'Good with early detection and appropriate treatment'
    }
  ],

  // Educational Content
  educationalContent: {
    basicAnatomy: [
      'The human skull consists of 22 bones: 8 cranial bones (neurocranium) and 14 facial bones (viscerocranium)',
      'Cranial bones include frontal, parietal (2), temporal (2), occipital, sphenoid, and ethmoid bones',
      'Facial bones include maxilla (2), mandible, zygomatic (2), nasal (2), lacrimal (2), palatine (2), inferior nasal conchae (2), and vomer',
      'Sutures are fibrous joints between skull bones that allow growth during development and fuse in adulthood',
      'The skull provides protection for the brain and houses the organs of vision, hearing, smell, and taste',
      'Paranasal sinuses reduce skull weight, provide voice resonance, and help humidify inspired air'
    ],
    clinicalRelevance: [
      'Skull fractures can result in serious complications including intracranial hemorrhage and cranial nerve injuries',
      'Understanding foramina is crucial for recognizing cranial nerve pathways and potential compression sites',
      'Suture patterns help differentiate between fractures and normal anatomical variants in imaging',
      'Paranasal sinus anatomy is essential for endoscopic surgical approaches and understanding infection spread',
      'Temporal bone anatomy is critical for understanding hearing loss and facial nerve paralysis',
      'Orbital anatomy knowledge is vital for managing facial trauma and preventing vision-threatening complications'
    ],
    developmentalAnatomy: [
      'Skull development involves both intramembranous and endochondral ossification processes',
      'Fontanelles (soft spots) allow brain growth and facilitate passage through birth canal',
      'Anterior fontanelle closes at 12-18 months, posterior fontanelle at 2-3 months',
      'Sutures remain patent during growth periods to accommodate brain expansion',
      'Paranasal sinuses develop progressively from birth through adolescence',
      'Mandible is formed from two halves that fuse at the mental symphysis during the first year of life'
    ],
    comparativeAnatomy: [
      'Human skulls show unique adaptations for bipedalism including foramen magnum position',
      'Large brain case relative to facial skeleton distinguishes humans from other primates',
      'Reduced facial prognathism and smaller teeth reflect dietary and tool use changes',
      'Prominent chin (mental protuberance) is uniquely human among primates'
    ]
  },

  // Bone Matrix and Biomechanics
  matrixComposition: {
    compactBone: 'Outer and inner tables of compact bone provide structural strength while minimizing weight. Thickness varies from 2-8mm depending on location and mechanical demands.',
    cancellous: 'Diploë between tables contains cancellous bone with diploic veins. Provides shock absorption and thermal insulation while reducing skull weight.',
    medullary: 'Red bone marrow present in diploic spaces, particularly in flat bones. Contributes to hematopoiesis throughout life.',
    periosteum: 'Outer periosteum provides blood supply and attachment for muscles. Inner layer (endocranium) lines cranial cavity.',
    endosteum: 'Lines all internal bone surfaces and participates in bone remodeling and repair processes.'
  },

  biomechanics: {
    loadBearing: 'Skull withstands compressive forces from muscle contractions and impact loads. Curved architecture distributes forces efficiently across the cranial vault.',
    stressDistribution: 'Forces transmitted through facial buttresses (nasomaxillary, zygomaticomaxillary, pterygomaxillary) and cranial vault. Weak areas include orbital floor and temporal squamosa.',
    failurePattern: 'Fractures typically follow lines of weakness: sutures, foramina, and thin bone areas. Impact side may show stellate patterns while opposite side shows contre-coup injuries.'
  }
};

// Enhanced data for other major bones (abbreviated examples)
export const ENHANCED_HUMERUS_DATA: Partial<EnhancedBoneData> = {
  id: 'humerus-left',
  name: 'Left Humerus',
  bonySulci: [
    {
      name: 'Spiral Groove (Radial Groove)',
      description: 'Oblique depression on posterior shaft for radial nerve',
      position: [0.15, 0.2, -0.3],
      significance: 'Houses radial nerve; vulnerable to injury in midshaft fractures'
    },
    {
      name: 'Intertubercular Groove',
      description: 'Bicipital groove between greater and lesser tuberosities',
      position: [0, 1.4, 0.2],
      significance: 'Contains biceps tendon; site of bicipital tendinitis'
    }
  ],
  // ... additional data would follow similar pattern
};

export const ENHANCED_TIBIA_DATA: Partial<EnhancedBoneData> = {
  id: 'tibia-left',
  name: 'Left Tibia',
  bonySulci: [
    {
      name: 'Soleal Line',
      description: 'Oblique ridge on posterior shaft for soleus muscle origin',
      position: [-0.1, 0.8, -0.25],
      significance: 'Divides posterior compartment; surgical landmark'
    }
  ],
  // ... additional data would follow similar pattern
};

// Export all enhanced bone data
export const ENHANCED_BONE_DATABASE: Record<string, EnhancedBoneData | Partial<EnhancedBoneData>> = {
  'femur-left': ENHANCED_FEMUR_DATA,
  'skull-complete': ENHANCED_SKULL_DATA,
  'humerus-left': ENHANCED_HUMERUS_DATA,
  'tibia-left': ENHANCED_TIBIA_DATA,
  // Additional bones would be added here with full enhanced data
};
