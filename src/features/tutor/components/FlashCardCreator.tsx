import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const FlashCardCreator: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Flash Card Creator</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
            <div className="p-4 border-dashed border-2 border-gray-300 rounded-lg text-center">
              <p className="text-gray-500">Flash card creation UI will be here.</p>
              <Button variant="outline" className="mt-2">Add Card</Button>
            </div>
          <p className="text-sm text-gray-500">
            This is a placeholder for the flash card creation tool. The full implementation will allow you to create decks of flash cards from your course content.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default FlashCardCreator;
