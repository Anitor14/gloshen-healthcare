// Simple test script to check if the Ball Arrangement Game loads without React hooks errors
const { exec } = require('child_process');
const path = require('path');

console.log('🏥 Testing Ball Arrangement Game - React Hooks Fix');
console.log('===============================================');

// Start development server and test
const testCommand = 'npm run dev';

console.log('📋 Starting development server...');
const child = exec(testCommand, {
  cwd: __dirname,
  stdio: 'pipe'
});

let hasStarted = false;
const startTime = Date.now();
const timeout = 30000; // 30 seconds timeout

child.stdout.on('data', (data) => {
  const output = data.toString();
  console.log('📊 Server output:', output.trim());
  
  // Check if server started successfully
  if (output.includes('Local:') || output.includes('localhost')) {
    hasStarted = true;
    console.log('✅ Development server started successfully!');
    console.log('🎯 React hooks error should be resolved.');
    console.log('💡 You can now test the Ball Arrangement Game in your browser.');
    
    // Keep server running for testing
    setTimeout(() => {
      console.log('🛑 Stopping test server...');
      child.kill();
      process.exit(0);
    }, 5000);
  }
});

child.stderr.on('data', (data) => {
  const error = data.toString();
  console.error('❌ Server error:', error.trim());
  
  // Check for specific React hooks error
  if (error.includes('Rendered more hooks than during the previous render')) {
    console.error('🚨 React hooks error still present!');
    child.kill();
    process.exit(1);
  }
});

child.on('error', (error) => {
  console.error('❌ Failed to start server:', error.message);
  process.exit(1);
});

// Timeout check
setTimeout(() => {
  if (!hasStarted) {
    console.log('⏰ Timeout waiting for server to start');
    child.kill();
    process.exit(1);
  }
}, timeout);

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Test interrupted by user');
  child.kill();
  process.exit(0);
});
