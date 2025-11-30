import type { Tool } from './types';
import { SparklesIcon, MessageSquareIcon, ImageIcon, SearchIcon, MicIcon, VideoIcon, BotIcon, OpenAIIcon, UsersIcon } from './components/Icons';

export const TOOLS: Tool[] = [
  {
    id: 'chatbot',
    name: 'AI Chatbot',
    description: 'Engage in conversation, ask questions, and get instant responses.',
    icon: MessageSquareIcon,
  },
  {
    id: 'task-master',
    name: 'Task Master',
    description: 'Perform complex analysis, summarization, and content generation tasks.',
    icon: SparklesIcon,
  },
  {
    id: 'agent-hub',
    name: 'Agent Hub',
    description: 'Assemble a crew of AI agents to collaborate on complex tasks.',
    icon: UsersIcon,
  },
  {
    id: 'image-studio',
    name: 'Image Studio',
    description: 'Generate, analyze, and edit images with text prompts.',
    icon: ImageIcon,
  },
  {
    id: 'video-lab',
    name: 'Video Lab',
    description: 'Create, animate, and understand videos using AI.',
    icon: VideoIcon,
  },
  {
    id: 'audio-suite',
    name: 'Audio Suite',
    description: 'Generate speech from text and transcribe audio with your voice.',
    icon: MicIcon,
  },
  {
    id: 'voice-assistant',
    name: 'Voice Assistant',
    description: 'Have a real-time, low-latency voice conversation with Gemini.',
    icon: BotIcon,
  },
  {
    id: 'grounding-explorer',
    name: 'Grounding Explorer',
    description: 'Get up-to-date information grounded in Google Search and Maps.',
    icon: SearchIcon,
  },
  {
    id: 'openai-playground',
    name: 'OpenAI Playground',
    description: 'Experiment with various OpenAI models like GPT-4.',
    icon: OpenAIIcon,
  },
];