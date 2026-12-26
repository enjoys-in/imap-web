'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Mic } from '@/components/ui/icons';
import { insertTextIntoCompose } from '@/lib/compose/editorBridge';
import { useToastStore } from '@/stores/useToastStore';
import { cn } from '@/lib/utils';

/** The parts of the Web Speech API used here (not in TypeScript's DOM lib). */
interface SpeechResultList {
  length: number;
  [index: number]: { isFinal: boolean; 0: { transcript: string } };
}
interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: { resultIndex: number; results: SpeechResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type RecognitionCtor = new () => Recognition;

const recognitionCtor = (): RecognitionCtor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
};

/** Voice dictation: final phrases are inserted at the caret in the compose editor. */
export function ComposeVoiceDictationButton() {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<Recognition | null>(null);
  const addToast = useToastStore((s) => s.addToast);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Already stopped.
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = () => {
    const SpeechRecognition = recognitionCtor();

    if (!SpeechRecognition) {
      addToast({
        title: 'Voice dictation unavailable',
        description: 'Speech recognition is not supported in your current browser.',
        type: 'warning',
      });
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        addToast({
          title: 'Voice dictation started',
          description: 'Speak clearly into your microphone...',
          type: 'info',
          duration: 3000,
        });
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript;
          }
        }

        // Dictated words go in at the caret, followed by a space for the next phrase.
        if (transcript.trim()) insertTextIntoCompose(`${transcript.trim()} `);
      };

      recognition.onerror = (event) => {
        console.warn('[SpeechRecognition error]', event.error);
        if (event.error !== 'no-speech') {
          addToast({
            title: 'Dictation error',
            description: `Speech recognition: ${event.error}`,
            type: 'error',
          });
        }
        stopListening();
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      addToast({
        title: 'Could not start microphone',
        description: err instanceof Error ? err.message : 'Permission denied or microphone error.',
        type: 'error',
      });
      setIsListening(false);
    }
  };

  const handleToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={isListening ? 'Stop voice dictation' : 'Dictate email with voice'}
      className={cn(
        'h-7 px-2.5 rounded text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer',
        isListening
          ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse shadow-md ring-2 ring-rose-300 dark:ring-rose-900'
          : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300'
      )}
    >
      {isListening ? (
        <>
          <Mic className="w-3.5 h-3.5 animate-bounce" />
          <span>Listening...</span>
        </>
      ) : (
        <>
          <Mic className="w-3.5 h-3.5 text-neutral-500" />
          <span className="hidden sm:inline">Dictate</span>
        </>
      )}
    </button>
  );
}
