import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setTimeout as retard } from 'node:timers/promises';

const arrelRepo = fileURLToPath(new URL('../../..', import.meta.url));
const tmpDir = fileURLToPath(new URL('./tmp/', import.meta.url));
const dbPath = fileURLToPath(new URL(`./tmp/ranking-8-7-${process.pid}.db`, import.meta.url));
const baseUrl = 'http://127.0.0.1:8087';
let servidor = null;
let sortidaServidor = '';

function execPhp(codi, variables = {}) {
  return execFileSync('php', ['-r', codi], {
    cwd: arrelRepo,
    env: { ...process.env, PHRASAL_TEST_DB: dbPath, ...variables },
    encoding: 'utf8'
  });
}

function consulta(sql) {
  const codi = `$pdo = new PDO('sqlite:' . getenv('PHRASAL_TEST_DB')); $sql = getenv('PHRASAL_TEST_SQL'); $stmt = $pdo->query($sql); echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));`;
  const sortida = execPhp(codi, { PHRASAL_TEST_SQL: sql }).trim();
  return sortida === '' ? [] : JSON.parse(sortida);
}

function netejaTaules() {
  try {
    execPhp(`$pdo = new PDO('sqlite:' . getenv('PHRASAL_TEST_DB')); $pdo->exec('DELETE FROM puntuacions'); $pdo->exec('DELETE FROM partides');`);
  } catch {
    return;
  }
}

function insereixPuntuacio(inicials, punts, creat) {
  const codi = `$pdo = new PDO('sqlite:' . getenv('PHRASAL_TEST_DB')); $row = json_decode(getenv('PHRASAL_TEST_ROW'), true); $stmt = $pdo->prepare('INSERT INTO puntuacions (inicials, punts, encerts, creat) VALUES (?, ?, ?, ?)'); $stmt->execute([$row['inicials'], $row['punts'], $row['encerts'], $row['creat']]);`;
  execPhp(codi, { PHRASAL_TEST_ROW: JSON.stringify({ inicials, punts, encerts: Math.max(1, Math.floor(punts / 50)), creat }) });
}

function ajustaInici(token, segons) {
  const codi = `$pdo = new PDO('sqlite:' . getenv('PHRASAL_TEST_DB')); $stmt = $pdo->prepare('UPDATE partides SET inici = ? WHERE token = ?'); $stmt->execute([time() - (int) getenv('PHRASAL_TEST_SEGONS'), getenv('PHRASAL_TEST_TOKEN')]);`;
  execPhp(codi, { PHRASAL_TEST_TOKEN: token, PHRASAL_TEST_SEGONS: String(segons) });
}

function dataMadrid(modificador) {
  const codi = `date_default_timezone_set('Europe/Madrid'); echo date('Y-m-d H:i:s', strtotime(getenv('PHRASAL_TEST_MODIFIER')));`;
  return execPhp(codi, { PHRASAL_TEST_MODIFIER: modificador }).trim();
}

async function peticio(accio, { metode = 'GET', json, cos, periode, mon } = {}) {
  const parametres = new URLSearchParams({ accio });
  if (periode) parametres.set('periode', periode);
  if (mon !== undefined) parametres.set('mon', mon);
  const cosFinal = cos ?? (json === undefined ? undefined : JSON.stringify(json));
  const capcaleres = cosFinal === undefined ? undefined : { 'Content-Type': 'application/json' };
  const resposta = await fetch(`${baseUrl}/api/ranking.php?${parametres}`, {
    method: metode,
    headers: capcaleres,
    body: cosFinal
  });
  const text = await resposta.text();
  let dades = null;
  try { dades = JSON.parse(text); } catch { dades = null; }
  return { status: resposta.status, headers: resposta.headers, text, dades };
}

async function inici(mon) {
  const resposta = await peticio('inici', { metode: 'POST', mon });
  return resposta.dades?.token;
}

async function guardar(token, canvis = {}) {
  return peticio('guardar', {
    metode: 'POST',
    json: { token, inicials: 'OSCAR', punts: 120, encerts: 3, ...canvis }
  });
}

async function esperaServidor() {
  for (let intent = 0; intent < 80; intent += 1) {
    try {
      await fetch(`${baseUrl}/api/ranking.php?accio=top&periode=setmana`);
      return;
    } catch {
      await retard(100);
    }
  }
  throw new Error(`El servidor no ha arrencat: ${sortidaServidor}`);
}

before(async () => {
  mkdirSync(tmpDir, { recursive: true });
  // Esquema ANTIC (sense columna mon), com era abans d'aquesta fase.
  execPhp(`$pdo = new PDO('sqlite:' . getenv('PHRASAL_TEST_DB'));
    $pdo->exec('CREATE TABLE IF NOT EXISTS puntuacions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inicials TEXT NOT NULL,
      punts INTEGER NOT NULL,
      encerts INTEGER NOT NULL,
      creat TEXT NOT NULL
    )');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_punts ON puntuacions(punts DESC)');
    $pdo->exec('CREATE INDEX IF NOT EXISTS idx_creat ON puntuacions(creat)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS partides (
      token TEXT PRIMARY KEY,
      inici INTEGER NOT NULL,
      usat INTEGER NOT NULL DEFAULT 0
    )');`);
  insereixPuntuacio('ANNA', 500, dataMadrid('now'));

  servidor = spawn('php', ['-S', '127.0.0.1:8087', '-t', 'www/phrasalverbs'], {
    cwd: arrelRepo,
    env: { ...process.env, PHRASAL_DB: dbPath },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  servidor.stdout.on('data', (tros) => { sortidaServidor += tros.toString(); });
  servidor.stderr.on('data', (tros) => { sortidaServidor += tros.toString(); });
  await esperaServidor();
});

after(async () => {
  if (servidor && servidor.exitCode === null) {
    servidor.kill('SIGTERM');
    await once(servidor, 'exit');
  }
  for (const sufix of ['', '-journal', '-wal', '-shm']) {
    rmSync(`${dbPath}${sufix}`, { force: true });
  }
});

test('la migració conserva la puntuació antiga a phrasals i deixa buit irregulars', async () => {
  const phrasals = await peticio('top', { periode: 'sempre', mon: 'phrasals' });
  const irregulars = await peticio('top', { periode: 'sempre', mon: 'irregulars' });
  assert.deepEqual((phrasals.dades?.llista ?? []).map((f) => f.inicials), ['ANNA']);
  assert.deepEqual(irregulars.dades?.llista ?? [], []);
});

test('sense mon, top retorna el mateix que amb mon=phrasals', async () => {
  const sense = await peticio('top', { periode: 'sempre' });
  const amb = await peticio('top', { periode: 'sempre', mon: 'phrasals' });
  assert.deepEqual(sense.dades, amb.dades);
});

test('una partida d’irregulars surt només al rànquing d’irregulars', async () => {
  const token = await inici('irregulars');
  ajustaInici(token, 30);
  const resposta = await guardar(token, { inicials: 'IRRE', punts: 120, encerts: 3 });
  assert.equal(resposta.dades?.ok, true);

  const irregulars = await peticio('top', { periode: 'sempre', mon: 'irregulars' });
  const phrasals = await peticio('top', { periode: 'sempre', mon: 'phrasals' });
  assert.deepEqual((irregulars.dades?.llista ?? []).map((f) => f.inicials), ['IRRE']);
  assert.deepEqual((phrasals.dades?.llista ?? []).map((f) => f.inicials), ['ANNA']);
});

test('mon invàlid retorna 400 mon_invalid a inici i a top', async () => {
  const iniciInvalid = await peticio('inici', { metode: 'POST', mon: 'xyz' });
  assert.equal(iniciInvalid.status, 400);
  assert.equal(iniciInvalid.dades?.error, 'mon_invalid');

  const topInvalid = await peticio('top', { periode: 'sempre', mon: 'xyz' });
  assert.equal(topInvalid.status, 400);
  assert.equal(topInvalid.dades?.error, 'mon_invalid');

  const array = await fetch(`${baseUrl}/api/ranking.php?accio=top&mon[]=x`);
  assert.equal(array.status, 400);
  assert.deepEqual(await array.json(), { ok: false, error: 'mon_invalid' });
});

test('les posicions es compten dins del món', async () => {
  netejaTaules();
  insereixPuntuacio('ANNA', 500, dataMadrid('now'));
  const token = await inici('connectors');
  ajustaInici(token, 30);
  const resposta = await guardar(token, { inicials: 'CONN', punts: 100, encerts: 2 });
  assert.equal(resposta.dades?.ok, true);
  assert.equal(resposta.dades?.posicioSetmana, 1);
  assert.equal(resposta.dades?.posicioSempre, 1);

  const connectors = await peticio('top', { periode: 'sempre', mon: 'connectors' });
  const phrasals = await peticio('top', { periode: 'sempre', mon: 'phrasals' });
  assert.deepEqual((connectors.dades?.llista ?? []).map((f) => f.inicials), ['CONN']);
  assert.deepEqual((phrasals.dades?.llista ?? []).map((f) => f.inicials), ['ANNA']);
});
