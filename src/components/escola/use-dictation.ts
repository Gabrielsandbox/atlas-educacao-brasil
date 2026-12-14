"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// Ditado por voz com o reconhecimento de fala do próprio navegador (Web Speech
// API). O áudio não passa pelo nosso servidor nem pelo modelo: o navegador
// devolve o texto, e é o texto que vai na pergunta. Chrome, Edge e Safari têm
// o recurso; onde não existe, o botão não aparece.

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { resultIndex: number; results: { length: number; [index: number]: SpeechResult } };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

const ERRORS: Record<string, string> = {
  "not-allowed": "O navegador bloqueou o microfone. Libere o acesso nas permissões do site e toque de novo.",
  "service-not-allowed": "O navegador bloqueou o microfone. Libere o acesso nas permissões do site e toque de novo.",
  "audio-capture": "Nenhum microfone foi encontrado neste aparelho.",
  "no-speech": "Não ouvi nada. Toque no microfone e fale de novo.",
  network: "O ditado precisa de internet. Confira a conexão e toque de novo.",
};

const noSubscription = () => () => {};

/** `onPhrase` recebe cada trecho que o navegador deu como final. */
export function useDictation(onPhrase: (text: string) => void) {
  // Só o navegador sabe se o recurso existe: no servidor a resposta é sempre não.
  const supported = useSyncExternalStore(
    noSubscription,
    () => recognitionClass() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const handler = useRef(onPhrase);

  useEffect(() => {
    handler.current = onPhrase;
  }, [onPhrase]);

  // Ao sair da tela, o microfone fecha junto.
  useEffect(() => () => recognition.current?.abort(), []);

  useEffect(() => {
    if (!listening) return;
    const started = Date.now();
    const timer = window.setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [listening]);

  const stop = useCallback(() => recognition.current?.stop(), []);

  const start = useCallback(() => {
    const Recognition = recognitionClass();
    if (!Recognition || recognition.current) return;
    setError("");
    setInterim("");
    setSeconds(0);

    const instance = new Recognition();
    instance.lang = "pt-BR";
    instance.interimResults = true;
    // No Chrome do Android o modo contínuo repete o trecho inteiro a cada
    // resultado; lá o ditado fecha sozinho na primeira pausa.
    instance.continuous = !/android/i.test(navigator.userAgent);
    instance.onresult = (event) => {
      let partial = "";
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index];
        const phrase = result[0].transcript.trim();
        if (result.isFinal) {
          if (phrase) handler.current(phrase);
        } else {
          partial += ` ${phrase}`;
        }
      }
      setInterim(partial.trim());
    };
    instance.onerror = (event) => {
      if (event.error !== "aborted") setError(ERRORS[event.error] ?? "O ditado parou. Toque no microfone para continuar.");
    };
    instance.onend = () => {
      recognition.current = null;
      setListening(false);
      setInterim("");
    };

    recognition.current = instance;
    try {
      instance.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setError("Não foi possível abrir o microfone. Toque de novo.");
    }
  }, []);

  return { supported, listening, interim, seconds, error, start, stop };
}
