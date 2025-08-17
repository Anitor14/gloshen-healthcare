import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PlusCircle } from 'lucide-react';
import { motion, PanInfo } from 'framer-motion';

interface Node {
  id: number;
  text: string;
  x: number;
  y: number;
}

interface Edge {
  sourceId: number;
  targetId: number;
}

const MindMapCreator: React.FC = () => {
  const [nodes, setNodes] = useState<Node[]>([
    { id: 1, text: 'Central Idea', x: 300, y: 200 },
  ]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [title, setTitle] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const addNode = () => {
    const newNode: Node = {
      id: Date.now(),
      text: 'New Topic',
      x: Math.random() * 500,
      y: Math.random() * 300,
    };
    setNodes(prev => [...prev, newNode]);

    if (selectedNodeId) {
        const newEdge: Edge = {
            sourceId: selectedNodeId,
            targetId: newNode.id,
        };
        setEdges(prev => [...prev, newEdge]);
    }
  };

  const handleNodeDrag = (nodeId: number, info: PanInfo) => {
    setNodes(prev => prev.map(n =>
        n.id === nodeId
        ? { ...n, x: n.x + info.delta.x, y: n.y + info.delta.y }
        : n
    ));
  };

  const handleNodeTextChange = (nodeId: number, newText: string) => {
    setNodes(prev => prev.map(n =>
        n.id === nodeId ? { ...n, text: newText } : n
    ));
  };

  const getNodeById = (id: number) => nodes.find(n => n.id === id);

  return (
    <Card className="border-dashed border-2 border-gray-300 dark:border-gray-700 shadow-none">
      <CardHeader>
        <CardTitle>Mind Map Creator</CardTitle>
        <CardDescription>Visually organize your course content.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Input
              placeholder="Mind Map Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="max-w-xs"
            />
            <Button onClick={addNode}>
              <PlusCircle className="mr-2 h-4 w-4" /> Add Node
            </Button>
          </div>

          <div
            ref={canvasRef}
            className="relative w-full h-96 rounded-lg bg-gray-50 dark:bg-gray-800/50 border overflow-hidden"
          >
            {/* Render Edges */}
            <svg className="absolute top-0 left-0 w-full h-full pointer-events-none">
              {edges.map(edge => {
                const sourceNode = getNodeById(edge.sourceId);
                const targetNode = getNodeById(edge.targetId);
                if (!sourceNode || !targetNode) return null;
                return (
                  <line
                    key={`${edge.sourceId}-${edge.targetId}`}
                    x1={sourceNode.x + 50} y1={sourceNode.y + 25}
                    x2={targetNode.x + 50} y2={targetNode.y + 25}
                    className="stroke-gray-400 dark:stroke-gray-600"
                    strokeWidth="2"
                  />
                );
              })}
            </svg>

            {/* Render Nodes */}
            {nodes.map(node => (
              <motion.div
                key={node.id}
                drag
                onDrag={(event, info) => handleNodeDrag(node.id, info)}
                dragMomentum={false}
                className={`absolute p-2 rounded-lg cursor-pointer shadow-lg ${selectedNodeId === node.id ? 'ring-2 ring-blue-500' : ''}`}
                style={{
                  left: node.x,
                  top: node.y,
                  backgroundColor: 'white',
                }}
                onClick={() => setSelectedNodeId(node.id)}
              >
                <Input
                  value={node.text}
                  onChange={(e) => handleNodeTextChange(node.id, e.target.value)}
                  className="w-24 text-center border-none focus:ring-0"
                />
              </motion.div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MindMapCreator;
