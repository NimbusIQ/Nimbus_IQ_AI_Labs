
import React from 'react';
import type { Tool } from '../types';
import { TOOLS } from '../constants';

interface SidebarProps {
  activeTool: Tool;
  setActiveTool: (tool: Tool) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTool, setActiveTool }) => {
  return (
    <aside className="w-64 bg-gray-950/70 backdrop-blur-sm border-r border-gray-700/50 p-4 flex flex-col">
      <div className="flex items-center mb-8">
        <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M4 17v4M2 19h4M17 3v4M15 5h4M19 17v4M17 19h4M12 9a2 2 0 100-4 2 2 0 000 4zM5 19a2 2 0 100-4 2 2 0 000 4zM19 19a2 2 0 100-4 2 2 0 000 4zM12 19a2 2 0 100-4 2 2 0 000 4zM12 5a2 2 0 100-4 2 2 0 000 4z" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-white">Nimbus IQ</h1>
      </div>
      <nav className="flex-1 space-y-2">
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool)}
            className={`w-full flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200 ${
              activeTool.id === tool.id
                ? 'bg-indigo-600 text-white shadow-lg'
                : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
            }`}
          >
            <tool.icon className="w-5 h-5 mr-3" />
            <span>{tool.name}</span>
          </button>
        ))}
      </nav>
      <div className="mt-auto text-center text-xs text-gray-500">
        <p>AI Research Lab</p>
        <p>&copy; 2024</p>
      </div>
    </aside>
  );
};
