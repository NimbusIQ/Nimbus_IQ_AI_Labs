import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import type { Tool } from './types';
import { TOOLS } from './constants';
import Chatbot from './tools/Chatbot';
import ImageStudio from './tools/ImageStudio';
import GroundingExplorer from './tools/GroundingExplorer';
import TaskMaster from './tools/TaskMaster';
import AudioSuite from './tools/AudioSuite';
import VideoLab from './tools/VideoLab';
import VoiceAssistant from './tools/VoiceAssistant';
import OpenAIPlayground from './tools/OpenAIPlayground';
import AgentHub from './tools/AgentHub';

const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState<Tool>(TOOLS[0]);

  const renderActiveTool = () => {
    switch (activeTool.id) {
      case 'chatbot':
        return <Chatbot />;
      case 'image-studio':
        return <ImageStudio />;
      case 'grounding-explorer':
        return <GroundingExplorer />;
      case 'task-master':
        return <TaskMaster />;
      case 'agent-hub':
        return <AgentHub />;
      case 'audio-suite':
        return <AudioSuite />;
      case 'video-lab':
        return <VideoLab />;
      case 'voice-assistant':
        return <VoiceAssistant />;
      case 'openai-playground':
        return <OpenAIPlayground />;
      default:
        return <div className="p-8 text-center">Select a tool to get started.</div>;
    }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 font-sans">
      <Sidebar activeTool={activeTool} setActiveTool={setActiveTool} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-4 sm:p-6 lg:p-8">
          <h1 className="text-3xl font-bold text-white mb-2">{activeTool.name}</h1>
          <p className="text-gray-400 mb-6">{activeTool.description}</p>
          {renderActiveTool()}
        </div>
      </main>
    </div>
  );
};

export default App;