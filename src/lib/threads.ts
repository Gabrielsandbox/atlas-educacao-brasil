export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  sources: string[];
  follow: string[];
};

export type Thread = {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
};

const key = "atlas.threads";
const eventName = "atlas-threads";

export function readThreads(): Thread[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "[]") as Thread[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeThreads(threads: Thread[]) {
  localStorage.setItem(key, JSON.stringify(threads.slice(0, 30)));
  window.dispatchEvent(new Event(eventName));
}

export function subscribeThreads(onChange: () => void) {
  window.addEventListener(eventName, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(eventName, onChange);
    window.removeEventListener("storage", onChange);
  };
}
