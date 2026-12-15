import type { LevelDef, LevelItemDef, ModelId, ThemeId } from '@/types/game';

function item(model: ModelId, label: string): LevelItemDef {
  return { model, label };
}

/**
 * 30 levels across 10 themed rooms (3 per room: 5, 6–7 and 8 objects).
 * Pure data: adding a level only requires adding an entry here.
 * Item ids are flat 2D art keys from Kenney "Generic Items" (CC0).
 */
export const LEVELS: LevelDef[] = [
  // 1–3 Study Desk — stationery
  {
    id: 1,
    name: 'Desk Rescue',
    theme: 'study',
    difficulty: 1,
    items: [
      item('pencil', 'Pencil'),
      item('notepad', 'Notepad'),
      item('book', 'Book'),
      item('laptop', 'Laptop'),
      item('mug', 'Mug'),
    ],
  },
  {
    id: 2,
    name: 'Notes & Nibbles',
    theme: 'study',
    difficulty: 2,
    items: [
      item('pencil', 'Pencil'),
      item('pen', 'Pen'),
      item('openBook', 'Open Book'),
      item('laptop', 'Laptop'),
      item('keyboard', 'Keyboard'),
      item('mug', 'Mug'),
    ],
  },
  {
    id: 3,
    name: 'Study Showdown',
    theme: 'study',
    difficulty: 3,
    items: [
      item('pencil', 'Pencil'),
      item('pen', 'Pen'),
      item('paintbrush', 'Paintbrush'),
      item('notepad', 'Notepad'),
      item('openBook', 'Open Book'),
      item('laptop', 'Laptop'),
      item('keyboard', 'Keyboard'),
      item('monitor', 'Monitor'),
    ],
  },

  // 4–6 Bedroom — quiet nightstand
  {
    id: 4,
    name: 'Sweet Dreams',
    theme: 'bedroom',
    difficulty: 1,
    items: [
      item('clock', 'Alarm Clock'),
      item('book', 'Book'),
      item('mug', 'Mug'),
      item('headphones', 'Headphones'),
      item('phone', 'Phone'),
    ],
  },
  {
    id: 5,
    name: 'Cozy Corner',
    theme: 'bedroom',
    difficulty: 2,
    items: [
      item('clock', 'Alarm Clock'),
      item('book', 'Book'),
      item('mug', 'Mug'),
      item('headphones', 'Headphones'),
      item('phone', 'Phone'),
      item('laptop', 'Laptop'),
    ],
  },
  {
    id: 6,
    name: 'Bedroom Bliss',
    theme: 'bedroom',
    difficulty: 3,
    items: [
      item('clock', 'Alarm Clock'),
      item('book', 'Book'),
      item('mug', 'Mug'),
      item('headphones', 'Headphones'),
      item('phone', 'Phone'),
      item('laptop', 'Laptop'),
      item('gamepad', 'Gamepad'),
      item('cd', 'Music Disc'),
    ],
  },

  // 7–9 Kitchen — counter clear-up
  {
    id: 7,
    name: 'Counter Clear-Up',
    theme: 'kitchen',
    difficulty: 1,
    items: [
      item('mug', 'Mug'),
      item('glass', 'Glass'),
      item('fork', 'Fork'),
      item('knife', 'Knife'),
      item('bottle', 'Bottle'),
    ],
  },
  {
    id: 8,
    name: 'Lunch Prep',
    theme: 'kitchen',
    difficulty: 2,
    items: [
      item('mug', 'Mug'),
      item('glass', 'Glass'),
      item('fork', 'Fork'),
      item('knife', 'Knife'),
      item('cuttingBoard', 'Cutting Board'),
      item('blender', 'Blender'),
    ],
  },
  {
    id: 9,
    name: 'Kitchen Conqueror',
    theme: 'kitchen',
    difficulty: 3,
    items: [
      item('mug', 'Mug'),
      item('glass', 'Glass'),
      item('wine', 'Wine Glass'),
      item('fork', 'Fork'),
      item('knife', 'Knife'),
      item('pot', 'Pot'),
      item('pan', 'Pan'),
      item('teapot', 'Teapot'),
    ],
  },

  // 10–12 Bathroom — medicine cabinet
  {
    id: 10,
    name: 'Fresh Start',
    theme: 'bathroom',
    difficulty: 1,
    items: [
      item('medicine1', 'Lotion'),
      item('medicine2', 'Tonic'),
      item('bandage', 'Bandage'),
      item('pills', 'Pills'),
      item('syringe', 'Syringe'),
    ],
  },
  {
    id: 11,
    name: 'Sparkle Shelf',
    theme: 'bathroom',
    difficulty: 2,
    items: [
      item('medicine1', 'Lotion'),
      item('medicine2', 'Tonic'),
      item('bandage', 'Bandage'),
      item('pills', 'Pills'),
      item('syringe', 'Syringe'),
      item('firstAid', 'First-Aid Kit'),
    ],
  },
  {
    id: 12,
    name: 'Spa Day',
    theme: 'bathroom',
    difficulty: 3,
    items: [
      item('medicine1', 'Lotion'),
      item('medicine2', 'Tonic'),
      item('bandage', 'Bandage'),
      item('pills', 'Pills'),
      item('syringe', 'Syringe'),
      item('firstAid', 'First-Aid Kit'),
      item('flask', 'Flask'),
      item('microscope', 'Microscope'),
    ],
  },

  // 13–15 Dresser Top — paints & accessories
  {
    id: 13,
    name: 'Glam Tidy',
    theme: 'beauty',
    difficulty: 1,
    items: [
      item('palette', 'Palette'),
      item('paintbrush', 'Brush'),
      item('handbag', 'Handbag'),
      item('wallet', 'Wallet'),
      item('key', 'Key'),
    ],
  },
  {
    id: 14,
    name: 'Vanity Glow',
    theme: 'beauty',
    difficulty: 2,
    items: [
      item('palette', 'Palette'),
      item('paintbrush', 'Brush'),
      item('brush2', 'Flat Brush'),
      item('handbag', 'Handbag'),
      item('wallet', 'Wallet'),
      item('key', 'Key'),
    ],
  },
  {
    id: 15,
    name: 'Dresser Dream',
    theme: 'beauty',
    difficulty: 3,
    items: [
      item('palette', 'Palette'),
      item('paintbrush', 'Brush'),
      item('brush2', 'Flat Brush'),
      item('handbag', 'Handbag'),
      item('wallet', 'Wallet'),
      item('key', 'Key'),
      item('money', 'Cash'),
      item('passport', 'Passport'),
    ],
  },

  // 16–18 Travel Packing
  {
    id: 16,
    name: 'Pack Light',
    theme: 'travel',
    difficulty: 1,
    items: [
      item('passport', 'Passport'),
      item('camera', 'Camera'),
      item('key', 'Key'),
      item('wallet', 'Wallet'),
      item('tote', 'Tote Bag'),
    ],
  },
  {
    id: 17,
    name: 'Carry-On Check',
    theme: 'travel',
    difficulty: 2,
    items: [
      item('passport', 'Passport'),
      item('camera', 'Camera'),
      item('key', 'Key'),
      item('wallet', 'Wallet'),
      item('tote', 'Tote Bag'),
      item('handbag', 'Handbag'),
    ],
  },
  {
    id: 18,
    name: 'Globe Trotter',
    theme: 'travel',
    difficulty: 3,
    items: [
      item('passport', 'Passport'),
      item('camera', 'Camera'),
      item('key', 'Key'),
      item('wallet', 'Wallet'),
      item('tote', 'Tote Bag'),
      item('handbag', 'Handbag'),
      item('duffel', 'Duffel Bag'),
      item('money', 'Cash'),
    ],
  },

  // 19–21 Workspace
  {
    id: 19,
    name: 'Clear Desk',
    theme: 'workspace',
    difficulty: 1,
    items: [
      item('laptop', 'Laptop'),
      item('monitor', 'Monitor'),
      item('keyboard', 'Keyboard'),
      item('phone', 'Phone'),
      item('headphones', 'Headphones'),
    ],
  },
  {
    id: 20,
    name: 'Focus Mode',
    theme: 'workspace',
    difficulty: 2,
    items: [
      item('laptop', 'Laptop'),
      item('monitor', 'Monitor'),
      item('keyboard', 'Keyboard'),
      item('phone', 'Phone'),
      item('headphones', 'Headphones'),
      item('mic', 'Microphone'),
    ],
  },
  {
    id: 21,
    name: 'Flow State',
    theme: 'workspace',
    difficulty: 3,
    items: [
      item('laptop', 'Laptop'),
      item('monitor', 'Monitor'),
      item('keyboard', 'Keyboard'),
      item('phone', 'Phone'),
      item('headphones', 'Headphones'),
      item('mic', 'Microphone'),
      item('cd', 'Music Disc'),
      item('gamepad', 'Gamepad'),
    ],
  },

  // 22–24 Living Room — music & tea
  {
    id: 22,
    name: 'Cozy Tidy',
    theme: 'living',
    difficulty: 1,
    items: [
      item('mug', 'Mug'),
      item('book', 'Book'),
      item('headphones', 'Headphones'),
      item('cd', 'Music Disc'),
      item('walkman', 'Walkman'),
    ],
  },
  {
    id: 23,
    name: 'Shelf Life',
    theme: 'living',
    difficulty: 2,
    items: [
      item('mug', 'Mug'),
      item('book', 'Book'),
      item('headphones', 'Headphones'),
      item('cd', 'Music Disc'),
      item('walkman', 'Walkman'),
      item('teapot', 'Teapot'),
    ],
  },
  {
    id: 24,
    name: 'Living Harmony',
    theme: 'living',
    difficulty: 3,
    items: [
      item('mug', 'Mug'),
      item('book', 'Book'),
      item('headphones', 'Headphones'),
      item('cd', 'Music Disc'),
      item('walkman', 'Walkman'),
      item('teapot', 'Teapot'),
      item('clock', 'Clock'),
      item('phone', 'Phone'),
    ],
  },

  // 25–27 Toy Room — gadgets
  {
    id: 25,
    name: 'Toy Toss',
    theme: 'toys',
    difficulty: 1,
    items: [
      item('gamepad', 'Gamepad'),
      item('walkman', 'Walkman'),
      item('headphones', 'Headphones'),
      item('cd', 'Music Disc'),
      item('phone', 'Phone'),
    ],
  },
  {
    id: 26,
    name: 'Playtime Pickup',
    theme: 'toys',
    difficulty: 2,
    items: [
      item('gamepad', 'Gamepad'),
      item('walkman', 'Walkman'),
      item('headphones', 'Headphones'),
      item('cd', 'Music Disc'),
      item('phone', 'Phone'),
      item('mic', 'Microphone'),
    ],
  },
  {
    id: 27,
    name: 'Toy Box Hero',
    theme: 'toys',
    difficulty: 3,
    items: [
      item('gamepad', 'Gamepad'),
      item('walkman', 'Walkman'),
      item('headphones', 'Headphones'),
      item('cd', 'Music Disc'),
      item('phone', 'Phone'),
      item('mic', 'Microphone'),
      item('camera', 'Camera'),
      item('clock', 'Clock'),
    ],
  },

  // 28–30 Picnic Setup
  {
    id: 28,
    name: 'Picnic Prep',
    theme: 'picnic',
    difficulty: 1,
    items: [
      item('tote', 'Tote Bag'),
      item('bottle', 'Bottle'),
      item('glass', 'Glass'),
      item('fork', 'Fork'),
      item('knife', 'Knife'),
    ],
  },
  {
    id: 29,
    name: 'Basket Case',
    theme: 'picnic',
    difficulty: 2,
    items: [
      item('tote', 'Tote Bag'),
      item('bottle', 'Bottle'),
      item('glass', 'Glass'),
      item('fork', 'Fork'),
      item('knife', 'Knife'),
      item('cuttingBoard', 'Cutting Board'),
    ],
  },
  {
    id: 30,
    name: 'Sunny Feast',
    theme: 'picnic',
    difficulty: 3,
    items: [
      item('tote', 'Tote Bag'),
      item('bottle', 'Bottle'),
      item('glass', 'Glass'),
      item('wine', 'Wine Glass'),
      item('fork', 'Fork'),
      item('knife', 'Knife'),
      item('cuttingBoard', 'Cutting Board'),
      item('teapot', 'Teapot'),
    ],
  },
];

export function getLevelById(id: number): LevelDef | undefined {
  return LEVELS.find((level) => level.id === id);
}

export function getLevelsByTheme(theme: ThemeId): LevelDef[] {
  return LEVELS.filter((level) => level.theme === theme);
}
