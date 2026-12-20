import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CASES } from '../src/content/cases.ts';
import { stories } from '../src/content/stories.ts';

test('cada projeto tem uma narrativa própria, com quatro capítulos completos', () => {
  assert.deepEqual(Object.keys(stories).sort(), CASES.map(c => c.slug).sort());
  assert.equal(new Set(Object.values(stories).map(s => s.intro)).size, CASES.length);
  for (const { slug } of CASES) {
    const story = stories[slug];
    assert.ok(story.intro.trim() && story.alt.trim(), slug);
    assert.ok(story.marquee.length > 0 && story.marquee.every(word => word.trim()), slug);
    assert.equal(story.chapters.length, 4, slug);
    for (const chapter of story.chapters) {
      assert.equal(chapter.lines.length, 2, slug);
      assert.ok(chapter.lines.every(line => line.trim()) && chapter.text.trim(), slug);
    }
  }
});

for (const { slug, episode } of CASES) {
  test(`${slug} tem legendas ordenadas e todos os quadros nas duas orientações`, () => {
    for (const key of ['film', 'dive'] as const) {
      const cues = stories[slug][key];
      assert.ok(cues.length >= 2, key);
      let previousEnd = 0;
      for (const { start, end, lead, accent } of cues) {
        assert.ok(lead.trim() && accent.trim(), key);
        assert.ok(previousEnd <= start && start < end && end <= 1, `${key} ${start}–${end}`);
        previousEnd = end;
      }
      for (const frames of [episode[key].wide, episode[key].tall]) {
        assert.ok(frames.dir.startsWith(`/static/projects/${slug}/`), frames.dir);
        assert.ok(frames.count > 1, frames.dir);
        for (let i = 1; i <= frames.count; i++) {
          const path = `public${frames.dir}${String(i).padStart(3, '0')}.webp`;
          assert.ok(existsSync(path), path);
        }
      }
    }
  });
}
