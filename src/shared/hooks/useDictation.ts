import { useCallback, useEffect, useRef, useState } from 'react';

/** Minimal typing for the Web Speech API (Chrome / Edge / Safari prefix it with `webkit`). */
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type RecognitionConstructor = new () => SpeechRecognitionLike;

const getRecognition = (): RecognitionConstructor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone access was blocked. Allow it in the browser settings to dictate.',
  'service-not-allowed': 'Voice typing is not allowed in this browser.',
  network: 'Voice typing needs an internet connection.',
  'no-speech': 'No speech heard. Tap the microphone and try again.',
  'audio-capture': 'No microphone found.',
};

/**
 * Voice typing: speech becomes text (Indonesian by default) and is handed to `onText` as each phrase is final.
 * The browser sends the audio to its speech service (Google / Apple), so it needs internet; nothing is recorded or
 * stored by the app. Not available in Firefox: `isSupported` is false there and the mic button hides.
 */
export const useDictation = (onText: (text: string) => void, lang = 'id-ID') => {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const isSupported = Boolean(getRecognition());

  const stop = useCallback(() => recognitionRef.current?.stop(), []);

  const start = useCallback(() => {
    const Recognition = getRecognition();
    if (!Recognition) return;
    recognitionRef.current?.stop();
    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.continuous = true;
    recognition.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) {
          const text = result[0].transcript.trim();
          if (text) onTextRef.current(text);
        }
      }
    };
    recognition.onerror = (event) => {
      if (event.error !== 'aborted') setError(ERROR_MESSAGES[event.error] ?? `Voice typing stopped (${event.error}).`);
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    setError(null);
    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [lang]);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  return { isSupported, isListening, error, start, stop };
};
