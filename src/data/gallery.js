// Cover-image gallery for listings. Sellers pick from this list (the choice is stored in products.emoji).
// Keep in sync with backend/src/gallery.js, which the API validates against.
export const GALLERY = [
  { g: 'Vegetables', items: ['🥬', '🥕', '🍅', '🥔', '🧅', '🧄', '🌽', '🥒', '🍆', '🌶️', '🥦', '🫑'] },
  { g: 'Fruits', items: ['🥭', '🍎', '🍌', '🍇', '🍊', '🍋', '🍉', '🍓', '🍍', '🥥', '🍐', '🍑'] },
  { g: 'Grains & Pulses', items: ['🌾', '🍚', '🫘', '🥜', '🌰', '🫛'] },
  { g: 'Dairy, Eggs & Honey', items: ['🥛', '🧈', '🧀', '🥚', '🍯', '🐄'] },
  { g: 'Spices, Oils & Pantry', items: ['🫙', '🧂', '🌿', '🫒', '🍵', '☕', '🍞', '🧺'] },
];
export const GALLERY_ALL = GALLERY.flatMap((x) => x.items);
