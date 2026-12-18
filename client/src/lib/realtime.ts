// على Vercel (Serverless) مفيش WebSockets، فبنستخدم Polling
export const USE_POLLING = import.meta.env.VITE_REALTIME === 'polling';
export const POLL_MS = 3000;