import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';


const GameCreator: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Game Creator</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <Label htmlFor="game-title">Game Title</Label>
            <Input id="game-title" placeholder="e.g., The Great Clot Quest" />
          </div>
          <div>
            <Label>Game Template</Label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Pattern your game after an existing one..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="clotquest">ClotQuest</SelectItem>
                <SelectItem value="fracture_fury">Fracture Fury</SelectItem>
                <SelectItem value="diagnosis_detective">Diagnosis Detective</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm text-gray-500">
            This is a placeholder for the game creation tool. The full implementation will allow you to customize game mechanics and content based on your course curriculum.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default GameCreator;
