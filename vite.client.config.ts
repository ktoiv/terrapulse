import { defineConfig } from 'vite';

export default defineConfig({
    build: {
        outDir: 'dist/client',
        lib: {
            entry: 'src/client/index.ts',
            name: 'Client',
            fileName: 'index',
            formats: ['iife'],
        },
        rollupOptions: {
            output: {
                entryFileNames: 'index.js',
            },
        },
    },
});
