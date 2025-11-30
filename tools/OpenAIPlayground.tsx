
import React, { useState } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';

type OpenAIModel = 'gpt-4' | 'gpt-3.5-turbo';

const OpenAIPlayground: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState<OpenAIModel>('gpt-4');
  const [result, setResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Mock function to simulate calling the OpenAI API
  const mockOpenAICall = (model: OpenAIModel, prompt: string): Promise<string> => {
    console.log(`Mocking OpenAI call for model: ${model} with prompt: "${prompt}"`);
    return new Promise(resolve => {
      setTimeout(() => {
        const response = `This is a simulated response from the OpenAI **${model}** model for your prompt:\n\n*${prompt}*\n\nIn a real application, this would contain the AI-generated text based on your input. Since this is a demonstration, we're showing this placeholder text to illustrate the UI's functionality.`;
        resolve(response);
      }, 1500); // Simulate network delay
    });
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setResult('');

    try {
      // NOTE: This is a mocked API call for demonstration purposes.
      // In a real application, you would replace this with an actual API
      // request to the OpenAI service, handling authentication and data fetching.
      const response = await mockOpenAICall(model, prompt);
      setResult(response);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to get response: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="p-6 space-y-4">
          <div>
            <label htmlFor="model-select" className="block text-sm font-medium text-gray-300 mb-1">
              Select OpenAI Model
            </label>
            <select
              id="model-select"
              value={model}
              onChange={(e) => setModel(e.target.value as OpenAIModel)}
              className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="gpt-4">GPT-4 (Most Capable)</option>
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo (Fastest)</option>
            </select>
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
              placeholder="e.g., Write a short story about a robot who discovers music."
              className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleGenerate} isLoading={isLoading}>
              Generate with OpenAI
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
                  <span>Querying OpenAI...</span>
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

export default OpenAIPlayground;
