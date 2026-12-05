import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    fileParallelism: false, // كل الملفات بتشارك نفس الداتا بيز المؤقتة
    testTimeout: 30000,
    hookTimeout: 120000, // أول مرة بينزّل mongod
  },
});