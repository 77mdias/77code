import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CASES } from '../src/content/cases.ts';
import { PROFILE } from '../src/content/profile.ts';
import { CONTACT } from '../src/content/contact.ts';
import { JP } from '../src/content/jp.ts';

test('os 8 casos na ordem do site', () => {
  assert.deepEqual(CASES.map((c) => c.slug), [
    'criptenv', 'ateliesys', 'ana-julia-nail-design', 'lene-studio-beauty', 'atrio', 'autogiro', 'nexa', 'range77',
  ]);
  assert.deepEqual(CASES.map((c) => c.number), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test('cada caso tem 2 a 4 pistas, stack e captura que existe', () => {
  for (const c of CASES) {
    assert.ok(c.clues.length >= 2 && c.clues.length <= 4, `${c.slug}: pistas`);
    assert.ok(c.stack.length >= 2, `${c.slug}: stack`);
    assert.ok(existsSync('public' + c.screenshot.desktop), `${c.slug}: desktop`);
    assert.ok(existsSync('public' + c.screenshot.mobile), `${c.slug}: mobile`);
  }
});

test('cada ficha conta a história em 3 a 5 capítulos, com vídeo e provas que existem', () => {
  for (const c of CASES) {
    assert.ok(c.story.length >= 3 && c.story.length <= 5, `${c.slug}: capítulos`);
    assert.ok(Object.values(c.meta).every(Boolean), `${c.slug}: cabeçalho`);
    // Ficha antiga: vídeo de abertura; ficha contada na rolagem (episode): modelos, filmes e fotos.
    const files = c.reel ? [c.reel.video, c.reel.poster] : [];
    assert.ok(c.reel || c.episode, `${c.slug}: sem vídeo nem episódio`);
    if (c.episode) files.push(c.episode.models.nail, c.episode.models.bottle, c.episode.reveal.image, c.episode.reveal.imageTall, ...c.episode.photos.map((p) => p.src), ...c.episode.strip.map((p) => p.src));
    for (const e of [...c.story.flatMap((s) => s.exhibit ?? []), ...c.board]) {
      assert.ok(e.alt && e.caption, `${c.slug}: ${e.src} sem alt ou legenda`);
      files.push(e.src);
      if (e.src.endsWith('.mp4')) {
        assert.ok(e.poster, `${c.slug}: ${e.src} sem poster`);
        files.push(e.poster!);
      }
    }
    for (const f of files) assert.ok(existsSync('public' + f), `${c.slug}: ${f}`);
  }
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
