import { spawn } from 'node:child_process';
import { createServer } from 'vite';

try {
  const server = await createServer();
  await server.listen();
  const address = server.httpServer.address();
  const url = `http://127.0.0.1:${address.port}/`;
  server.printUrls();
  console.log('Close this window to stop the local server.');
  const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true, stdio: 'ignore' });
  browser.on('error', () => console.log(`Open ${url} in your browser.`));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
