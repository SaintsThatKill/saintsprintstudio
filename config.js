// Everything Saint is likely to change lives here.
window.SHOP = {
  api: 'https://jqxwcpaupnofrkekytwy.supabase.co/functions/v1/sps-shop',
  // Corrected product names live in the planner's database; the owner renames designs by tapping their names.
  // This key is the public (publishable) one; who may rename is enforced by the database, not by this key.
  names: {},   // public build: owner renaming lives in SPS 2077
  phone: '+19296239597',      // the number customers text and call
  email: 'Saintsprintstudio@gmail.com',
  instagram: 'saintsprintstudio',
  mylar: { min: 64, step: 32, quick: [64, 128, 256, 512] },
  print: { min: 32, step: 16, quick: [32, 64, 128, 256] },
  max: 100000,
  bags: [
    { id: 'std', name: '3.5g standard', w: 4, h: 5, note: 'The classic eighth bag. Tall face for your art.' },
    { id: 'side', name: '3.5g sideways', w: 5, h: 4, note: 'Same eighth, turned on its side for wide art.' },
  ],
  // Photos for "Our work" at the bottom of the home page: file names inside work/, like ['slushie-order.webp', 'drop-01.webp'].
  // While this is empty the section shows designs from the art library.
  work: [],
  cats: ['Dessert', 'Candy', 'Fruit', 'Holiday', 'Wild', 'Premades', 'Backgrounds'],
  art: [
    ['toxic-waste-haze', 'Toxic Waste Haze', 'Wild'], ['cotton-candy-chaos', 'Cotton Candy Chaos', 'Candy'],
    ['black-cherry-cheesecake', 'Black Cherry Cheesecake', 'Dessert'], ['blueberry-bubblegum', 'Blueberry Bubblegum', 'Candy'],
    ['nutcracker-nugz', 'Nutcracker Nugz', 'Holiday'], ['blue-agave', 'Blue Agave', 'Fruit'],
    ['cranberry-kush', 'Cranberry Kush', 'Fruit'], ['frosted-honey-bun', 'Frosted Honey Bun', 'Dessert'],
    ['harvest-moon-haze', 'Harvest Moon Haze', 'Holiday'], ['pumpkin-pie-pressure', 'Pumpkin Pie Pressure', 'Dessert'],
    ['turkey-terpz', 'Turkey Terpz', 'Holiday'], ['gravy-train-gas', 'Gravy Train Gas', 'Wild'],
    ['pecan-pie-pacc', 'Pecan Pie Pacc', 'Dessert'], ['candied-yamz', 'Candied Yamz', 'Dessert'],
    ['mayflower-madness', 'Mayflower Madness', 'Holiday'], ['thanksgiving-leftoverz', 'Thanksgiving Leftoverz', 'Holiday'],
  ],
  // 3D library: Saint's own STLs, assembled and split into color parts. The files in models/ are light previews, not printable.
  // More get added from Studio → Orders → Website 3D library.
  modelCats: ['Stash jars', 'Lighter cases', 'Ashtrays', 'Grinders', 'Keychains', 'Statues', 'Seasonal'],
  models: [
    // IDs never change (saved designs and past orders use them); only the names shown to customers do.
    // 'backpack' is built from Saint's "LV Backpack V2" file (the one with the paw charm); 'lv-backpack-v1' is the box-and-lid backpack.
    ['slushie', 'Slushie', 'Stash jars'], ['lean-bottle', 'Lean Bottle', 'Stash jars'], ['keg', 'Keg', 'Stash jars'], ['puffer-jacket', 'Puffer Jacket', 'Stash jars'],
    ['lv-backpack-v1', 'LV Backpack V1', 'Stash jars'], ['backpack', 'LV Backpack V2', 'Stash jars'], ['lv-jar', 'LV Jar', 'Stash jars'],
    ['barrel-bottle', 'Little Huggs', 'Stash jars'], ['snack-box', 'Lunchables', 'Stash jars'], ['body-lighter-case', 'Female Body Lighter Case', 'Lighter cases'], ['lighter-case', 'Chrome Hearts Lighter Case', 'Lighter cases'],
    // v6 (Dec 29): restored from Saints Site Stls.zip (assembled viewer files; the STLs stay private for production, see review/model-builds.json)
    ['glock-lighter-case', 'Glock Lighter Case', 'Lighter cases'], ['lv-lighter-case', 'LV Lighter Case', 'Lighter cases'],
    ['kaws', 'Kaws', 'Stash jars'], ['sour-patch-kids', 'Sour Patch Kids', 'Stash jars'], ['xanax', 'Xanax', 'Stash jars'],
    // v7 (Dec 30): from New STLs.zip. Both take a full 360° artwork wrap (Lean Bottle: on the white middle only).
    ['custom-lighter-case', 'Custom Lighter Case', 'Lighter cases'], ['lean-bottle-lighter-case', 'Lean Bottle Lighter Case', 'Lighter cases'],
  ],
  // Colors each model shows first, one per part (names from the filament list below).
  // v7 (Dec 30): matched to Saint's product photos. Pieces are shown pulled apart at their threads (tools/separate-v7.cjs).
  looks: {
    slushie: ['Red', 'Lime', 'White', 'Light blue', 'White'], 'lean-bottle': ['White', 'Purple', 'White', 'Purple'], keg: ['Gray', 'Gray', 'Gray'], 'puffer-jacket': ['Blue', 'Navy', 'Black', 'Black', 'Black'],
    backpack: ['Black', 'Black', 'Black', 'Black', 'Yellow', 'Yellow'], 'lv-backpack-v1': ['Dark green'], 'lv-jar': ['Pink'],   // LV: monograms match the body; one section each
    'barrel-bottle': ['Purple', 'Purple', 'White'], 'snack-box': ['White', 'Yellow'], 'body-lighter-case': ['Pink'], 'lighter-case': ['Wine', 'Light blue'],
    // Little Huggs is Bottle / Ring (up to the cap) / Top; Kaws is Shoes / Legs / Pants / Body/Head / Gloves
    'glock-lighter-case': ['Black'], 'lv-lighter-case': ['Caramel'], kaws: ['Black', 'White', 'Black', 'White', 'Aqua'], 'sour-patch-kids': ['Red'], xanax: ['Mint'],
    'custom-lighter-case': ['White'], 'lean-bottle-lighter-case': ['Brown', 'White', 'Brown'],
  },

  // Filament colors on the shelf. Customers can also ask for a custom color.
  colors: [['Black', '#1b1a1c'], ['White', '#f3f1ec'], ['Gray', '#8b8d91'], ['Silver', '#bfc4ca'], ['Red', '#d3202e'], ['Orange', '#f0701c'], ['Yellow', '#f6c914'], ['Gold', '#c99a2c'],
    ['Lime', '#9bd32a'], ['Green', '#168a45'], ['Teal', '#0f9a97'], ['Light blue', '#5bb8ee'], ['Blue', '#1d4fd0'], ['Dark blue', '#1b2f73'], ['Purple', '#6d34b8'], ['Lavender', '#b49be0'],
    ['Pink', '#f48fb8'], ['Hot pink', '#e8287f'], ['Brown', '#6f4428'], ['Tan', '#d3b48c'], ['Glow green', '#cdf5b4'],
    ['Dark green', '#143e2f'], ['Navy', '#102249'], ['Mint', '#8ce7b6'], ['Wine', '#831e30'], ['Caramel', '#c79160'], ['Aqua', '#17c4eb']],
  // Site colors. main = buttons, on = text on buttons, soft = links and outlines, band = the big color block, stage = glow behind the 3D, bar = the step bar.
  theme: { bg: '#0b0713', panel: '#151022', panel2: '#211836', line: '#43325f', ink: '#f7f2ff', muted: '#bcaed6', main: '#a45cff', on: '#12041f', soft: '#ff9ae0', band: '#4a1d8f', bandInk: '#f7f2ff', stage: '#43217a', bar: '#ff2fe0' },
};
