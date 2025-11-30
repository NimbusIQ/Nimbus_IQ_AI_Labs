import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';

// FIX: Updated gemini-2.5-flash-lite to gemini-flash-lite-latest
type Model = 'gemini-2.5-pro' | 'gemini-2.5-flash' | 'gemini-flash-lite-latest';

const TaskMaster: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState<Model>('gemini-2.5-flash');
  const [useThinkingMode, setUseThinkingMode] = useState(false);
  const [result, setResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setResult('');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      
      const config: any = {};
      if (useThinkingMode && model === 'gemini-2.5-pro') {
        config.thinkingConfig = { thinkingBudget: 32768 };
      }

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: Object.keys(config).length > 0 ? config : undefined,
      });

      setResult(response.text);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to generate content: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="model-select" className="block text-sm font-medium text-gray-300 mb-1">
                Select Model
              </label>
              <select
                id="model-select"
                value={model}
                onChange={(e) => setModel(e.target.value as Model)}
                className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {/* FIX: Updated gemini-2.5-flash-lite to gemini-flash-lite-latest */}
                <option value="gemini-flash-lite-latest">Flash Lite (Fastest)</option>
                <option value="gemini-2.5-flash">Flash (Balanced)</option>
                <option value="gemini-2.5-pro">Pro (Most Capable)</option>
              </select>
            </div>
            <div className="flex items-end">
              <div className="flex items-center">
                <input
                  id="thinking-mode"
                  type="checkbox"
                  checked={useThinkingMode}
                  onChange={(e) => setUseThinkingMode(e.target.checked)}
                  disabled={model !== 'gemini-2.5-pro'}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600 disabled:opacity-50"
                />
                <label htmlFor="thinking-mode" className={`ml-2 block text-sm ${model !== 'gemini-2.5-pro' ? 'text-gray-500' : 'text-gray-300'}`}>
                  Use Thinking Mode (Pro only)
                </label>
              </div>
            </div>
          </div>
          <div>
            <label htmlFor="prompt-textarea" className="block text-sm font-medium text-gray-300 mb-1">
              Your Prompt
            </label>
            <textarea
              id="prompt-textarea"
              rows={8}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Explain the theory of relativity as if I'm five."
              className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleGenerate} isLoading={isLoading}>
              Generate
            </Button>
          </div>
        </div>
      </Card>

      {(isLoading || result || error) && (
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-2">Result</h3>
            {isLoading && (
              <div className="flex items-center justify-center p-8">
                <div className="flex items-center space-x-3">
                  <Spinner />
                  <span>Processing your request...</span>
                </div>
              </div>
            )}
            {error && <p className="text-red-400">{error}</p>}
            {result && (
              <div className="prose prose-invert max-w-none prose-p:text-gray-300 prose-headings:text-white">
                <pre className="whitespace-pre-wrap font-sans bg-gray-900/50 p-4 rounded-lg">{result}</pre>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

export default TaskMaster;