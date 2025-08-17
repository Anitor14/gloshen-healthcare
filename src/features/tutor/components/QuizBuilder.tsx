import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Trash2, PlusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Answer {
  text: string;
}

interface Question {
  id: number;
  questionText: string;
  answers: Answer[];
  correctAnswerIndex: number;
}

const QuizBuilder: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [quizTitle, setQuizTitle] = useState('');
  const [currentQuestionText, setCurrentQuestionText] = useState('');
  const [currentAnswers, setCurrentAnswers] = useState(['', '', '', '']);
  const [correctAnswerIndex, setCorrectAnswerIndex] = useState<number | null>(null);

  const handleAddQuestion = () => {
    if (!currentQuestionText || currentAnswers.some(a => !a) || correctAnswerIndex === null) {
      alert('Please fill out the question, all four answers, and select the correct answer.');
      return;
    }

    const newQuestion: Question = {
      id: Date.now(),
      questionText: currentQuestionText,
      answers: currentAnswers.map(text => ({ text })),
      correctAnswerIndex: correctAnswerIndex,
    };

    setQuestions(prev => [...prev, newQuestion]);

    // Reset form
    setCurrentQuestionText('');
    setCurrentAnswers(['', '', '', '']);
    setCorrectAnswerIndex(null);
  };

  const handleDeleteQuestion = (id: number) => {
    setQuestions(prev => prev.filter(q => q.id !== id));
  };

  const handleAnswerChange = (index: number, value: string) => {
    const newAnswers = [...currentAnswers];
    newAnswers[index] = value;
    setCurrentAnswers(newAnswers);
  };

  return (
    <Card className="border-dashed border-2 border-gray-300 dark:border-gray-700 shadow-none">
      <CardHeader>
        <CardTitle>Quiz Builder</CardTitle>
        <CardDescription>Add questions and answers for your quiz.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Quiz Title Input */}
          <div>
            <Label htmlFor="quiz-title" className="font-semibold">Quiz Title</Label>
            <Input
              id="quiz-title"
              placeholder="e.g., Cardiology Basics Quiz"
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              className="mt-1"
            />
          </div>

          {/* Add Question Form */}
          <div className="p-4 border rounded-lg space-y-4 bg-gray-50 dark:bg-gray-800/50">
            <h4 className="font-semibold">Add a New Question</h4>
            <div>
              <Label htmlFor="question-text">Question</Label>
              <Input
                id="question-text"
                placeholder="What is the primary pacemaker of the heart?"
                value={currentQuestionText}
                onChange={(e) => setCurrentQuestionText(e.target.value)}
              />
            </div>
            <div>
              <Label>Answers</Label>
              <RadioGroup onValueChange={(value) => setCorrectAnswerIndex(Number(value))} value={correctAnswerIndex?.toString()}>
                {currentAnswers.map((answer, index) => (
                  <div key={index} className="flex items-center space-x-2 mt-2">
                    <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                    <Input
                      placeholder={`Answer ${index + 1}`}
                      value={answer}
                      onChange={(e) => handleAnswerChange(index, e.target.value)}
                    />
                  </div>
                ))}
              </RadioGroup>
            </div>
            <Button onClick={handleAddQuestion} className="w-full">
              <PlusCircle className="mr-2 h-4 w-4" /> Add Question to Quiz
            </Button>
          </div>

          {/* List of Added Questions */}
          <div>
            <h4 className="font-semibold mb-2">Quiz Questions ({questions.length})</h4>
            <div className="space-y-2">
              <AnimatePresence>
                {questions.map((q, index) => (
                  <motion.div
                    key={q.id}
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    className="p-3 border rounded-md bg-white dark:bg-gray-800 flex justify-between items-start"
                  >
                    <div>
                      <p className="font-medium">{index + 1}. {q.questionText}</p>
                      <ul className="list-disc pl-5 mt-1 text-sm text-gray-600 dark:text-gray-400">
                        {q.answers.map((ans, ansIndex) => (
                          <li key={ansIndex} className={ansIndex === q.correctAnswerIndex ? 'font-bold text-green-600' : ''}>
                            {ans.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteQuestion(q.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {questions.length === 0 && (
                 <p className="text-center text-gray-500 py-4">No questions added yet.</p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default QuizBuilder;
