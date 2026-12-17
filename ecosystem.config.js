// Satu entri pm2 per mode. Port & file env ditentukan scripts/app-mode.cjs:
//   production 3004 (.env.production) · staging 9002 (.env.staging) · backup 8002 (.env.backup)
//   development 10002 (.env.development)
// NEXT_PUBLIC_* ditanam saat build, jadi satu checkout = satu mode: jalankan `npm run build:<mode>`
// lalu `pm2 start ecosystem.config.js --only <nama>`.
const MODES = {
  production: 'mkg-frontend',
  staging: 'mkg-frontend-staging',
  backup: 'mkg-frontend-backup',
  development: 'mkg-frontend-development',
};

const apps = Object.entries(MODES).map(([mode, name]) => ({
  name,
  script: 'scripts/app-mode.cjs',
  args: `--app mkgapp-fe --mode ${mode} -- node .next/standalone/server.js`,
  interpreter: 'node',
  cwd: __dirname,
  instances: 1,
  exec_mode: 'fork',
  autorestart: true,
  watch: false,
  max_memory_restart: '1G',
  env: {
    NODE_ENV: 'production',
    APP_MODE: mode,
  },
  error_file: `/www/wwwlogs/${name}-error.log`,
  out_file: `/www/wwwlogs/${name}-out.log`,
  log_file: `/www/wwwlogs/${name}-combined.log`,
  time: true,
  merge_logs: true,
  log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
}));

module.exports = {
  apps,

  deploy: {
    production: {
      user: 'www',
      host: process.env.AWS_HOST || 'pwa.makkuragatama.id',
      ref: 'origin/main',
      repo: 'https://github.com/ayatekapoetra/mkgpwa.git',
      path: '/www/wwwroot/pwa.makkuragatama.id',
      'post-deploy': 'npm ci --legacy-peer-deps && npm run build:production && pm2 reload ecosystem.config.js --only mkg-frontend',
      'pre-deploy-local': '',
      'post-setup': 'npm ci --legacy-peer-deps && npm run build:production && pm2 start ecosystem.config.js --only mkg-frontend',
      ssh_options: 'StrictHostKeyChecking=no',
    },
    staging: {
      user: 'www',
      host: process.env.AWS_HOST_STAGING || 'staging.makkuragatama.id',
      ref: 'origin/develop',
      repo: 'https://github.com/ayatekapoetra/mkgpwa.git',
      path: '/www/wwwroot/staging.makkuragatama.id',
      'post-deploy': 'npm ci --legacy-peer-deps && npm run build:staging && pm2 reload ecosystem.config.js --only mkg-frontend-staging',
      'pre-deploy-local': '',
      'post-setup': 'npm ci --legacy-peer-deps && npm run build:staging && pm2 start ecosystem.config.js --only mkg-frontend-staging',
      ssh_options: 'StrictHostKeyChecking=no',
    },
  },
};
