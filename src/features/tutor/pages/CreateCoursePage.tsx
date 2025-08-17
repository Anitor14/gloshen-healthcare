import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { ArrowLeft, ArrowRight, Sparkles, Upload, BookOpen, Gamepad2, BrainCircuit, FileText, DollarSign, Calendar } from 'lucide-react';
import QuizBuilder from '../components/QuizBuilder';
import GameCreator from '../components/GameCreator';
import MindMapCreator from '../components/MindMapCreator';
import FlashCardCreator from '../components/FlashCardCreator';

type CourseType = 'mind_map' | 'flash_card' | 'quiz' | 'game';

interface CourseFormData {
  subject: string;
  title: string;
  curriculum: string;
  courseType: CourseType;
  price: number;
  lectureTime: string;
}

const steps = [
  { id: 'subject', title: 'Subject Field', icon: BookOpen },
  { id: 'title', title: 'Course Title', icon: BookOpen },
  { id: 'curriculum', title: 'Curriculum & Overview', icon: BookOpen },
  { id: 'type', title: 'Course Type', icon: Gamepad2 },
  { id: 'price', title: 'Price & Schedule', icon: DollarSign },
];

const CreateCoursePage: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<CourseFormData>({
    subject: '',
    title: '',
    curriculum: '',
    courseType: 'quiz',
    price: 0,
    lectureTime: '',
  });

  const handleNext = () => {
    setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleGenerateCurriculum = () => {
    toast.info("AI curriculum generation is coming soon!");
    setFormData(prev => ({
      ...prev,
      curriculum: `Sample Curriculum for ${formData.subject || 'your subject'}:\n\n1. Introduction to Core Concepts\n2. Advanced Topic A\n3. Practical Application B\n4. Case Studies\n5. Final Assessment`
    }));
  };

  const handleSubmit = () => {
    toast.success("Course created successfully! (Simulation)");
    console.log("Form Data Submitted:", formData);
  };

  const renderStepContent = () => {
    switch (steps[currentStep].id) {
      case 'subject':
        return (
          <div className="space-y-4">
            <Label htmlFor="subject">What is the subject field of your course?</Label>
            <Input id="subject" placeholder="e.g., Cardiology, Pharmacology" value={formData.subject} onChange={(e) => setFormData(prev => ({...prev, subject: e.target.value}))} />
          </div>
        );
      case 'title':
        return (
          <div className="space-y-4">
            <Label htmlFor="title">What is the title of your course?</Label>
            <Input id="title" placeholder="e.g., Advanced ECG Interpretation" value={formData.title} onChange={(e) => setFormData(prev => ({...prev, title: e.target.value}))} />
          </div>
        );
      case 'curriculum':
        return (
          <div className="space-y-4">
            <Label htmlFor="curriculum">Provide your course curriculum or overview.</Label>
            <Textarea id="curriculum" placeholder="Paste your curriculum here, or have our AI generate one for you." value={formData.curriculum} onChange={(e) => setFormData(prev => ({...prev, curriculum: e.target.value}))} rows={10} />
            <div className="flex items-center justify-between">
                <Button variant="outline"><Upload className="mr-2 h-4 w-4" /> Upload Curriculum</Button>
                <Button onClick={handleGenerateCurriculum}><Sparkles className="mr-2 h-4 w-4" /> Generate with AI</Button>
            </div>
          </div>
        );
      case 'type':
        return (
          <div className="space-y-4">
            <Label>Choose the interactive element for your course</Label>
            <Select value={formData.courseType} onValueChange={(value: CourseType) => setFormData(prev => ({...prev, courseType: value}))}>
              <SelectTrigger>
                <SelectValue placeholder="Select a type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="quiz"><FileText className="inline-block mr-2 h-4 w-4" />Quiz</SelectItem>
                <SelectItem value="game"><Gamepad2 className="inline-block mr-2 h-4 w-4" />Game</SelectItem>
                <SelectItem value="mind_map"><BrainCircuit className="inline-block mr-2 h-4 w-4" />Mind Map</SelectItem>
                <SelectItem value="flash_card"><FileText className="inline-block mr-2 h-4 w-4" />Flash Card</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-gray-500">You can pattern this after existing games on our platform.</p>
            <div className="mt-6">
              {formData.courseType === 'quiz' && <QuizBuilder />}
              {formData.courseType === 'game' && <GameCreator />}
              {formData.courseType === 'mind_map' && <MindMapCreator />}
              {formData.courseType === 'flash_card' && <FlashCardCreator />}
            </div>
          </div>
        );
      case 'price':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <Label htmlFor="price">Course Price (in QUID)</Label>
              <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <Input id="price" type="number" placeholder="e.g., 100" value={formData.price} onChange={(e) => setFormData(prev => ({...prev, price: Number(e.target.value)}))} className="pl-10" />
              </div>
            </div>
            <div className="space-y-4">
              <Label htmlFor="lectureTime">Likely Time for Physical Lectures</Label>
              <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <Input id="lectureTime" placeholder="e.g., Saturdays, 10am - 12pm" value={formData.lectureTime} onChange={(e) => setFormData(prev => ({...prev, lectureTime: e.target.value}))} className="pl-10" />
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-4 sm:p-8 flex items-center justify-center">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 mb-4">
            <motion.div
              className="bg-gradient-to-r from-[#ea384c] to-[#D4AF37] h-2.5 rounded-full"
              animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
              transition={{ ease: "easeInOut", duration: 0.5 }}
            />
          </div>
          <CardTitle className="flex items-center text-2xl">
            <motion.div layoutId={`icon-${steps[currentStep].id}`}>
                {React.createElement(steps[currentStep].icon, { className: "mr-3 h-6 w-6 text-[#ea384c]" })}
            </motion.div>
            {steps[currentStep].title}
          </CardTitle>
          <CardDescription>Step {currentStep + 1} of {steps.length}</CardDescription>
        </CardHeader>
        <CardContent>
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="py-6"
          >
            {renderStepContent()}
          </motion.div>
          <div className="flex justify-between mt-8">
            <Button variant="outline" onClick={handlePrev} disabled={currentStep === 0}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Previous
            </Button>
            {currentStep < steps.length - 1 ? (
              <Button onClick={handleNext}>
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} className="bg-green-600 hover:bg-green-700">
                Create Course
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CreateCoursePage;
