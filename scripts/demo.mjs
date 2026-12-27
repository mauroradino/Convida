// Abre la app con organizaciones ficticias, sin tocar Supabase. Funciona igual en Windows, Mac y Linux.
import { spawn } from 'node:child_process';
spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', '3001'], {
  stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_DEMO: '1' },
});
