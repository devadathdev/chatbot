"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRecognitionState = "idle" | "listening" | "processing" | "error";

type UseSpeechRecognitionOptions = {
  language?: string;
  onResult?: (text: string) => void;
  onError?: (error: string) => void;
};

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
) {
  const { language = "en-US", onResult, onError } = options;
  const [state, setState] = useState<SpeechRecognitionState>("idle");
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isListeningRef = useRef(false);

  const isSupported =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const startListening = useCallback(() => {
    if (!isSupported) {
      onError?.("Speech recognition not supported in this browser");
      return;
    }

    if (isListeningRef.current) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onstart = () => {
      setState("listening");
      isListeningRef.current = true;
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const current = event.results[event.results.length - 1];
      const text = current[0].transcript;
      setTranscript(text);

      if (current.isFinal) {
        setState("processing");
        onResult?.(text);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setState("error");
      isListeningRef.current = false;
      onError?.(event.error);
    };

    recognition.onend = () => {
      setState("idle");
      isListeningRef.current = false;
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [isSupported, language, onResult, onError]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListeningRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      isListeningRef.current = false;
      setState("idle");
    }
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current && isListeningRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
        isListeningRef.current = false;
      }
    };
  }, []);

  return {
    state,
    transcript,
    isSupported,
    startListening,
    stopListening,
    isListening: state === "listening",
  };
}
