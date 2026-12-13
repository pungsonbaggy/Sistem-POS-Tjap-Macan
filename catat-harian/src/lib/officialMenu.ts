import type { Category, MenuItem } from '../types';

export const OFFICIAL_CATEGORIES: Category[] = [
  { id: 'cat-kopi', name: 'Coffee', emoji: '', order: 1 },
  { id: 'cat-nonkopi', name: 'Non Coffee', emoji: '', order: 2 },
];

const ICE_ONLY = [{ id: 'var-ice', name: 'Ice', priceDelta: 0 }];

export interface OfficialMenuSeed {
  id: string;
  matchNames: string[];
  name: string;
  categoryId: string;
  price: number;
  description: string;
  isBestSeller?: boolean;
  isNewMenu?: boolean;
}

export const OFFICIAL_MENUS: OfficialMenuSeed[] = [
  // Coffee — Rp 18.000 (Varian Ice saja)
  {
    id: 'menu-kopi-susu-tjap-macan',
    matchNames: ['kopi susu tjap macan'],
    name: 'Kopi Susu Tjap Macan',
    categoryId: 'cat-kopi',
    price: 18000,
    description: 'coffee, palm sugar, milk',
    isBestSeller: true,
  },
  {
    id: 'menu-pistachio-coffee',
    matchNames: ['pistachio coffee'],
    name: 'Pistachio Coffee',
    categoryId: 'cat-kopi',
    price: 18000,
    description: 'coffee, pistachio, milk',
    isBestSeller: true,
  },
  {
    id: 'menu-sea-salt-coffee',
    matchNames: ['sea salt coffee'],
    name: 'Sea Salt Coffee',
    categoryId: 'cat-kopi',
    price: 18000,
    description: 'coffee, sea salt, milk',
  },
  {
    id: 'menu-banana-coffee',
    matchNames: ['banana coffee'],
    name: 'Banana Coffee',
    categoryId: 'cat-kopi',
    price: 18000,
    description: 'coffee, banana, milk',
    isNewMenu: true,
  },
  {
    id: 'menu-butterscotch-coffee',
    matchNames: ['butterscotch coffee'],
    name: 'Butterscotch Coffee',
    categoryId: 'cat-kopi',
    price: 18000,
    description: 'coffee, butterscotch, milk',
  },
  {
    id: 'menu-americano',
    matchNames: ['americano', 'iced americano'],
    name: 'Americano',
    categoryId: 'cat-kopi',
    price: 18000,
    description: 'espresso',
  },
  {
    id: 'menu-coffee-latte',
    matchNames: ['coffee latte', 'latte'],
    name: 'Coffee Latte',
    categoryId: 'cat-kopi',
    price: 18000,
    description: 'espresso, milk foam',
  },

  // Non Coffee — Rp 15.000 (Varian Ice saja)
  {
    id: 'menu-matcha',
    matchNames: ['matcha'],
    name: 'Matcha',
    categoryId: 'cat-nonkopi',
    price: 15000,
    description: 'matcha, milk, cream',
    isBestSeller: true,
  },
  {
    id: 'menu-pistachio-milk',
    matchNames: ['pistachio milk'],
    name: 'Pistachio Milk',
    categoryId: 'cat-nonkopi',
    price: 15000,
    description: 'pistachio, milk, cream',
  },
  {
    id: 'menu-sea-salt-milk',
    matchNames: ['sea salt milk'],
    name: 'Sea Salt Milk',
    categoryId: 'cat-nonkopi',
    price: 15000,
    description: 'sea salt, milk, cream',
  },
  {
    id: 'menu-banana-milk',
    matchNames: ['banana milk'],
    name: 'Banana Milk',
    categoryId: 'cat-nonkopi',
    price: 15000,
    description: 'banana, milk, cream',
  },
  {
    id: 'menu-butterscotch-milk',
    matchNames: ['butterscotch milk'],
    name: 'Butterscotch Milk',
    categoryId: 'cat-nonkopi',
    price: 15000,
    description: 'butterscotch, milk, cream',
  },
  {
    id: 'menu-mochacino',
    matchNames: ['mochacino'],
    name: 'Mochacino',
    categoryId: 'cat-nonkopi',
    price: 15000,
    description: 'mochacino, milk, cream',
    isNewMenu: true,
  },
  {
    id: 'menu-chocolate',
    matchNames: ['chocolate'],
    name: 'Chocolate',
    categoryId: 'cat-nonkopi',
    price: 15000,
    description: 'chocolate, milk, cream',
    isNewMenu: true,
  },
  {
    id: 'menu-strawberry-tea',
    matchNames: ['strawberry tea'],
    name: 'Strawberry Tea',
    categoryId: 'cat-nonkopi',
    price: 15000,
    description: 'strawberry, tea',
    isNewMenu: true,
  },
  {
    id: 'menu-lychee-tea',
    matchNames: ['lychee tea'],
    name: 'Lychee Tea',
    categoryId: 'cat-nonkopi',
    price: 15000,
    description: 'lychee, tea',
    isNewMenu: true,
  },
];

export function buildOfficialMenuItems(existingMenus: MenuItem[]): MenuItem[] {
  const now = new Date().toISOString();
  return OFFICIAL_MENUS.map((seed) => {
    const existing = existingMenus.find((m) =>
      seed.matchNames.includes(m.name.trim().toLowerCase())
    );
    return {
      id: existing?.id ?? seed.id,
      name: seed.name,
      categoryId: seed.categoryId,
      price: seed.price,
      description: seed.description,
      imageUrl: existing?.imageUrl,
      available: true,
      isBestSeller: seed.isBestSeller ?? existing?.isBestSeller ?? false,
      isNewMenu: seed.isNewMenu ?? false,
      variants: ICE_ONLY.map((v) => ({ ...v })),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
  });
}
