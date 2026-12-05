// CLIENT_URL ممكن يبقى أكتر من رابط مفصول بفاصلة
export const allowedOrigins = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);