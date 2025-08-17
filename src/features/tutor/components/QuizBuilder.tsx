import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const QuizBuilder: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quiz Builder</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <Label htmlFor="quiz-title">Quiz Title</Label>
            <Input id="quiz-title" placeholder="e.g., Cardiology Basics Quiz" />
          </div>
          <div>
            <Label>Quiz Questions</Label>
            <div className="p-4 border-dashed border-2 border-gray-300 rounded-lg text-center">
              <p className="text-gray-500">Question builder UI will be here.</p>
              <Button variant="outline" className="mt-2">Add Question</Button>
            </div>
          </div>
          <p className="text-sm text-gray-500">
            This is a placeholder for the quiz creation tool. The full implementation will allow you to add questions, answers, and configure scoring.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default QuizBuilder;
