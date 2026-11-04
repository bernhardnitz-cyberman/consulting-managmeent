import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 3000, strictPort: true },
  // Eine einzige React-Kopie erzwingen (Ursache des früheren useContext-Fehlers)
  resolve: { dedupe: ['react', 'react-dom'] },
  test: { environment: 'node', include: ['src/**/*.test.js'] },
});
