import react from '@vitejs/plugin-react';
import { defineConfig, type UserConfig } from 'vite';

/**
 * Vite config shared by every app; each app only picks its dev-server port.
 * `base: './'` keeps asset URLs relative, which Contentful's app hosting requires
 * (bundles are served from a sub-path).
 */
export const fieldAppConfig = (port: number): UserConfig =>
    defineConfig({
        base: './',
        plugins: [react()],
        server: { port, strictPort: true },
        preview: { port, strictPort: true },
        build: {
            outDir: 'dist',
            emptyOutDir: true,
            // One chunk of ~740 kB (~205 kB gzipped): React plus the Forma 36 components.
            // It is loaded once inside Contentful's editor, so splitting it would not help.
            chunkSizeWarningLimit: 900,
        },
    });
