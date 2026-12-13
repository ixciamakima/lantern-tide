// Lantern Tide — content tables: species, fishing spots, baits, tackle and market orders.
// Every species carries its own temperament, so the reel fight, the price and the
// market order it can fill all come from this one table.

export const RARITY = [
  { name: 'Common', color: '#b8c7c0', mult: 1 },
  { name: 'Uncommon', color: '#7fd08a', mult: 1.6 },
  { name: 'Rare', color: '#5fb6e8', mult: 2.6 },
  { name: 'Epic', color: '#c792ea', mult: 4.5 },
  { name: 'Legendary', color: '#ffb84d', mult: 9 },
];

// temperament: runner (long dashes), diver (dives deep), jumper (leaps, slack risk),
// steady (even pull), trickster (changes direction), brute (heavy constant load)
export const SPECIES = [
  // Willow Pond
  { id: 'sunminnow', name: 'Sun Minnow', spot: 0, rarity: 0, kg: [0.1, 0.5], price: 4, fight: 'steady', bait: 'crumb', tide: 'day', hue: 42, shape: 'slim', note: 'Flashes gold at the surface, first catch of every kid on the pier.' },
  { id: 'reedperch', name: 'Reed Perch', spot: 0, rarity: 0, kg: [0.3, 1.4], price: 7, fight: 'steady', bait: 'worm', tide: 'day', hue: 95, shape: 'deep', note: 'Hides in the reed shadows and ambushes anything that drifts past.' },
  { id: 'mudcat', name: 'Mudwhisker Cat', spot: 0, rarity: 1, kg: [1.2, 4.5], price: 14, fight: 'diver', bait: 'worm', tide: 'dusk', hue: 28, shape: 'cat', note: 'Tastes the pond floor with its whiskers; pulls straight down.' },
  { id: 'willowkoi', name: 'Willow Koi', spot: 0, rarity: 2, kg: [2, 7], price: 38, fight: 'trickster', bait: 'petal', tide: 'dawn', hue: 8, shape: 'koi', note: 'An old ornamental escapee, patched white and persimmon.' },
  { id: 'pondpike', name: 'Pond Pike', spot: 0, rarity: 1, kg: [1.5, 6], price: 18, fight: 'runner', bait: 'shrimp', tide: 'day', hue: 130, shape: 'long', note: 'A green torpedo. The first run is the whole fight.' },
  { id: 'moonfrogfish', name: 'Moonfrog', spot: 0, rarity: 3, kg: [0.8, 2.2], price: 85, fight: 'jumper', bait: 'petal', tide: 'dusk', hue: 210, shape: 'round', note: 'Croaks at the moon and leaps clean out of the water, hook and all.' },
  { id: 'grandma', name: 'Grandma Willow', spot: 0, rarity: 4, kg: [9, 16], price: 260, fight: 'brute', bait: 'shrimp', tide: 'dawn', hue: 160, shape: 'koi', note: 'The pond matriarch. The market pays a fortune; the pond keeps a grudge.' },
  // Ember Reef
  { id: 'embertail', name: 'Embertail Snapper', spot: 1, rarity: 0, kg: [0.5, 2.4], price: 11, fight: 'steady', bait: 'shrimp', tide: 'day', hue: 16, shape: 'deep', note: 'Scales the colour of banked coals, sweet as roasted chestnut.' },
  { id: 'glassgoby', name: 'Glass Goby', spot: 1, rarity: 1, kg: [0.2, 0.9], price: 16, fight: 'trickster', bait: 'crumb', tide: 'day', hue: 185, shape: 'slim', note: 'Nearly transparent; you hook the shadow, not the fish.' },
  { id: 'coralgrouper', name: 'Coral Grouper', spot: 1, rarity: 1, kg: [2.5, 9], price: 30, fight: 'diver', bait: 'crab', tide: 'day', hue: 350, shape: 'round', note: 'Backs into its coral doorway and dares you to evict it.' },
  { id: 'lanternjack', name: 'Lantern Jack', spot: 1, rarity: 2, kg: [1.8, 5.5], price: 52, fight: 'runner', bait: 'shrimp', tide: 'dusk', hue: 48, shape: 'long', note: 'Carries a glowing lure of its own. Fights like it is late for market.' },
  { id: 'reefshark', name: 'Reef Pup Shark', spot: 1, rarity: 2, kg: [4, 12], price: 74, fight: 'runner', bait: 'crab', tide: 'dusk', hue: 205, shape: 'shark', note: 'Only a pup, but the whole reef respects the silhouette.' },
  { id: 'phoenixfin', name: 'Phoenixfin', spot: 1, rarity: 3, kg: [1.2, 3.4], price: 140, fight: 'jumper', bait: 'petal', tide: 'dawn', hue: 24, shape: 'koi', note: 'Fins like struck matches. Leaps in arcs of spray and light.' },
  { id: 'emberleviathan', name: 'The Ember Leviathan', spot: 1, rarity: 4, kg: [14, 26], price: 420, fight: 'brute', bait: 'crab', tide: 'dusk', hue: 4, shape: 'shark', note: 'Said to warm the whole reef in winter. Bring your best line.' },
  // Misty Mangrove
  { id: 'mistmullet', name: 'Mist Mullet', spot: 2, rarity: 0, kg: [0.4, 1.8], price: 13, fight: 'jumper', bait: 'crumb', tide: 'dawn', hue: 170, shape: 'slim', note: 'Skips across the fog like a thrown stone.' },
  { id: 'rootbarramundi', name: 'Root Barramundi', spot: 2, rarity: 1, kg: [2, 8], price: 36, fight: 'diver', bait: 'shrimp', tide: 'day', hue: 140, shape: 'deep', note: 'Wraps your line around the mangrove roots if you let it think.' },
  { id: 'ghosteel', name: 'Ghost Eel', spot: 2, rarity: 2, kg: [1.5, 5], price: 66, fight: 'trickster', bait: 'worm', tide: 'dusk', hue: 260, shape: 'eel', note: 'Pale as fog, strong as rope, impossible to read.' },
  { id: 'mangrovejack', name: 'Mangrove Jack', spot: 2, rarity: 2, kg: [2.2, 7.5], price: 70, fight: 'runner', bait: 'crab', tide: 'day', hue: 32, shape: 'deep', note: 'Rust-red and furious from the first second.' },
  { id: 'fogqueen', name: 'The Fog Queen', spot: 2, rarity: 3, kg: [3, 8], price: 190, fight: 'trickster', bait: 'petal', tide: 'dawn', hue: 285, shape: 'koi', note: 'Appears only when the mist is thick enough to hide her crown.' },
  { id: 'siltwyrm', name: 'Siltwyrm', spot: 2, rarity: 4, kg: [12, 22], price: 520, fight: 'brute', bait: 'worm', tide: 'dusk', hue: 90, shape: 'eel', note: 'Older than the mangroves. The roots grow around it, not the other way.' },
  // Starfall Deep
  { id: 'staranchovy', name: 'Star Anchovy', spot: 3, rarity: 0, kg: [0.1, 0.6], price: 18, fight: 'steady', bait: 'crumb', tide: 'dusk', hue: 220, shape: 'slim', note: 'A constellation that learned to swim. Sold by the glowing dozen.' },
  { id: 'comettuna', name: 'Comet Tuna', spot: 3, rarity: 1, kg: [3, 11], price: 58, fight: 'runner', bait: 'shrimp', tide: 'day', hue: 200, shape: 'long', note: 'Crosses the whole bay in one silver streak.' },
  { id: 'voidangler', name: 'Void Angler', spot: 3, rarity: 2, kg: [2.5, 8], price: 110, fight: 'diver', bait: 'crab', tide: 'dusk', hue: 275, shape: 'round', note: 'Its lure is a small, patient star. Yours must be more patient.' },
  { id: 'aurorasalmon', name: 'Aurora Salmon', spot: 3, rarity: 3, kg: [2, 6.5], price: 230, fight: 'jumper', bait: 'petal', tide: 'dawn', hue: 150, shape: 'long', note: 'Scales shift green to violet as it leaps. Chefs weep over it.' },
  { id: 'meteormackerel', name: 'Meteor Mackerel', spot: 3, rarity: 2, kg: [1.6, 5], price: 95, fight: 'runner', bait: 'shrimp', tide: 'day', hue: 190, shape: 'long', note: 'Falls out of the school like a stone out of the sky.' },
  { id: 'starfallwhale', name: 'The Starfall Calf', spot: 3, rarity: 4, kg: [18, 34], price: 900, fight: 'brute', bait: 'crab', tide: 'dawn', hue: 240, shape: 'shark', note: 'A baby of the deep sky-whales. Release is honourable; landing it is legend.' },
  { id: 'tidepearl', name: 'Tidepearl Ray', spot: 3, rarity: 3, kg: [4, 10], price: 280, fight: 'diver', bait: 'worm', tide: 'dusk', hue: 320, shape: 'ray', note: 'Glides like a kite underwater, pearl-bright along the rim.' },
];

export const SPOTS = [
  {
    name: 'Willow Pond', unlock: 0, tag: 'calm water, kind fish',
    sky: ['#ffd9a0', '#ffb27d', '#7ec8c0'], water: ['#3d9db5', '#1c6f8e', '#0d4763'],
    hill: '#4d8f6a', accent: '#ffe3a3',
  },
  {
    name: 'Ember Reef', unlock: 120, tag: 'warm reef, bold snapper',
    sky: ['#ffe0b3', '#ff9d76', '#c65d7b'], water: ['#2fa3a0', '#17708a', '#0b3d5c'],
    hill: '#7a4a63', accent: '#ffb84d',
  },
  {
    name: 'Misty Mangrove', unlock: 350, tag: 'fog, roots and eels',
    sky: ['#d8e6dd', '#a8c8b8', '#6f9a8d'], water: ['#4a9a8c', '#256b66', '#123f42'],
    hill: '#33544a', accent: '#cfe8d8',
  },
  {
    name: 'Starfall Deep', unlock: 800, tag: 'night water, sky fish',
    sky: ['#2b2a5e', '#4a3a7d', '#8a5a8e'], water: ['#2a5a8e', '#173f6e', '#0a2547'],
    hill: '#23204d', accent: '#ffd97d',
  },
];

export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 1, desc: 'Small fish love it. Cheap as dust.' },
  { id: 'worm', name: 'Garden Worm', price: 3, desc: 'The honest classic. Catfish approve.' },
  { id: 'shrimp', name: 'River Shrimp', price: 6, desc: 'Predators cannot resist the flicker.' },
  { id: 'crab', name: 'Crab Chunk', price: 10, desc: 'Heavy scent for heavy fish.' },
  { id: 'petal', name: 'Moon Petal', price: 14, desc: 'Rare fish rise for its glow.' },
];

export const RODS = [
  { name: 'Bamboo Rod', price: 0, power: 1, desc: 'Bends like a reed, forgives like a friend.' },
  { name: 'Willow Rod', price: 90, power: 1.35, desc: 'Snappier casts, steadier pressure.' },
  { name: 'Carbon Rod', price: 260, power: 1.8, desc: 'Feather-light, lightning hooksets.' },
  { name: 'Lantern Rod', price: 650, power: 2.5, desc: 'Market masterwork. Glows at the tip.' },
];

export const LINES = [
  { name: 'Hemp Line', price: 0, strength: 1, desc: 'Snaps if you bully it.' },
  { name: 'Braided Line', price: 80, strength: 1.5, desc: 'Takes a real fight.' },
  { name: 'Starwire Line', price: 320, strength: 2.3, desc: 'Woven for leviathans.' },
];

export const BUYERS = [
  'Noodle Stall Mei', 'The Gilded Wok', 'Captain Bao', 'Soup Auntie Lin',
  'Hotel Starfall', 'The Lantern Banquet', 'Pickle Merchant Odo', 'Chef Saffron',
];

export const WEATHERS = [
  { id: 'sun', name: 'Golden Sun', bite: 1, rare: 1, desc: 'Fish bask and bite boldly.' },
  { id: 'rain', name: 'Soft Rain', bite: 1.35, rare: 1.1, desc: 'Rain rings the water; fish rise.' },
  { id: 'fog', name: 'River Fog', bite: 0.9, rare: 1.6, desc: 'Shy rare fish forget to hide.' },
  { id: 'wind', name: 'Trade Wind', bite: 1.1, rare: 0.9, desc: 'Choppy surface, hungry schools.' },
];

export function speciesAt(spot) {
  return SPECIES.filter((s) => s.spot === spot);
}

export function priceOf(sp, kg) {
  const mid = (sp.kg[0] + sp.kg[1]) / 2;
  return Math.max(1, Math.round(sp.price * (0.55 + (kg / mid) * 0.65)));
}
