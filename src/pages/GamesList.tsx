// @ts-nocheck - Temporary disable for React 19/Types 18 mismatch
import React from 'react';
import { Link } from 'react-router-dom';

function GamesList() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-8">
          Medical Training Games
        </h1>
        
        <div className="grid md:grid-cols-2 gap-8">
          {/* Surgical Training Precision */}
          <div className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6">
              <h2 className="text-2xl font-bold text-white mb-2">
                🎯 Surgical Training Precision
              </h2>
              <p className="text-blue-100">
                3D Surgical Training for Eye-Hand Coordination
              </p>
            </div>
            
            <div className="p-6">
              <div className="space-y-3 mb-6">
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-3"></span>
                  <span>Progressive difficulty levels</span>
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-3"></span>
                  <span>Real-time precision tracking</span>
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-3"></span>
                  <span>Tremor analysis</span>
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-3"></span>
                  <span>3D surgical tools simulation</span>
                </div>
              </div>
              
              <div className="space-y-2 mb-6">
                <h4 className="font-semibold text-gray-700">Available Routes:</h4>
                <div className="text-sm text-gray-600">
                  <code>/surgical-training</code>
                </div>
                <div className="text-sm text-gray-600">
                  <code>/ball-arrangement</code>
                </div>
              </div>
              
              <Link
                to="/surgical-training"
                className="block w-full bg-blue-600 text-white text-center py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Start Training
              </Link>
            </div>
          </div>

          {/* Future Games Placeholder */}
          <div className="bg-white rounded-xl shadow-lg overflow-hidden opacity-75">
            <div className="bg-gradient-to-r from-gray-400 to-gray-500 p-6">
              <h2 className="text-2xl font-bold text-white mb-2">
                🔬 More Games
              </h2>
              <p className="text-gray-100">
                Additional medical training modules coming soon
              </p>
            </div>
            
            <div className="p-6">
              <div className="space-y-3 mb-6">
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
                  <span>Diagnostic challenges</span>
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
                  <span>Anatomy quizzes</span>
                </div>
                <div className="flex items-center">
                  <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
                  <span>Procedure simulations</span>
                </div>
              </div>
              
              <button
                disabled
                className="block w-full bg-gray-400 text-white text-center py-3 rounded-lg font-semibold cursor-not-allowed"
              >
                Coming Soon
              </button>
            </div>
          </div>
        </div>
        
        <div className="mt-12 text-center">
          <Link
            to="/"
            className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default GamesList;
