import React, { useState } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { fileToGenerativePart } from '../utils/helpers';
import { Spinner } from '../components/ui/Spinner';
import { DownloadIcon, SendIcon } from '../components/Icons';

type Tab = 'generate' | 'analyze' | 'edit' | 'upscale';
type AspectRatio = "1:1" | "16:9" | "9:16" | "4:3" | "3:4";

const ImageStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('generate');
  const [prompt, setPrompt] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null); // For previews
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null); // For side-by-side view
  const [result, setResult] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("1:1");
  const [loadingStates, setLoadingStates] = useState({
    generate: false,
    analyze: false,
    edit: false,
    upscale: false,
  });
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const filePreviewUrl = URL.createObjectURL(file);
      setImageUrl(filePreviewUrl);
      setOriginalImageUrl(filePreviewUrl); // Set for side-by-side view
      setResult(null); // Clear previous results
    }
  };
  
  const resetState = () => {
    setPrompt('');
    setImageFile(null);
    setImageUrl(null);
    setOriginalImageUrl(null);
    setResult(null);
    setError(null);
  }

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    resetState();
  }

  const handleSubmit = async () => {
    const currentTab = activeTab; // Capture tab state for async function
    if (!prompt.trim() && (currentTab === 'generate' || currentTab === 'edit')) {
      setError('Please enter a prompt.');
      return;
    }
    if ((currentTab === 'analyze' || currentTab === 'edit' || currentTab === 'upscale') && !imageFile) {
        setError('Please upload an image.');
        return;
    }

    setLoadingStates(prev => ({ ...prev, [currentTab]: true }));
    setError(null);
    if(currentTab !== 'analyze') setResult(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

      if (currentTab === 'generate') {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt,
            config: {
              numberOfImages: 1,
              outputMimeType: 'image/jpeg',
              aspectRatio: aspectRatio,
            },
        });
        const base64ImageBytes = response.generatedImages[0].image.imageBytes;
        setResult(`data:image/jpeg;base64,${base64ImageBytes}`);
      } else if (currentTab === 'analyze') {
        const imagePart = await fileToGenerativePart(imageFile!);
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: { parts: [imagePart, { text: prompt || "Describe this image in detail." }] }
        });
        setResult(response.text);
      } else if (currentTab === 'edit' || currentTab === 'upscale') {
        const imagePart = await fileToGenerativePart(imageFile!);
        const actionPrompt = currentTab === 'upscale' ? `Upscale this image to a higher resolution, enhancing details and clarity. ${prompt}` : prompt;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [imagePart, { text: actionPrompt }] },
            config: { responseModalities: [Modality.IMAGE] },
        });
        const part = response.candidates?.[0]?.content?.parts?.[0];
        if (part?.inlineData) {
            const base64ImageBytes = part.inlineData.data;
            setResult(`data:image/png;base64,${base64ImageBytes}`);
        } else {
            throw new Error("No image was returned. The model may have refused the prompt.");
        }
      }
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Operation failed: ${errorMessage}`);
    } finally {
        setLoadingStates(prev => ({ ...prev, [currentTab]: false }));
    }
  };

  const handleSaveImage = () => {
    if (!result || result.startsWith('data:image/') === false) return;
    const link = document.createElement('a');
    link.href = result;
    const fileExtension = result.split(';')[0].split('/')[1];
    link.download = `nimbus-iq-image.${fileExtension || 'png'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSendToEdit = async () => {
    if (!result || result.startsWith('data:image/') === false) return;
    const response = await fetch(result);
    const blob = await response.blob();
    const file = new File([blob], "generated-image.png", { type: blob.type });

    setActiveTab('edit');
    setPrompt('');
    setImageFile(file);
    const filePreviewUrl = URL.createObjectURL(file);
    setImageUrl(filePreviewUrl);
    setOriginalImageUrl(filePreviewUrl);
    setResult(null);
    setError(null);
  }

  const renderContent = () => {
    const isLoading = loadingStates[activeTab];
    return (
      <div className="p-6 space-y-4">
        { (activeTab === 'analyze' || activeTab === 'edit' || activeTab === 'upscale') && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Upload Image</label>
              <input type="file" accept="image/*" onChange={handleFileChange} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"/>
              {imageUrl && activeTab === 'analyze' && <img src={imageUrl} alt="upload-preview" className="mt-4 rounded-lg max-h-64 mx-auto"/>}
            </div>
        )}
        <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
                {activeTab === 'generate' && 'Prompt'}
                {activeTab === 'edit' && 'Edit Instruction'}
                {activeTab === 'analyze' && 'Question (optional)'}
                {activeTab === 'upscale' && 'Additional instructions (optional)'}
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                activeTab === 'generate' ? 'e.g., A photo of an astronaut riding a horse on Mars' :
                activeTab === 'analyze' ? 'e.g., What is in this image?' :
                activeTab === 'edit' ? 'e.g., Add a retro filter' :
                'e.g., Make the colors more vibrant'
              }
              className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
        </div>
        {activeTab === 'generate' && (
             <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Aspect Ratio</label>
              <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as AspectRatio)} className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                  <option value="1:1">1:1 (Square)</option>
                  <option value="16:9">16:9 (Landscape)</option>
                  <option value="9:16">9:16 (Portrait)</option>
                  <option value="4:3">4:3</option>
                  <option value="3:4">3:4</option>
              </select>
            </div>
        )}
        <div className="flex justify-end">
            <Button onClick={handleSubmit} isLoading={isLoading}>
                {activeTab === 'generate' ? 'Generate' : activeTab === 'analyze' ? 'Analyze' : activeTab === 'edit' ? 'Apply Edit' : 'Upscale'}
            </Button>
        </div>
      </div>
    );
  };
  
  const isLoading = Object.values(loadingStates).some(Boolean);

  return (
    <div className="space-y-6">
        <Card>
            <div className="border-b border-gray-700/50">
                <nav className="-mb-px flex space-x-6 px-6">
                { (['generate', 'analyze', 'edit', 'upscale'] as Tab[]).map((tab) => (
                    <button key={tab} onClick={() => handleTabChange(tab)}
                        className={`capitalize whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                        activeTab === tab ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'
                        }`}
                    >
                        {tab}
                    </button>
                ))}
                </nav>
            </div>
            {renderContent()}
        </Card>

        {(isLoading || result || error) && (
            <Card>
                <div className="p-6">
                    <h3 className="text-lg font-semibold mb-2">Result</h3>
                    {isLoading && <div className="flex justify-center p-8"><Spinner/></div>}
                    {error && <p className="text-red-400">{error}</p>}
                    {result && (
                      <div>
                        {activeTab === 'analyze' ? (
                           <p className="whitespace-pre-wrap">{result}</p>
                        ) : activeTab === 'generate' ? (
                          <div className="space-y-4">
                            <img src={result} alt="generated result" className="rounded-lg max-w-full h-auto mx-auto"/>
                            <div className="flex justify-center gap-4">
                                <Button onClick={handleSaveImage} className="bg-gray-600 hover:bg-gray-700">
                                    <DownloadIcon className="w-5 h-5 mr-2"/>
                                    Save Image
                                </Button>
                                <Button onClick={handleSendToEdit}>
                                    <SendIcon className="w-5 h-5 mr-2"/>
                                    Send to Edit
                                </Button>
                            </div>
                          </div>
                        ) : (activeTab === 'edit' || activeTab === 'upscale') && (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                                <div className="text-center">
                                    <h4 className="font-semibold mb-2 text-gray-300">Original</h4>
                                    <img src={originalImageUrl!} alt="original" className="rounded-lg max-w-full h-auto mx-auto"/>
                                </div>
                                <div className="text-center">
                                    <h4 className="font-semibold mb-2 text-gray-300">Result</h4>
                                    <img src={result} alt="edited result" className="rounded-lg max-w-full h-auto mx-auto"/>
                                </div>
                            </div>
                             <div className="flex justify-center">
                                <Button onClick={handleSaveImage} className="bg-gray-600 hover:bg-gray-700">
                                    <DownloadIcon className="w-5 h-5 mr-2"/>
                                    Save Result
                                </Button>
                             </div>
                          </div>
                        )}
                      </div>
                    )}
                </div>
            </Card>
        )}
    </div>
  );
};

export default ImageStudio;