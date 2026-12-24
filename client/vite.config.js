import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    socket.setTimeout(300);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function autoStartBackend() {
  return {
    name: 'auto-start-backend',
    apply: 'serve',
    async configureServer(server) {
      const serverDir = path.resolve(__dirname, '../server');
      const alreadyRunning = await isPortOpen(5000);

      if (alreadyRunning) {
        console.log('[backend] Already running on http://localhost:5000');
        return;
      }

      const backend = spawn(process.execPath, ['--watch', 'src/index.js'], {
        cwd: serverDir,
        stdio: 'inherit',
      });

      const stopBackend = () => {
        if (!backend.killed) {
          backend.kill();
        }
      };

      server.httpServer?.once('close', stopBackend);
      process.once('exit', stopBackend);
    },
  };
}

export default defineConfig({
  plugins: [react(), autoStartBackend()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
});
