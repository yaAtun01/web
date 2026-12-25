import { defineConfig } from 'vite';

export default defineConfig({
    server: {
        port: 5173,      // harus sama dengan allowed_origins di backend config/cors.php
        strictPort: true,
    },
});
