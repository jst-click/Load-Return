export type VType = { id: string; name: string; ton: number; len: number; axles: number; cab: 'auto' | 'mini' | 'truck'; closed?: boolean; wholeOnly?: boolean; rate: number };
/** rate = usual fare per km for the full vehicle, in paise. Editable in admin. */
export const CATALOGUE: VType[] = [
  { id: 'auto', name: 'Goods auto', ton: 0.5, len: 70, axles: 1, cab: 'auto', wholeOnly: true, rate: 1800 },
  { id: 'mini', name: 'Mini truck', ton: 0.75, len: 92, axles: 1, cab: 'mini', rate: 2000 },
  { id: 'pickup', name: 'Pickup truck', ton: 1.5, len: 108, axles: 1, cab: 'mini', rate: 2600 },
  { id: 't14', name: '14 ft truck', ton: 4, len: 136, axles: 1, cab: 'truck', rate: 4000 },
  { id: 't17', name: '17 ft truck', ton: 6, len: 156, axles: 1, cab: 'truck', rate: 4800 },
  { id: 't19', name: '19 ft truck', ton: 8, len: 172, axles: 1, cab: 'truck', rate: 5600 },
  { id: 't22', name: '10-wheel lorry', ton: 16, len: 196, axles: 2, cab: 'truck', rate: 8000 },
  { id: 'cont', name: 'Closed container', ton: 14, len: 200, axles: 2, cab: 'truck', closed: true, rate: 7500 },
];
export type Goods = { id: string; name: string; unit: string; kg: number; icon: string; nostack?: boolean };
export const GOODS: Goods[] = [
  { id: 'rice', name: 'Rice and grain', unit: 'bags', kg: 50, icon: 'Wheat' },
  { id: 'veg', name: 'Vegetables', unit: 'crates', kg: 25, icon: 'Carrot' },
  { id: 'coco', name: 'Coconut', unit: 'bags', kg: 40, icon: 'Nut' },
  { id: 'cement', name: 'Cement', unit: 'bags', kg: 50, icon: 'BrickWall' },
  { id: 'box', name: 'Shop goods', unit: 'boxes', kg: 15, icon: 'Package' },
  { id: 'pipe', name: 'Pipes and steel', unit: 'bundles', kg: 80, icon: 'Cylinder' },
  { id: 'mach', name: 'Machinery', unit: 'pieces', kg: 300, icon: 'Cog', nostack: true },
  { id: 'furn', name: 'House goods', unit: 'pieces', kg: 40, icon: 'Armchair', nostack: true },
  { id: 'cloth', name: 'Cloth', unit: 'bundles', kg: 30, icon: 'Shirt' },
];
export const goodsById = Object.fromEntries(GOODS.map(g => [g.id, g])) as Record<string, Goods>;
export const TAGS = ['Loading help', 'Tarpaulin', 'Ropes', 'No fragile goods', 'No wet goods'];
export const BANNED = ['Explosives and fireworks', 'Gas cylinders and fuel', 'Drugs and illegal liquor', 'Weapons', 'Live or protected animals', 'Stolen or unbilled goods', 'Acids and poisons'];
export const REJECT = ['Photo is not clear', 'Paper has expired', 'Vehicle number does not match', 'Wrong paper uploaded'];
