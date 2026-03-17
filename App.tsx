
import React from 'react';
import FaceStudioApp from './FaceStudioApp';

const App: React.FC = () => {
  return (
    <div className="flex h-screen bg-buff-dark text-white overflow-hidden font-sans">
      {/* Main Content Area - No sidebar needed for single app */}
      <main className="flex-1 relative overflow-hidden bg-buff-dark">
        <div className="w-full h-full overflow-y-auto">
           <FaceStudioApp />
        </div>
      </main>
    </div>
  );
};

export default App;
