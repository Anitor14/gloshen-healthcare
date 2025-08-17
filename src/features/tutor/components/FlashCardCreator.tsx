import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Trash2, PlusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface FlashCard {
  id: number;
  front: string;
  back: string;
}

const FlashCardCreator: React.FC = () => {
  const [cards, setCards] = useState<FlashCard[]>([]);
  const [deckTitle, setDeckTitle] = useState('');
  const [frontText, setFrontText] = useState('');
  const [backText, setBackText] = useState('');

  const handleAddCard = () => {
    if (!frontText || !backText) {
      alert('Please fill out both the front and back of the card.');
      return;
    }

    const newCard: FlashCard = {
      id: Date.now(),
      front: frontText,
      back: backText,
    };

    setCards(prev => [...prev, newCard]);

    // Reset form
    setFrontText('');
    setBackText('');
  };

  const handleDeleteCard = (id: number) => {
    setCards(prev => prev.filter(c => c.id !== id));
  };

  return (
    <Card className="border-dashed border-2 border-gray-300 dark:border-gray-700 shadow-none">
      <CardHeader>
        <CardTitle>Flash Card Creator</CardTitle>
        <CardDescription>Build a deck of flash cards for your course.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Deck Title Input */}
          <div>
            <Label htmlFor="deck-title" className="font-semibold">Deck Title</Label>
            <Input
              id="deck-title"
              placeholder="e.g., Pharmacology Mnemonics"
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              className="mt-1"
            />
          </div>

          {/* Add Card Form */}
          <div className="p-4 border rounded-lg space-y-4 bg-gray-50 dark:bg-gray-800/50">
            <h4 className="font-semibold">Add a New Card</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="front-text">Front of Card</Label>
                <Textarea
                  id="front-text"
                  placeholder="e.g., What does 'PO' mean?"
                  value={frontText}
                  onChange={(e) => setFrontText(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="back-text">Back of Card</Label>
                <Textarea
                  id="back-text"
                  placeholder="e.g., Per Os (by mouth)"
                  value={backText}
                  onChange={(e) => setBackText(e.target.value)}
                />
              </div>
            </div>
            <Button onClick={handleAddCard} className="w-full">
              <PlusCircle className="mr-2 h-4 w-4" /> Add Card to Deck
            </Button>
          </div>

          {/* List of Added Cards */}
          <div>
            <h4 className="font-semibold mb-2">Card Deck ({cards.length})</h4>
            <div className="space-y-2">
              <AnimatePresence>
                {cards.map((card, index) => (
                  <motion.div
                    key={card.id}
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    className="p-3 border rounded-md bg-white dark:bg-gray-800 flex justify-between items-start"
                  >
                    <div className="grid grid-cols-2 gap-4 w-full pr-4">
                        <div>
                            <p className="text-xs text-gray-500">Front</p>
                            <p className="font-medium">{card.front}</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">Back</p>
                            <p className="font-medium">{card.back}</p>
                        </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteCard(card.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {cards.length === 0 && (
                 <p className="text-center text-gray-500 py-4">No cards added yet.</p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default FlashCardCreator;
