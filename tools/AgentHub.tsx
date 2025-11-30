import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { SearchIcon, SparklesIcon, MessageSquareIcon, ImageIcon } from '../components/Icons';

type Agent = 'researcher' | 'analyst' | 'writer' | 'artist';

interface AgentConfig {
  id: Agent;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const AGENTS: AgentConfig[] = [
  { id: 'researcher', name: 'Researcher', description: 'Uses Google Search to find up-to-date info.', icon: SearchIcon },
  { id: 'analyst', name: 'Analyst', description: 'Uses Thinking Mode for deep analysis.', icon: SparklesIcon },
  { id: 'writer', name: 'Writer', description: 'Crafts well-written text content.', icon: MessageSquareIcon },
  { id: 'artist', name: 'Artist', description: 'Generates images from prompts.', icon: ImageIcon },
];

interface AgentResult {
  content: string;
  type: 'text' | 'image' | 'error';
}

const AgentHub: React.FC = () => {
  const [selectedAgents, setSelectedAgents] = useState<Set<Agent>>(new Set(['writer']));
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<Partial<Record<Agent, AgentResult>>>({});

  const handleAgentToggle = (agentId: Agent) => {
    setSelectedAgents(prev => {
      const newSet = new Set(prev);
      if (newSet.has(agentId)) {
        newSet.delete(agentId);
      } else {
        newSet.add(agentId);
      }
      return newSet;
    });
  };

  const executeTask = async () => {
    if (!prompt.trim() || selectedAgents.size === 0) {
      // Simple validation, can be improved with error state
      return;
    }
    setIsLoading(true);
    setResults({});

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

    const tasks: Promise<void>[] = Array.from(selectedAgents).map(async (agentId) => {
      try {
        let result: AgentResult | null = null;
        switch (agentId) {
          case 'researcher': {
            const response = await ai.models.generateContent({
              model: "gemini-2.5-flash",
              contents: `Provide a research summary based on the latest information for the following topic: "${prompt}"`,
              config: { tools: [{ googleSearch: {} }] },
            });
            result = { content: response.text, type: 'text' };
            break;
          }
          case 'analyst': {
            const response = await ai.models.generateContent({
              model: "gemini-2.5-pro",
              contents: `Perform a deep and thorough analysis of the following prompt, providing structured insights: "${prompt}"`,
              config: { thinkingConfig: { thinkingBudget: 32768 } },
            });
            result = { content: response.text, type: 'text' };
            break;
          }
          case 'writer': {
            const response = await ai.models.generateContent({
              model: "gemini-2.5-flash",
              contents: `Write a well-structured piece based on this prompt: "${prompt}"`,
            });
            result = { content: response.text, type: 'text' };
            break;
          }
          case 'artist': {
            const response = await ai.models.generateImages({
              model: 'imagen-4.0-generate-001',
              prompt: prompt,
              config: { numberOfImages: 1, outputMimeType: 'image/jpeg', aspectRatio: '16:9' },
            });
            const base64ImageBytes = response.generatedImages[0].image.imageBytes;
            result = { content: `data:image/jpeg;base64,${base64ImageBytes}`, type: 'image' };
            break;
          }
        }
        if (result) {
          setResults(prev => ({ ...prev, [agentId]: result }));
        }
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
        setResults(prev => ({ ...prev, [agentId]: { content: `Agent failed: ${errorMessage}`, type: 'error' } }));
      }
    });

    await Promise.allSettled(tasks);
    setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="p-6 space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">1. Assemble Your AI Crew</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {AGENTS.map((agent) => (
                <div
                  key={agent.id}
                  onClick={() => handleAgentToggle(agent.id)}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    selectedAgents.has(agent.id) ? 'border-indigo-500 bg-indigo-900/30' : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center mb-2">
                    <agent.icon className="w-6 h-6 mr-3 text-indigo-400" />
                    <h4 className="font-bold text-white">{agent.name}</h4>
                  </div>
                  <p className="text-xs text-gray-400">{agent.description}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">2. Assign the Master Task</h3>
            <textarea
              rows={5}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Write a blog post about the future of AI in creative industries, and create a header image for it."
              className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={executeTask} isLoading={isLoading} disabled={!prompt.trim() || selectedAgents.size === 0}>
              Execute Task
            </Button>
          </div>
        </div>
      </Card>

      {(isLoading || Object.keys(results).length > 0) && (
        <div>
            <h2 className="text-2xl font-bold text-white mb-4">Agent Collaboration Log</h2>
            {isLoading && !Object.keys(results).length && (
                <Card className="p-6">
                    <div className="flex items-center justify-center p-8">
                        <Spinner />
                        <span className="ml-3">The AI crew is working on your task...</span>
                    </div>
                </Card>
            )}
             <div className="space-y-4">
                {AGENTS.filter(a => selectedAgents.has(a.id)).map(agent => {
                    const result = results[agent.id];
                    return (
                        <Card key={agent.id}>
                            <div className="p-6">
                                <div className="flex items-center mb-3">
                                    <agent.icon className="w-6 h-6 mr-3 text-indigo-400" />
                                    <h3 className="text-lg font-semibold text-white">{agent.name}'s Contribution</h3>
                                </div>
                                {isLoading && !result ? (
                                    <div className="flex items-center text-gray-400">
                                        <Spinner /> <span className="ml-2">Working...</span>
                                    </div>
                                ) : result ? (
                                    <div>
                                        {result.type === 'error' && <p className="text-red-400 whitespace-pre-wrap">{result.content}</p>}
                                        {result.type === 'text' && <p className="whitespace-pre-wrap text-gray-300">{result.content}</p>}
                                        {result.type === 'image' && <img src={result.content} alt="Generated by Artist" className="rounded-lg max-w-sm mx-auto" />}
                                    </div>
                                ) : null}
                            </div>
                        </Card>
                    );
                })}
            </div>
        </div>
      )}
    </div>
  );
};

export default AgentHub;
