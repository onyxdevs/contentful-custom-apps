import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: ['./vitest.setup.ts'],
        include: ['{apps,packages}/*/src/**/*.test.{ts,tsx}'],
        css: { modules: { classNameStrategy: 'non-scoped' } },
        coverage: {
            provider: 'v8',
            reporter: ['text', 'lcov'],
            include: ['{apps,packages}/*/src/**/*.{ts,tsx}'],
            exclude: ['**/*.test.{ts,tsx}', '**/main.tsx', '**/testing/**'],
        },
    },
});
