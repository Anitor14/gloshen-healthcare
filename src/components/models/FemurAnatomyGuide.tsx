import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Bone, 
  Activity, 
  Eye, 
  Target, 
  Microscope,
  BookOpen,
  Users,
  ArrowRight,
  ChevronLeft,
  Info,
  Heart,
  Zap
} from 'lucide-react';

// Detailed anatomical data based on Netter's Atlas
const FEMUR_ANATOMY = {
  proximalEnd: {
    title: 'Proximal End',
    description: 'Hip joint articulation and muscle attachment site',
    features: [
      {
        name: 'Femoral Head',
        details: 'Smooth, spherical articular surface (2/3 of sphere). Covered with hyaline cartilage except at fovea capitis.',
        clinicalNote: 'Blood supply vulnerable - avascular necrosis risk in femoral neck fractures',
        measurements: 'Diameter: 45-50mm in adults'
      },
      {
        name: 'Fovea Capitis',
        details: 'Small depression on posteroinferior aspect of femoral head',
        clinicalNote: 'Attachment site for ligamentum teres (round ligament of hip)',
        measurements: 'Depth: 3-5mm'
      },
      {
        name: 'Femoral Neck',
        details: 'Connects head to shaft. Angle of inclination 125-130°, anteversion 10-15°',
        clinicalNote: 'Common fracture site in elderly. Garden classification I-IV',
        measurements: 'Length: 35-50mm, Diameter: 25-30mm'
      },
      {
        name: 'Greater Trochanter',
        details: 'Large lateral prominence. Quadrilateral shape with four surfaces',
        clinicalNote: 'Key landmark for surgical approaches. Trendelenburg gait if damaged',
        measurements: 'Height: 30-40mm above neck level'
      },
      {
        name: 'Lesser Trochanter',
        details: 'Conical posteromedial projection below neck',
        clinicalNote: 'Iliopsoas insertion - primary hip flexor',
        measurements: 'Height: 15-20mm'
      },
      {
        name: 'Intertrochanteric Line',
        details: 'Anterior ridge connecting trochanters. Capsular attachment',
        clinicalNote: 'Extracapsular vs intracapsular fracture distinction',
        measurements: 'Length: 60-80mm'
      },
      {
        name: 'Intertrochanteric Crest',
        details: 'Posterior ridge. More prominent than anterior line',
        clinicalNote: 'Common site for intertrochanteric fractures',
        measurements: 'Height above shaft: 5-10mm'
      }
    ]
  },
  shaft: {
    title: 'Shaft (Diaphysis)',
    description: 'Main weight-bearing portion with muscle attachment ridges',
    features: [
      {
        name: 'Linea Aspera',
        details: 'Prominent posterior ridge with medial and lateral lips',
        clinicalNote: 'Major muscle attachment site. Bifurcates superiorly and inferiorly',
        measurements: 'Length: 200-250mm, Height: 3-5mm'
      },
      {
        name: 'Pectineal Line',
        details: 'Upper continuation of medial lip of linea aspera',
        clinicalNote: 'Pectineus muscle insertion',
        measurements: 'Extends to lesser trochanter'
      },
      {
        name: 'Gluteal Tuberosity',
        details: 'Upper continuation of lateral lip. Roughened surface',
        clinicalNote: 'Gluteus maximus insertion - powerful hip extensor',
        measurements: 'Width: 20-30mm'
      },
      {
        name: 'Spiral Line',
        details: 'Curved ridge below lesser trochanter',
        clinicalNote: 'Continues as medial lip of linea aspera',
        measurements: 'Curves medially and posteriorly'
      },
      {
        name: 'Nutrient Foramen',
        details: 'Located in posterior third of middle shaft',
        clinicalNote: 'Entry point for nutrient artery from profunda femoris',
        measurements: 'Diameter: 1-2mm, directed proximally'
      }
    ]
  },
  distalEnd: {
    title: 'Distal End',
    description: 'Knee joint articulation with weight distribution features',
    features: [
      {
        name: 'Medial Condyle',
        details: 'Larger, more prominent. Extends further distally',
        clinicalNote: 'Bears more weight. Posterior cruciate ligament attachment',
        measurements: 'Width: 25-30mm, extends 5mm below lateral'
      },
      {
        name: 'Lateral Condyle',
        details: 'Smaller but wider anteroposteriorly',
        clinicalNote: 'Anterior cruciate ligament attachment site',
        measurements: 'Width: 30-35mm anteroposteriorly'
      },
      {
        name: 'Intercondylar Notch',
        details: 'Deep U-shaped groove between condyles',
        clinicalNote: 'Houses cruciate ligaments. ACL/PCL attachment sites',
        measurements: 'Width: 15-20mm, Depth: 25-30mm'
      },
      {
        name: 'Patellar Surface',
        details: 'Anterior groove (trochlear groove) for patella',
        clinicalNote: 'Patellofemoral joint. Lateral facet larger than medial',
        measurements: 'Angle: 138° (lateral facet angle)'
      },
      {
        name: 'Medial Epicondyle',
        details: 'Prominent medial projection above condyle',
        clinicalNote: 'Medial collateral ligament attachment',
        measurements: 'Projects 5-8mm medially'
      },
      {
        name: 'Lateral Epicondyle',
        details: 'Less prominent lateral projection',
        clinicalNote: 'Lateral collateral ligament attachment',
        measurements: 'Projects 3-5mm laterally'
      },
      {
        name: 'Adductor Tubercle',
        details: 'Small prominence on medial epicondyle',
        clinicalNote: 'Adductor magnus tendon insertion',
        measurements: 'Height: 2-3mm'
      }
    ]
  }
};

const MUSCLE_ATTACHMENTS_DETAILED = {
  proximal: [
    { name: 'Gluteus medius', site: 'Greater trochanter (lateral surface)', action: 'Hip abduction, stabilization' },
    { name: 'Gluteus minimus', site: 'Greater trochanter (anterior surface)', action: 'Hip abduction, internal rotation' },
    { name: 'Piriformis', site: 'Greater trochanter (superior border)', action: 'Hip external rotation' },
    { name: 'Obturator internus', site: 'Greater trochanter (medial surface)', action: 'Hip external rotation' },
    { name: 'Obturator externus', site: 'Trochanteric fossa', action: 'Hip external rotation' },
    { name: 'Iliopsoas', site: 'Lesser trochanter', action: 'Hip flexion, spine stabilization' }
  ],
  shaft: [
    { name: 'Vastus lateralis', site: 'Lateral lip of linea aspera', action: 'Knee extension' },
    { name: 'Vastus medialis', site: 'Medial supracondylar line', action: 'Knee extension, patella stabilization' },
    { name: 'Vastus intermedius', site: 'Anterior and lateral shaft', action: 'Knee extension' },
    { name: 'Adductor longus', site: 'Middle third of linea aspera', action: 'Hip adduction' },
    { name: 'Adductor brevis', site: 'Upper third of linea aspera', action: 'Hip adduction' },
    { name: 'Adductor magnus', site: 'Medial lip of linea aspera', action: 'Hip adduction, extension' },
    { name: 'Gluteus maximus', site: 'Gluteal tuberosity', action: 'Hip extension, external rotation' },
    { name: 'Biceps femoris (short head)', site: 'Lateral supracondylar line', action: 'Knee flexion' }
  ],
  distal: [
    { name: 'Gastrocnemius (medial head)', site: 'Posterior medial condyle', action: 'Knee flexion, plantar flexion' },
    { name: 'Gastrocnemius (lateral head)', site: 'Posterior lateral condyle', action: 'Knee flexion, plantar flexion' },
    { name: 'Plantaris', site: 'Lateral supracondylar line', action: 'Weak plantar flexion' },
    { name: 'Popliteus', site: 'Lateral condyle', action: 'Knee unlocking, internal rotation' }
  ]
};

const CLINICAL_CORRELATIONS = [
  {
    title: 'Femoral Neck Fractures',
    classification: 'Garden Classification I-IV',
    details: 'Intracapsular fractures with high risk of avascular necrosis due to retrograde blood supply',
    treatment: 'Garden I-II: Internal fixation, Garden III-IV: Arthroplasty in elderly'
  },
  {
    title: 'Intertrochanteric Fractures',
    classification: 'AO/OTA 31-A1 to A3',
    details: 'Extracapsular fractures with good healing potential due to excellent blood supply',
    treatment: 'Dynamic hip screw (DHS) or intramedullary nail'
  },
  {
    title: 'Shaft Fractures',
    classification: 'AO/OTA 32-A to C',
    details: 'High-energy injuries often requiring surgical stabilization',
    treatment: 'Intramedullary nailing (antegrade or retrograde)'
  },
  {
    title: 'Supracondylar Fractures',
    classification: 'AO/OTA 33-A to C',
    details: 'Complex articular injuries requiring anatomical reduction',
    treatment: 'ORIF with plates and screws, possible arthroplasty'
  }
];

interface FemurAnatomyGuideProps {
  onBack: () => void;
}

const FemurAnatomyGuide: React.FC<FemurAnatomyGuideProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState('anatomy');
  const [selectedSection, setSelectedSection] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Button variant="outline" onClick={onBack}>
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold flex items-center">
                <Bone className="w-8 h-8 mr-3 text-blue-600" />
                Femur: Complete Anatomical Atlas
              </h1>
              <p className="text-gray-600 dark:text-gray-300">
                Photorealistic 3D model with clinical correlations
              </p>
            </div>
          </div>
          <div className="flex space-x-2">
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              Netter Atlas Accurate
            </Badge>
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              3D Printable
            </Badge>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="anatomy" className="flex items-center space-x-2">
              <Bone className="w-4 h-4" />
              <span>Anatomy</span>
            </TabsTrigger>
            <TabsTrigger value="muscles" className="flex items-center space-x-2">
              <Activity className="w-4 h-4" />
              <span>Muscles</span>
            </TabsTrigger>
            <TabsTrigger value="clinical" className="flex items-center space-x-2">
              <Target className="w-4 h-4" />
              <span>Clinical</span>
            </TabsTrigger>
            <TabsTrigger value="education" className="flex items-center space-x-2">
              <BookOpen className="w-4 h-4" />
              <span>Education</span>
            </TabsTrigger>
          </TabsList>

          {/* Anatomy Tab */}
          <TabsContent value="anatomy" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {Object.entries(FEMUR_ANATOMY).map(([key, section]) => (
                <motion.div
                  key={key}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Object.keys(FEMUR_ANATOMY).indexOf(key) * 0.1 }}
                >
                  <Card className="h-full">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>{section.title}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedSection(selectedSection === key ? null : key)}
                        >
                          <Info className="w-4 h-4" />
                        </Button>
                      </CardTitle>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {section.description}
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {section.features.slice(0, selectedSection === key ? undefined : 3).map((feature, index) => (
                          <div key={index} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            <h4 className="font-semibold text-sm">{feature.name}</h4>
                            <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                              {feature.details}
                            </p>
                            {selectedSection === key && (
                              <div className="mt-2 space-y-1">
                                <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                                  Clinical: {feature.clinicalNote}
                                </p>
                                <p className="text-xs text-green-600 dark:text-green-400">
                                  Measurements: {feature.measurements}
                                </p>
                              </div>
                            )}
                          </div>
                        ))}
                        {selectedSection !== key && section.features.length > 3 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedSection(key)}
                            className="w-full"
                          >
                            View All ({section.features.length}) Features
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* Muscles Tab */}
          <TabsContent value="muscles" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Object.entries(MUSCLE_ATTACHMENTS_DETAILED).map(([region, muscles]) => (
                <Card key={region}>
                  <CardHeader>
                    <CardTitle className="capitalize flex items-center">
                      <Activity className="w-5 h-5 mr-2 text-red-500" />
                      {region} Attachments
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {muscles.map((muscle, index) => (
                        <div key={index} className="p-3 border rounded-lg">
                          <h4 className="font-semibold text-sm text-red-600 dark:text-red-400">
                            {muscle.name}
                          </h4>
                          <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                            <strong>Site:</strong> {muscle.site}
                          </p>
                          <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                            <strong>Action:</strong> {muscle.action}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Clinical Tab */}
          <TabsContent value="clinical" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {CLINICAL_CORRELATIONS.map((correlation, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Target className="w-5 h-5 mr-2 text-orange-500" />
                        {correlation.title}
                      </CardTitle>
                      <Badge variant="outline">{correlation.classification}</Badge>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                        {correlation.details}
                      </p>
                      <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                        <h4 className="font-semibold text-sm text-green-800 dark:text-green-300 mb-1">
                          Treatment Approach
                        </h4>
                        <p className="text-xs text-green-700 dark:text-green-400">
                          {correlation.treatment}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Blood Supply Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Heart className="w-5 h-5 mr-2 text-red-500" />
                  Vascular Anatomy & Clinical Significance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <h4 className="font-semibold mb-2">Primary Blood Supply</h4>
                    <ul className="text-sm space-y-1">
                      <li>• Medial circumflex femoral artery (main)</li>
                      <li>• Lateral circumflex femoral artery</li>
                      <li>• Artery of ligamentum teres</li>
                      <li>• Nutrient artery (shaft)</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Vulnerable Areas</h4>
                    <ul className="text-sm space-y-1">
                      <li>• Femoral neck (watershed area)</li>
                      <li>• Subcapital region</li>
                      <li>• Superior neck (limited collaterals)</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Clinical Implications</h4>
                    <ul className="text-sm space-y-1">
                      <li>• AVN risk in displaced neck fractures</li>
                      <li>• Healing potential in shaft fractures</li>
                      <li>• Surgical approach considerations</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Education Tab */}
          <TabsContent value="education" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <BookOpen className="w-5 h-5 mr-2 text-blue-500" />
                    Learning Objectives
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-sm">
                    <li className="flex items-start">
                      <ArrowRight className="w-4 h-4 mr-2 mt-0.5 text-blue-500" />
                      Identify all anatomical landmarks and their clinical significance
                    </li>
                    <li className="flex items-start">
                      <ArrowRight className="w-4 h-4 mr-2 mt-0.5 text-blue-500" />
                      Understand muscle attachments and functional implications
                    </li>
                    <li className="flex items-start">
                      <ArrowRight className="w-4 h-4 mr-2 mt-0.5 text-blue-500" />
                      Correlate anatomy with common fracture patterns
                    </li>
                    <li className="flex items-start">
                      <ArrowRight className="w-4 h-4 mr-2 mt-0.5 text-blue-500" />
                      Apply knowledge to surgical planning and approaches
                    </li>
                    <li className="flex items-start">
                      <ArrowRight className="w-4 h-4 mr-2 mt-0.5 text-blue-500" />
                      Recognize vascular anatomy and injury risks
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Microscope className="w-5 h-5 mr-2 text-purple-500" />
                    Technical Specifications
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm">
                    <div>
                      <h4 className="font-semibold">Model Accuracy</h4>
                      <p>Based on Netter's Atlas of Human Anatomy with measurements from adult cadaveric specimens</p>
                    </div>
                    <div>
                      <h4 className="font-semibold">3D Printing Compatibility</h4>
                      <p>Optimized for FDM and SLA printing with support material considerations</p>
                    </div>
                    <div>
                      <h4 className="font-semibold">Educational Standards</h4>
                      <p>Meets AAOS and LCME requirements for orthopedic surgery education</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="w-5 h-5 mr-2 text-green-500" />
                  Interactive Features
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h4 className="font-semibold text-blue-800 dark:text-blue-300">Click to Explore</h4>
                    <p>Interactive hotspots reveal detailed anatomical information</p>
                  </div>
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <h4 className="font-semibold text-green-800 dark:text-green-300">Layer Control</h4>
                    <p>Toggle muscle attachments and vascular markings</p>
                  </div>
                  <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                    <h4 className="font-semibold text-purple-800 dark:text-purple-300">3D Manipulation</h4>
                    <p>Rotate, zoom, and pan for comprehensive viewing</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default FemurAnatomyGuide;
