import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import QuizBuilder from './QuizBuilder'; // Assuming we can reuse the quiz builder logic

type GameTemplate = 'clotquest' | 'fracture_fury' | 'diagnosis_detective';

const GameCreator: React.FC = () => {
  const [gameTitle, setGameTitle] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<GameTemplate | null>(null);

  const renderTemplateContent = () => {
    switch (selectedTemplate) {
      case 'clotquest':
        return (
          <div>
            <h3 className="font-semibold mt-4 mb-2">Customize ClotQuest Content</h3>
            <p className="text-sm text-gray-500 mb-4">
              The ClotQuest template is a quiz-based game. Please add questions and answers below.
            </p>
            {/* We can reuse the QuizBuilder component for quiz-based games */}
            <QuizBuilder />
          </div>
        );
      case 'fracture_fury':
        return (
          <div className="p-4 border-dashed border-2 border-gray-300 rounded-lg text-center mt-4">
            <p className="text-gray-500">Fracture Fury customization UI will be here.</p>
            <p className="text-xs text-gray-400 mt-2">This will involve uploading 3D models and defining fracture points.</p>
          </div>
        );
      case 'diagnosis_detective':
        return (
          <div className="p-4 border-dashed border-2 border-gray-300 rounded-lg text-center mt-4">
            <p className="text-gray-500">Diagnosis Detective customization UI will be here.</p>
            <p className="text-xs text-gray-400 mt-2">This will involve creating patient case files and diagnostic pathways.</p>
          </div>
        );
      default:
        return (
            <p className="text-sm text-center text-gray-500 pt-4">
                Please select a game template to begin customizing its content.
            </p>
        );
    }
  };

  return (
    <Card className="border-dashed border-2 border-gray-300 dark:border-gray-700 shadow-none">
      <CardHeader>
        <CardTitle>Game Creator</CardTitle>
        <CardDescription>Create an interactive game based on a template.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <Label htmlFor="game-title" className="font-semibold">Game Title</Label>
            <Input
                id="game-title"
                placeholder="e.g., The Great Clot Quest"
                value={gameTitle}
                onChange={(e) => setGameTitle(e.target.value)}
                className="mt-1"
            />
          </div>
          <div>
            <Label className="font-semibold">Game Template</Label>
            <Select onValueChange={(value: GameTemplate) => setSelectedTemplate(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Pattern your game after an existing one..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="clotquest">ClotQuest (Quiz-based)</SelectItem>
                <SelectItem value="fracture_fury">Fracture Fury (3D Model-based)</SelectItem>
                <SelectItem value="diagnosis_detective">Diagnosis Detective (Case-based)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="mt-6">
            {renderTemplateContent()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default GameCreator;
