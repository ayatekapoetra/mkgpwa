#!/usr/bin/env node
'use strict'
/**
 * Launcher mode aplikasi MKG: production | staging | backup | development.
 *
 * File ini identik di repo be, nextjs, hris/apihris, hris/nxthris dan mkgkeu. Bila tabel port
 * berubah, ubah di semua salinan (lihat docs/MODE_PORT_APLIKASI.md di root workspace).
 *
 * Pemakaian:
 *   node scripts/app-mode.cjs --app <nama-app> [--mode <mode>] -- <perintah> [argumen...]
 *   Mode boleh diambil dari variabel APP_MODE bila --mode tidak diberikan.
 *   Token {PORT} pada perintah diganti dengan port mode tersebut, mis. `next dev -p {PORT}`.
 *
 * Yang dilakukan:
 *   1. Memuat `.env.<mode>` dari direktori kerja; bila tidak ada, memakai `.env` (dengan peringatan).
 *      Variabel yang sudah ada di environment proses (mis. dari pm2) tidak ditimpa.
 *   2. PORT selalu dipaksa sesuai tabel PORTS di bawah.
 *   3. URL antar-aplikasi yang belum diisi diturunkan dari tabel port:
 *      - URL server-ke-server (mis. HRISURI, ACCOUNTING_API_URL) di semua mode, ke 127.0.0.1;
 *      - URL yang dibuka browser dan origin CORS tambahan hanya di mode development (localhost).
 *        Mode lain wajib mengisinya di `.env.<mode>` dengan domain; bila kosong muncul peringatan.
 *   4. Menyetel APP_MODE, APP_NAME, dan ENV_PATH (dibaca Adonis) lalu menjalankan perintah.
 */
const fs = require('fs')
const path = require('path')
const { spawn } = require('child_process')

const MODES = ['production', 'staging', 'backup', 'development']
const PORTS = {
  production: { 'mkgapp-be': 3003, 'mkgapp-fe': 3004, 'hrisapp-be': 3005, 'hrisapp-fe': 3006, 'keuapp-be': 3007, 'keuapp-fe': 3008 },
  staging: { 'mkgapp-be': 9001, 'mkgapp-fe': 9002, 'hrisapp-be': 9003, 'hrisapp-fe': 9004, 'keuapp-be': 9005, 'keuapp-fe': 9006 },
  backup: { 'mkgapp-be': 8001, 'mkgapp-fe': 8002, 'hrisapp-be': 8003, 'hrisapp-fe': 8004, 'keuapp-be': 8005, 'keuapp-fe': 8006 },
  development: { 'mkgapp-be': 10001, 'mkgapp-fe': 10002, 'hrisapp-be': 10003, 'hrisapp-fe': 10004, 'keuapp-be': 10005, 'keuapp-fe': 10006 }
}

const local = (port) => `http://127.0.0.1:${port}`
const host = (port) => `http://localhost:${port}`
const origins = (port) => `${host(port)},${local(port)}`

/**
 * server: diisi di semua mode (127.0.0.1, untuk aplikasi yang berjalan di server yang sama);
 * browser: hanya diisi di development, mode lain diperingatkan bila kosong;
 * devOnly: hanya diisi di development, tanpa peringatan (mis. origin CORS tambahan).
 */
function derivedEnv (app, p) {
  switch (app) {
    case 'mkgapp-be':
      return {
        server: { HRISURI: local(p['hrisapp-be']), ACCOUNTING_API_URL: `${local(p['keuapp-be'])}/api/v1` },
        browser: {},
        devOnly: { CORS_ALLOWED_ORIGINS: origins(p['mkgapp-fe']) }
      }
    case 'mkgapp-fe':
      return {
        server: {},
        browser: {
          NEXT_APP_API_URL: `${host(p['mkgapp-be'])}/api`,
          NEXT_PUBLIC_API_URL: `${host(p['mkgapp-be'])}/api`,
          NEXT_PUBLIC_FILE_BASE_URL: host(p['mkgapp-be']),
          NEXTAUTH_URL: host(p['mkgapp-fe'])
        }
      }
    case 'hrisapp-be':
      return { server: {}, browser: { FRONTEND_URL: host(p['hrisapp-fe']) } }
    case 'hrisapp-fe':
      return {
        server: {},
        browser: {
          NEXT_APP_API_URL: host(p['hrisapp-be']),
          NEXT_PUBLIC_API_URL: host(p['hrisapp-be']),
          NEXTAUTH_URL: host(p['hrisapp-fe']),
          NEXT_PUBLIC_NEXTAUTH_URL: host(p['hrisapp-fe'])
        }
      }
    case 'keuapp-be':
      return { server: {}, browser: { PUBLIC_APP_URL: host(p['keuapp-fe']) }, devOnly: { CORS_ALLOWED_ORIGINS: origins(p['keuapp-fe']) } }
    case 'keuapp-fe':
      return { server: {}, browser: { NEXT_PUBLIC_KEU_API_BASE_URL: local(p['keuapp-be']) } }
    default:
      return { server: {}, browser: {} }
  }
}

/** Parser .env sederhana: KEY=VALUE, `export`, kutip tunggal/ganda, komentar, dan ${VAR}/$VAR. */
function parseEnv (text) {
  const out = {}
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*)$/)
    if (!m) continue
    let value = m[2]
    const quote = value[0]
    if ((quote === '"' || quote === "'") && value.lastIndexOf(quote) > 0) {
      value = value.slice(1, value.lastIndexOf(quote))
      if (quote === '"') value = value.replace(/\\n/g, '\n')
    } else {
      value = value.replace(/\s+#.*$/, '').trim()
    }
    out[m[1]] = { value, expand: quote !== "'" }
  }
  return out
}

function expand (value, lookup, seen = new Set()) {
  return value.replace(/\\?\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g, (match, key) => {
    if (match.startsWith('\\')) return match.slice(1)
    if (seen.has(key)) return ''
    return expand(lookup(key), lookup, new Set([...seen, key]))
  })
}

function parseArgs (argv) {
  const sep = argv.indexOf('--')
  const opts = sep === -1 ? argv : argv.slice(0, sep)
  const command = sep === -1 ? [] : argv.slice(sep + 1)
  const get = (name) => {
    const i = opts.indexOf(name)
    return i === -1 ? undefined : opts[i + 1]
  }
  return { app: get('--app'), mode: get('--mode') || process.env.APP_MODE, command }
}

function fail (message) {
  console.error(`[app-mode] ${message}`)
  process.exit(1)
}

function main () {
  const { app, mode, command } = parseArgs(process.argv.slice(2))
  if (!MODES.includes(mode)) fail(`Mode tidak valid: "${mode || ''}". Pilihan: ${MODES.join(', ')}.`)
  const ports = PORTS[mode]
  if (!ports[app]) fail(`Aplikasi tidak dikenal: "${app || ''}". Pilihan: ${Object.keys(ports).join(', ')}.`)
  if (!command.length) fail('Perintah kosong. Contoh: node scripts/app-mode.cjs --app mkgapp-fe --mode staging -- next start -p {PORT}')

  const port = String(ports[app])
  const cwd = process.cwd()
  const modeFile = path.join(cwd, `.env.${mode}`)
  const fallbackFile = path.join(cwd, '.env')
  const envFile = fs.existsSync(modeFile) ? modeFile : fs.existsSync(fallbackFile) ? fallbackFile : null
  if (envFile === fallbackFile) console.warn(`[app-mode] .env.${mode} tidak ditemukan, memakai .env.`)
  if (!envFile) console.warn(`[app-mode] .env.${mode} dan .env tidak ditemukan; memakai environment proses (Next tetap memuat .env.local sendiri).`)

  const fromProcess = new Set(Object.keys(process.env).filter((key) => process.env[key] !== undefined))
  if (fromProcess.has('PORT') && process.env.PORT !== port) {
    console.warn(`[app-mode] PORT=${process.env.PORT} dari environment diabaikan; mode ${mode} memakai ${port}.`)
  }
  process.env.PORT = port
  process.env.APP_MODE = mode
  process.env.APP_NAME = app

  if (envFile) {
    const parsed = parseEnv(fs.readFileSync(envFile, 'utf8'))
    if (parsed.PORT && parsed.PORT.value !== port) {
      console.warn(`[app-mode] PORT=${parsed.PORT.value} di ${path.basename(envFile)} diabaikan; mode ${mode} memakai ${port}.`)
    }
    const lookup = (key) => (process.env[key] !== undefined ? process.env[key] : parsed[key] ? parsed[key].value : '')
    for (const [key, entry] of Object.entries(parsed)) {
      if (key === 'PORT' || fromProcess.has(key)) continue
      process.env[key] = entry.expand ? expand(entry.value, lookup) : entry.value
    }
    process.env.ENV_PATH = envFile
  }

  const { server = {}, browser = {}, devOnly = {} } = derivedEnv(app, ports)
  const isSet = (key) => process.env[key] !== undefined && process.env[key] !== ''
  for (const [key, value] of Object.entries(server)) if (!isSet(key)) process.env[key] = value
  const missing = []
  for (const [key, value] of Object.entries(browser)) {
    if (isSet(key)) continue
    if (mode === 'development') process.env[key] = value
    else missing.push(key)
  }
  if (mode === 'development') for (const [key, value] of Object.entries(devOnly)) if (!isSet(key)) process.env[key] = value
  if (missing.length) console.warn(`[app-mode] Mode ${mode}: ${missing.join(', ')} belum diisi di .env.${mode}.`)

  const [cmd, ...args] = command.map((part) => part.replace(/\{PORT\}/g, port))
  console.log(`[app-mode] ${app} mode ${mode} port ${port}${envFile ? ` env ${path.basename(envFile)}` : ''}`)

  const child = spawn(cmd, args, { stdio: 'inherit', env: process.env, shell: process.platform === 'win32' })
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => { if (!child.killed) child.kill(signal) })
  }
  child.on('error', (error) => fail(`Gagal menjalankan "${cmd}": ${error.message}`))
  child.on('exit', (code, signal) => {
    if (signal) process.exit(128 + (require('os').constants.signals[signal] || 0))
    process.exit(code === null ? 1 : code)
  })
}

if (require.main === module) main()

module.exports = { MODES, PORTS, derivedEnv, parseEnv, expand }
