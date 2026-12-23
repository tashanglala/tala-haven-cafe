// The cafe's menu, add-ons, ingredients and branches. Prices are in pesos.
// Items here are added to the database ONCE (see seed.js). After that, edit names/prices in Admin -> Menu.
// Picture for an item: public/assets/menu/<slug>.webp - replace the file with your own photo (4:3, about 800x600).

const CATEGORIES = [
  ['coffee', 'Hot & Iced Coffee'], ['coldbrew', 'Cold Brew'], ['frappe', 'Frappés'], ['tea', 'Tea & Non-coffee'],
  ['rice', 'Rice Meals'], ['mains', 'Pasta & Sandwiches'], ['pastry', 'Pastries & Desserts'],
];

const ADDONS = {
  drink: [
    { label: 'Size', multi: false, choices: [['regular', 'Regular', 0], ['large', 'Large', 30]] },
    { label: 'Add-ons', multi: true, choices: [['shot', 'Extra espresso shot', 40], ['oat', 'Oat milk', 45], ['cream', 'Whipped cream', 25]] },
  ],
  rice: [{ label: 'Add-ons', multi: true, choices: [['rice', 'Extra garlic rice', 35], ['egg', 'Extra egg', 25]] }],
};

// [key, name, unit, full stock]
const INGREDIENTS = [
  ['matcha', 'Matcha powder', 'g', 500], ['beans', 'Espresso beans', 'g', 5000], ['milk', 'Fresh milk', 'ml', 20000], ['condensed', 'Condensed milk', 'ml', 3000],
  ['sugar', 'Brown sugar syrup', 'ml', 3000], ['brew', 'Cold brew', 'ml', 10000], ['cups', 'Cups with lids', 'pcs', 500],
  ['choco', 'Chocolate / tablea', 'g', 2000], ['tea', 'Tea leaves', 'g', 500], ['ube', 'Ube halaya', 'g', 2000],
  ['garlicrice', 'Cooked rice', 'g', 20000], ['eggs', 'Eggs', 'pcs', 300], ['beef', 'Beef', 'g', 8000], ['pork', 'Pork', 'g', 10000],
  ['chicken', 'Chicken', 'g', 10000], ['fish', 'Bangus (milkfish)', 'g', 4000], ['pasta', 'Pasta', 'g', 5000], ['bread', 'Sandwich bread', 'pcs', 100],
  ['pastry', 'Pastries (baked)', 'pcs', 200], ['cake', 'Cake slices', 'pcs', 100],
];

const R = (o = {}) => ({ garlicrice: 200, eggs: 1, ...o });
// [slug, name, blurb, price, category, recipe]
const ITEMS = [
  ['iced-matcha-espresso', 'Iced matcha espresso', 'Matcha, milk, espresso', 165, 'coffee', { matcha: 4, beans: 18, milk: 150, cups: 1 }],
  ['brown-sugar-cold-brew', 'Brown sugar cold brew', 'Slow-steeped, over ice', 145, 'coldbrew', { brew: 200, sugar: 30, cups: 1 }],
  ['spanish-latte', 'Spanish latte', 'Condensed milk, espresso', 150, 'coffee', { beans: 18, milk: 150, condensed: 30, cups: 1 }],
  ['iced-americano', 'Iced americano', 'Espresso over clear ice', 110, 'coffee', { beans: 18, cups: 1 }],
  ['hot-americano', 'Hot americano', 'Double shot, hot water', 105, 'coffee', { beans: 18, cups: 1 }],
  ['cafe-latte', 'Café latte', 'Espresso, steamed milk', 140, 'coffee', { beans: 18, milk: 220, cups: 1 }],
  ['cappuccino', 'Cappuccino', 'Espresso under thick foam', 140, 'coffee', { beans: 18, milk: 150, cups: 1 }],
  ['caramel-macchiato', 'Caramel macchiato', 'Vanilla, milk, caramel drizzle', 175, 'coffee', { beans: 18, milk: 180, sugar: 20, cups: 1 }],
  ['cafe-mocha', 'Café mocha', 'Espresso, chocolate, cream', 170, 'coffee', { beans: 18, milk: 180, choco: 20, cups: 1 }],
  ['ube-latte', 'Ube cream latte', 'Ube halaya, milk, espresso', 180, 'coffee', { beans: 18, milk: 180, ube: 30, cups: 1 }],
  ['barako-brew', 'Barako brew', 'Bold Batangas-style coffee', 95, 'coffee', { beans: 20, cups: 1 }],
  ['classic-cold-brew', 'Classic cold brew', 'Steeped 18 hours, smooth', 135, 'coldbrew', { brew: 250, cups: 1 }],
  ['sea-salt-cold-brew', 'Sea salt cream cold brew', 'Salted cream float', 165, 'coldbrew', { brew: 220, milk: 50, cups: 1 }],
  ['calamansi-tonic', 'Calamansi cold brew tonic', 'Citrus, tonic, cold brew', 160, 'coldbrew', { brew: 120, cups: 1 }],
  ['java-chip-frappe', 'Java chip frappé', 'Coffee, chocolate chips', 195, 'frappe', { beans: 18, milk: 150, choco: 30, cups: 1 }],
  ['caramel-frappe', 'Caramel frappé', 'Blended, caramel cream', 190, 'frappe', { beans: 18, milk: 150, sugar: 30, cups: 1 }],
  ['matcha-frappe', 'Matcha cream frappé', 'Blended matcha and milk', 190, 'frappe', { matcha: 6, milk: 200, cups: 1 }],
  ['ube-frappe', 'Ube cheesecake frappé', 'Ube, cream cheese, crumbs', 205, 'frappe', { ube: 50, milk: 180, cups: 1 }],
  ['matcha-latte', 'Ceremonial matcha latte', 'Whisked matcha, milk', 170, 'tea', { matcha: 5, milk: 200, cups: 1 }],
  ['tablea-chocolate', 'Tablea hot chocolate', 'Local cacao, thick and rich', 135, 'tea', { choco: 40, milk: 200, cups: 1 }],
  ['wintermelon-milk-tea', 'Wintermelon milk tea', 'Creamy, lightly sweet', 130, 'tea', { tea: 5, milk: 150, sugar: 20, cups: 1 }],
  ['calamansi-iced-tea', 'Calamansi iced tea', 'Fresh and bright', 100, 'tea', { tea: 5, sugar: 20, cups: 1 }],
  ['tapsilog', 'Beef tapsilog', 'Beef tapa, garlic rice, egg', 245, 'rice', R({ beef: 120 })],
  ['tocilog', 'Pork tocilog', 'Sweet tocino, garlic rice, egg', 215, 'rice', R({ pork: 120 })],
  ['longsilog', 'Longsilog', 'Longganisa, garlic rice, egg', 205, 'rice', R({ pork: 110 })],
  ['bangsilog', 'Bangsilog', 'Crispy bangus, garlic rice, egg', 235, 'rice', R({ fish: 160 })],
  ['pork-sisig-rice', 'Pork sisig rice', 'Sizzling sisig, egg, calamansi', 235, 'rice', R({ pork: 140 })],
  ['chicken-adobo-bowl', 'Chicken adobo bowl', 'Soy-vinegar braise, garlic rice', 220, 'rice', R({ chicken: 180 })],
  ['chicken-inasal', 'Chicken inasal', 'Char-grilled, annatto glaze', 245, 'rice', { chicken: 220, garlicrice: 200 }],
  ['bicol-express', 'Bicol express rice', 'Pork in coconut milk and chili', 230, 'rice', { pork: 140, garlicrice: 200 }],
  ['carbonara', 'Bacon carbonara', 'Creamy, parmesan, bacon', 235, 'mains', { pasta: 110, pork: 40, eggs: 1 }],
  ['truffle-pasta', 'Truffle mushroom pasta', 'Fettuccine, truffle cream', 265, 'mains', { pasta: 110, milk: 60 }],
  ['ham-cheese-panini', 'Ham & cheese panini', 'Pressed until melty', 195, 'mains', { bread: 2, pork: 50 }],
  ['chicken-pesto-sandwich', 'Chicken pesto sandwich', 'Grilled chicken, basil pesto', 215, 'mains', { bread: 2, chicken: 80 }],
  ['butter-croissant', 'Butter croissant', 'Flaky, baked daily', 115, 'pastry', { pastry: 1 }],
  ['ensaymada', 'Cheese ensaymada', 'Soft brioche, butter, cheese', 95, 'pastry', { pastry: 1 }],
  ['cinnamon-roll', 'Cinnamon roll', 'Warm, with cream glaze', 130, 'pastry', { pastry: 1 }],
  ['pili-tart', 'Pili nut tart', 'Bicol pili, caramel', 120, 'pastry', { pastry: 1 }],
  ['ube-cheesecake', 'Ube cheesecake', 'Ube swirl, graham crust', 210, 'pastry', { cake: 1 }],
  ['basque-cheesecake', 'Basque cheesecake', 'Burnt top, creamy centre', 210, 'pastry', { cake: 1 }],
  ['chocolate-cake', 'Dark chocolate cake', 'Ganache layers', 185, 'pastry', { cake: 1 }],
];

// Placeholder store list: edit to match your real branches.
const BRANCHES = [
  ['bgc', 'BGC High Street', 'Taguig', 'Metro Manila'], ['greenbelt', 'Greenbelt', 'Makati', 'Metro Manila'], ['uptc', 'UP Town Center', 'Quezon City', 'Metro Manila'],
  ['baguio', 'Session Road', 'Baguio City', 'Luzon'], ['naga', 'Magsaysay Avenue', 'Naga City', 'Luzon'], ['legazpi', 'Legazpi City', 'Albay', 'Luzon'],
  ['cebu', 'Cebu IT Park', 'Cebu City', 'Visayas'], ['iloilo', 'Iloilo Business Park', 'Iloilo City', 'Visayas'],
  ['davao', 'Abreeza', 'Davao City', 'Mindanao'], ['cdo', 'Centrio', 'Cagayan de Oro', 'Mindanao'],
].map(([id, name, city, region]) => ({ id, name, city, region }));

const addonsFor = category => ['coffee', 'coldbrew', 'frappe', 'tea'].includes(category) ? ADDONS.drink : category === 'rice' ? ADDONS.rice : [];
module.exports = { CATEGORIES, ADDONS, INGREDIENTS, ITEMS, BRANCHES, addonsFor };
