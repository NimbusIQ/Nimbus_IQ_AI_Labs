
import React, { useState, useEffect } from 'react';
import { GoogleGenAI, type GroundingChunk } from '@google/genai';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';

type Mode = 'search' | 'maps';

const GroundingExplorer: React.FC = () => {
  const [mode, setMode] = useState<Mode>('search');
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState('');
  const [sources, setSources] = useState<GroundingChunk[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ latitude: number, longitude: number } | null>(null);

  useEffect(() => {
    if (mode === 'maps' && !location) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        () => {
          setError('Could not get your location. Please enable location services in your browser.');
        }
      );
    }
  }, [mode, location]);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt.');
      return;
    }
    if(mode === 'maps' && !location) {
        setError('Location is required for Maps grounding. Please allow access.');
        return;
    }

    setIsLoading(true);
    setError(null);
    setResult('');
    setSources([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      
      const config: any = {
        tools: mode === 'search' ? [{googleSearch: {}}] : [{googleMaps: {}}],
      };
      if (mode === 'maps' && location) {
          config.toolConfig = { retrievalConfig: { latLng: location } };
      }

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config
      });

      setResult(response.text);
      setSources(response.candidates?.[0]?.groundingMetadata?.groundingChunks || []);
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
          <div className="flex justify-center bg-gray-700/50 rounded-lg p-1">
            <button onClick={() => setMode('search')} className={`w-1/2 py-2 text-sm font-medium rounded-md transition-colors ${mode === 'search' ? 'bg-indigo-600 text-white' : 'text-gray-300'}`}>
              Google Search
            </button>
            <button onClick={() => setMode('maps')} className={`w-1/2 py-2 text-sm font-medium rounded-md transition-colors ${mode === 'maps' ? 'bg-indigo-600 text-white' : 'text-gray-300'}`}>
              Google Maps
            </button>
          </div>
          <div>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={mode === 'search' ? 'e.g., Who won the latest F1 race?' : 'e.g., Find good pizza places near me.'}
              className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleGenerate} isLoading={isLoading}>
              Explore
            </Button>
          </div>
        </div>
      </Card>

      {(isLoading || result || error || sources.length > 0) && (
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-2">Result</h3>
            {isLoading && <div className="flex justify-center p-8"><Spinner /></div>}
            {error && <p className="text-red-400">{error}</p>}
            {result && <div className="prose prose-invert max-w-none whitespace-pre-wrap">{result}</div>}
            
            {sources.length > 0 && (
                <div className="mt-6">
                    <h4 className="font-semibold mb-2 text-gray-300">Sources:</h4>
                    <ul className="list-disc list-inside space-y-2">
                        {sources.map((chunk, index) => {
                            const web = chunk.web;
                            const maps = chunk.maps;
                            const sourceUri = web?.uri || maps?.uri;
                            const sourceTitle = web?.title || (maps as any)?.title || sourceUri;

                            if (!sourceUri) {
                                return null;
                            }

                            const reviewSnippets = maps?.placeAnswerSources?.reviewSnippets
                                ?.map((review: any, sIndex: number) => {
                                    // FIX: Access review properties directly. Cast to any to avoid type mismatch with SDK.
                                    if (!review || !review.uri || !review.text) return null;
                                    return (
                                        <li key={`${index}-snippet-${sIndex}`} className="ml-4">
                                            <a href={review.uri} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">
                                                Review: "{review.text.substring(0, 50)}..."
                                            </a>
                                        </li>
                                    );
                                })
                                .filter(Boolean);
                            
                            return (
                                <li key={index}>
                                    <a href={sourceUri} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">{sourceTitle}</a>
                                    {reviewSnippets && reviewSnippets.length > 0 && (
                                        <ul className="list-[circle] list-inside mt-1">{reviewSnippets}</ul>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

export default GroundingExplorer;
