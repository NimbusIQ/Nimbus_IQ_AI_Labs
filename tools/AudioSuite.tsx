

import React, { useState, useRef, useEffect, useCallback } from 'react';
// FIX: Removed LiveSession as it is not an exported member.
import { GoogleGenAI, Modality } from '@google/genai';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { encode, decode, decodeAudioData } from '../utils/helpers';
import { MicIcon } from '../components/Icons';

type Tab = 'tts' | 'transcribe';

const AudioSuite: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('tts');
  const [text, setText] = useState('');
  const [transcription, setTranscription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [maxDuration, setMaxDuration] = useState<number>(0); // 0 = no limit
  
  // FIX: Replaced LiveSession with 'any' to avoid compilation error.
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const timerRef = useRef<number | null>(null);
  
  const stopRecording = useCallback(() => {
    if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
    }

    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => session.close()).catch(console.error);
        sessionPromiseRef.current = null;
    }
    
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current.mediaStream.getTracks().forEach(track => track.stop());
        mediaStreamSourceRef.current = null;
    }
    if(audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => { // Cleanup on unmount
      stopRecording();
    };
  }, [stopRecording]);

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setText('');
    setTranscription('');
    setError(null);
    if (isRecording) {
      stopRecording();
    }
  };
  
  const handleGenerateSpeech = async () => {
    if (!text.trim()) {
        setError("Please enter some text to generate speech.");
        return;
    }
    setIsLoading(true);
    setError(null);
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
            },
        });
        
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) throw new Error("No audio data received from API.");

        const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
        const source = outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(outputAudioContext.destination);
        source.start();
    } catch(e) {
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
        setError(`Speech generation failed: ${errorMessage}`);
    } finally {
        setIsLoading(false);
    }
  };

  const startRecording = async () => {
    setIsRecording(true);
    setError(null);
    setTranscription('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => console.log("Transcription session opened."),
          onmessage: (message) => {
            const text = message.serverContent?.inputTranscription?.text;
            if (text) {
              setTranscription(prev => prev + text);
            }
          },
          onerror: (e) => {
            setError(`Transcription error: ${e.message}`);
            stopRecording();
          },
          onclose: () => {
            console.log("Transcription session closed.");
            stopRecording();
          },
        },
        config: { inputAudioTranscription: {} },
      });
      
      sessionPromiseRef.current.then(() => {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        mediaStreamSourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
        scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
        
        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
          const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
          const l = inputData.length;
          const int16 = new Int16Array(l);
          for (let i = 0; i < l; i++) {
            int16[i] = inputData[i] * 32768;
          }
          const base64 = encode(new Uint8Array(int16.buffer));
          sessionPromiseRef.current?.then((session) => {
            session.sendRealtimeInput({ media: { data: base64, mimeType: 'audio/pcm;rate=16000' } });
          });
        };
        mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
        scriptProcessorRef.current.connect(audioContextRef.current.destination);
      }).catch(e => {
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
        setError(`Could not start session: ${errorMessage}`);
        stopRecording();
      });

      if (maxDuration > 0) {
        timerRef.current = window.setTimeout(() => {
          stopRecording();
        }, maxDuration * 1000);
      }

    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Could not start recording: ${errorMessage}`);
      setIsRecording(false);
    }
  };
  
  const renderTTS = () => (
    <div className="p-6 space-y-4">
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Enter text to convert to speech..." className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"/>
        <div className="flex justify-end">
            <Button onClick={handleGenerateSpeech} isLoading={isLoading}>Generate Speech</Button>
        </div>
        {error && <p className="text-red-400 mt-4">{error}</p>}
    </div>
  );
  
  const renderTranscribe = () => (
    <div className="p-6 space-y-4 text-center">
        <div className="max-w-xs mx-auto">
            <label htmlFor="duration-select" className="block text-sm font-medium text-gray-300 mb-1">
                Max Recording Duration
            </label>
            <select
                id="duration-select"
                value={maxDuration}
                onChange={(e) => setMaxDuration(Number(e.target.value))}
                disabled={isRecording}
                className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:opacity-50"
            >
                <option value={0}>No limit</option>
                <option value={15}>15 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={60}>1 minute</option>
            </select>
        </div>
        <Button onClick={isRecording ? stopRecording : startRecording} className={`w-24 h-24 rounded-full mx-auto flex items-center justify-center ${isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
            <MicIcon className="w-10 h-10" />
        </Button>
        <p className="text-gray-400">{isRecording ? "Recording..." : "Tap to start transcribing"}</p>
        {error && <p className="text-red-400 mt-4">{error}</p>}
        {transcription && (
            <Card className="mt-6 text-left">
                <div className="p-4">
                    <h3 className="font-semibold mb-2">Transcription:</h3>
                    <p className="text-gray-200">{transcription}</p>
                </div>
            </Card>
        )}
    </div>
  );

  return (
    <Card>
      <div className="border-b border-gray-700/50">
          <nav className="-mb-px flex space-x-6 px-6">
          { (['tts', 'transcribe'] as Tab[]).map((tab) => (
              <button key={tab} onClick={() => handleTabChange(tab)}
                  className={`capitalize whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'
                  }`}
              >
                  {tab === 'tts' ? 'Text-to-Speech' : 'Transcribe'}
              </button>
          ))}
          </nav>
      </div>
      {activeTab === 'tts' ? renderTTS() : renderTranscribe()}
    </Card>
  );
};

export default AudioSuite;