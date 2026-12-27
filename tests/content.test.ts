import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CASES } from '../src/content/cases.ts';
import { PROFILE } from '../src/content/profile.ts';
import { CONTACT } from '../src/content/contact.ts';
import { JP } from '../src/content/jp.ts';
import { PARTS } from '../src/scenes/controllerScene.ts';

test('os 9 casos na ordem do site', () => {
  assert.deepEqual(CASES.map((c) => c.slug), [
    'criptenv', 'ateliesys', 'ana-julia-nail-design', 'lene-studio-beauty', 'atrio', 'autogiro', 'nexa', 'range77', 'gseven',
  ]);
  assert.deepEqual(CASES.map((c) => c.number), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('cada caso tem stack e captura que existe', () => {
  for (const c of CASES) {
    assert.ok(c.stack.length >= 2, `${c.slug}: stack`);
    assert.ok(existsSync('public' + c.screenshot.desktop), `${c.slug}: desktop`);
    assert.ok(existsSync('public' + c.screenshot.mobile), `${c.slug}: mobile`);
  }
});

test('cada ficha tem cabeçalho e todo arquivo que ela cita existe', () => {
  for (const c of CASES) {
    assert.ok(Object.values(c.meta).every(Boolean), `${c.slug}: cabeçalho`);
    const ep = c.episode;
    const files = [
      ...(ep.stage?.kind === 'nails' ? [ep.stage.nail, ep.stage.bottle] : []),
      ...(ep.reveal ? [ep.reveal.image, ep.reveal.imageTall, ep.reveal.logo ?? ep.reveal.image] : []),
    ];
    for (const e of [...(ep.photos ?? []), ...(ep.strip ?? [])]) {
      assert.ok(e.alt && e.caption, `${c.slug}: ${e.src} sem alt ou legenda`);
      files.push(e.src);
    }
    // os quadros de cada filme existem do primeiro ao último (o check-assets confere o resto)
    const open = ep.stage?.kind === 'film' ? [ep.stage.wide, ep.stage.tall] : [];
    for (const f of [...open, ep.film.wide, ep.film.tall, ep.dive.wide, ep.dive.tall]) {
      files.push(`${f.dir}001.webp`, `${f.dir}${String(f.count).padStart(3, '0')}.webp`);
    }
    for (const f of files) assert.ok(existsSync('public' + f), `${c.slug}: ${f}`);
  }
});

test('o controle do GSeven tem toda peça que a cena move, sem meshopt (a CSP barra o descompactador)', () => {
  const glb = readFileSync('public/static/projects/gseven/controller.glb');
  const { nodes, extensionsUsed } = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const names = new Set(nodes.map((n: { name: string }) => n.name));
  assert.deepEqual(Object.keys(PARTS).filter((name) => !names.has(name)), []);
  assert.deepEqual(extensionsUsed, ['KHR_mesh_quantization']);
});

test('links dos casos são https ou null', () => {
  for (const c of CASES) assert.ok(c.url === null || c.url.startsWith('https://'), c.slug);
});

test('nenhum preço no texto', () => {
  const json = JSON.stringify([CASES, PROFILE, CONTACT]);
  assert.doesNotMatch(json, /R\$\s?\d|US\$\s?\d|\$\d/);
});

test('japonês com sentido', () => {
  for (const [key, e] of Object.entries(JP)) {
    assert.ok(e.text && e.reading && e.meaning, key);
    assert.match(e.text, /[぀-ヿ一-龯]/, key);
  }
});

test('o rodapé tem 終 com sentido', () => {
  assert.deepEqual(JP.end, { text: '終', reading: 'owari', meaning: 'the end', decorative: false });
});

// A lista é gravada pelo scripts/make-jp-font.py junto com o .woff2: palavra nova sem rodar o script falha aqui.
test('o subconjunto da fonte tem todos os caracteres do JP', () => {
  const chars = new Set(readFileSync('scripts/jp-font-chars.txt', 'utf8'));
  for (const [key, e] of Object.entries(JP)) for (const c of e.text) assert.ok(chars.has(c), `${key}: ${c}`);
});

test('o perfil tem as três especialidades', () => {
  assert.deepEqual(PROFILE.specialties.map((s) => s.title), [
    'Frontend & Product',
    'AI & Automation',
    'Backend & Infrastructure',
  ]);
});
