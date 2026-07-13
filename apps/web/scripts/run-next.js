const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { loadWebEnv } = require('./load-env');

loadWebEnv(__dirname);
process.env.PORT = process.env.PORT || process.env.WEB_PORT || '5000';

const bin = path.resolve(__dirname, '../node_modules/.bin/next');
const args = process.argv.slice(2);
const standaloneServer = path.resolve(__dirname, '../.next/standalone/apps/web/server.js');
const standaloneStatic = path.resolve(__dirname, '../.next/standalone/apps/web/.next/static');

const useStandalone = args[0] === 'start' && fs.existsSync(standaloneServer) && fs.existsSync(standaloneStatic);
const command = useStandalone ? process.execPath : bin;
const commandArgs = useStandalone ? [standaloneServer] : args;

const child = spawn(command, commandArgs, {
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code) => process.exit(code ?? 1));
