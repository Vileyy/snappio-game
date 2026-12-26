import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { TOTAL_LEVELS } from '@/game/constants';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';

const ROOT = join(import.meta.dir, '..', '..', '..');
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');

/** Returns the fenced copy blocks under each `##`/`###` heading in STORE_LISTING.md. */
function listingBlocks(): Record<string, string[]> {
  const markdown = read('store/STORE_LISTING.md');
  const blocks: Record<string, string[]> = {};
  let section = '';
  let inFence = false;
  let buffer: string[] = [];
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) {
      if (inFence) {
        (blocks[section] ??= []).push(buffer.join('\n').trim());
        buffer = [];
        inFence = false;
      } else {
        inFence = true;
      }
      continue;
    }
    if (inFence) {
      buffer.push(line);
    } else if (line.startsWith('#')) {
      section = line.replace(/^#+\s*/, '').trim();
    }
  }
  return blocks;
}

/** Parses GAME_DESIGN level table rows scoped to the theme table only. */
function gameDesignRows(): {
  range: string;
  theme: string;
  levels: string[];
}[] {
  const lines = read('GAME_DESIGN.md').split('\n');
  const header = lines.findIndex((l) => l.startsWith('| # | Theme | Levels |'));
  if (header < 0) return [];
  const rows: { range: string; theme: string; levels: string[] }[] = [];
  for (const line of lines.slice(header + 2)) {
    if (!line.startsWith('|')) break;
    const cells = line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 3) continue;
    rows.push({
      range: cells[0],
      theme: cells[1],
      levels: cells[2]
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean),
    });
  }
  return rows;
}

describe('content consistency', () => {
  const themeCount = Object.keys(THEMES).length;

  test('store listing copy blocks quote the real level and theme counts', () => {
    const blocks = listingBlocks();
    const shortBlocks = blocks['Short description (80 chars max)'] ?? [];
    const fullBlocks = [
      ...(blocks['Full description (4000 chars max)'] ?? []),
      ...(blocks['Full description (80 chars max)'] ?? []),
    ];
    const releaseNotes = blocks['Release notes — v1.0.10'] ?? [];
    expect(shortBlocks.length).toBeGreaterThanOrEqual(1);
    expect(fullBlocks.length).toBeGreaterThanOrEqual(1);
    expect(releaseNotes.length).toBeGreaterThanOrEqual(1);
    // Both English and Vietnamese descriptions/release notes mention the real totals.
    for (const block of [...fullBlocks, ...releaseNotes]) {
      expect(block).toContain(String(TOTAL_LEVELS));
      expect(block).toContain(String(themeCount));
    }
    for (const block of shortBlocks)
      expect(block).toContain(String(TOTAL_LEVELS));
    // Headings with unrelated numbers (e.g. "Title (30 chars max)") are not copy blocks.
    const titleBlocks = blocks['Title (30 chars max)'] ?? [];
    expect(titleBlocks.every((b) => !b.includes('levels'))).toBe(true);
    const allCopy = [...shortBlocks, ...fullBlocks, ...releaseNotes].join('\n');
    expect(allCopy).not.toMatch(
      /\b30 (?:cozy|hand-crafted|satisfying|levels)\b/i,
    );
    expect(allCopy).not.toMatch(/\b10 (?:themed )?rooms\b/i);
  });

  test('release checklist points at the single store listing source and current counts', () => {
    const checklist = read('RELEASE_CHECKLIST.md');
    expect(checklist).toContain('store/STORE_LISTING.md');
    expect(checklist).toContain(
      `${TOTAL_LEVELS} levels / ${themeCount} themed rooms`,
    );
    expect(checklist).not.toMatch(/\b30 (?:levels|puzzles)\b/i);
    expect(checklist).not.toMatch(/\b10 (?:themed )?rooms\b/i);
  });

  test('GAME_DESIGN theme table matches THEMES and LEVELS names', () => {
    const rows = gameDesignRows();
    expect(rows.length).toBe(themeCount);
    const byTheme = new Map<string, { id: number; name: string }[]>();
    for (const level of LEVELS) {
      const list = byTheme.get(level.theme) ?? [];
      list.push({ id: level.id, name: level.name });
      byTheme.set(level.theme, list);
    }
    Object.values(THEMES).forEach((theme, index) => {
      const row = rows[index];
      expect(row.theme).toBe(theme.name);
      const expectedLevels = byTheme.get(theme.id) ?? [];
      expect(expectedLevels.length).toBeGreaterThan(0);
      expect(row.levels).toEqual(expectedLevels.map((l) => l.name));
      expect(row.range).toBe(
        `${expectedLevels[0].id}–${expectedLevels[expectedLevels.length - 1].id}`,
      );
    });
  });

  test('store feature graphic script renders the current level total', () => {
    const script = read('scripts/generate-store-assets.py');
    const match = /"(\d+)\s+Cozy Organizing Puzzles"/.exec(script);
    expect(match?.[1]).toBe(String(TOTAL_LEVELS));
  });

  test('docs and store copy document spare tray items and their rollout', () => {
    const blocks = listingBlocks();
    const full = (blocks['Full description (4000 chars max)'] ?? []).join('\n');
    expect(full).toMatch(/spare items/i);
    expect(full).toMatch(/món thừa/i);
    const readme = read('README.md');
    expect(readme).toMatch(/spare tray items/i);
    expect(readme).toContain('5–8 required');

    const design = read('GAME_DESIGN.md');
    expect(design).toContain('### Spare tray items (distractors)');
    expect(design).toContain('Levels 31–48 carry 1 spare');
    expect(design).toContain('| Levels | Required items | Spares |');
    expect(design).toContain('Daily Tidy**: tiers 0–1');
    expect(design).toContain('Zen Endless**: trays 0–2');
    expect(design).toContain(
      'Weekly Challenge**: trays 0/1/2 add 1/2/3 spares',
    );
    expect(design).toContain(
      'Challenge mode**: late levels 31+ add one extra spare',
    );
    expect(design).toContain('Extras fit no cutout');
  });
});
