import type { Category, Product, Article } from "./types";
export const media = {
  logo: "/media/herbie-logo.webp",
  hero: "/media/botanical.mp4",
  heroPoster: "/media/botanical.webp",
  microgreens: "/media/microgreens.webp",
  kit: "/media/kit.webp",
  monstera: "/media/monstera.webp",
  seed: "/media/seed.webp",
  leaves: "/media/leaves.webp",
};
export const categories: Category[] = [
  {
    id: "microgreens",
    slug: "microgreens",
    name: "Microgreens Kits",
    description: "Small greens. Everyday goodness.",
    image: media.microgreens,
    visible: true,
  },
  {
    id: "herbs",
    slug: "herbs",
    name: "Indoor Herb Kits",
    description: "From your windowsill to your plate.",
    image: media.kit,
    visible: true,
  },
  {
    id: "seeds",
    slug: "seeds",
    name: "Seeds & Refills",
    description: "A fresh start for your next harvest.",
    image: media.seed,
    visible: true,
  },
  {
    id: "accessories",
    slug: "accessories",
    name: "Growing Essentials",
    description: "Thoughtful tools for little gardens.",
    image: "/media/tray.webp",
    visible: true,
  },
  {
    id: "gifts",
    slug: "gifts",
    name: "Gift Kits",
    description: "Give something that keeps growing.",
    image: media.kit,
    visible: true,
  },
];
const base = {
  visible: true,
  created_at: "2026-12-01T00:00:00Z",
  difficulty: "Beginner friendly",
  activation_type: null,
  images: [],
};
export const demoProducts: Product[] = [
  {
    ...base,
    id: "microgreens-starter",
    slug: "microgreens-starter-kit",
    name: "Microgreens Starter Kit",
    category_id: "microgreens",
    description:
      "Your first little harvest, made simple. A thoughtfully assembled kit to bring fresh, homegrown greens to your everyday meals.",
    price: 79900,
    stock: 24,
    image: media.microgreens,
    images: [media.microgreens, media.kit, media.seed],
    highlights: [
      "Designed for small spaces",
      "Reusable growing trays",
      "Step-by-step growing guide",
      "No garden experience needed",
    ],
    included: [
      "2 reusable growing trays",
      "Radish and sunflower seed packs",
      "Cocopeat growing medium",
      "Printed getting-started guide",
    ],
    instructions: [
      "Hydrate the cocopeat and spread it evenly in your tray.",
      "Scatter seeds evenly over the surface and mist gently.",
      "Keep covered until germination, checking moisture daily.",
      "Move into bright indirect light and harvest with clean scissors.",
    ],
    timeline: "7–14 days, depending on seed and conditions",
    featured: true,
    activation_type: "microgreens",
  },
  {
    ...base,
    id: "indoor-herb-kit",
    slug: "indoor-herb-growing-kit",
    name: "Indoor Herb Growing Kit",
    category_id: "herbs",
    description:
      "A fragrant little kitchen garden. Grow basil, coriander and mint in a sunny corner of your home.",
    price: 129900,
    stock: 18,
    image: media.kit,
    highlights: [
      "Kitchen windowsill friendly",
      "Three varieties of culinary herbs",
      "Reusable pots",
      "A gentle introduction to growing",
    ],
    included: [
      "3 growing pots",
      "Basil, coriander and mint seeds",
      "Cocopeat discs",
      "Herb care guide",
    ],
    instructions: [
      "Soak growing discs and fill the pots.",
      "Sow seeds following the included seed-specific depth guide.",
      "Place near a bright window and keep soil lightly moist.",
      "Thin seedlings and harvest leaves once plants are established.",
    ],
    timeline: "3–8 weeks; varies by herb",
    featured: true,
    activation_type: "herbs",
  },
  {
    ...base,
    id: "sunflower-seeds",
    slug: "sunflower-microgreens-seeds",
    name: "Sunflower Microgreens Seeds",
    category_id: "seeds",
    description:
      "Fresh starts for crunchy, vibrant sunflower shoots. A refill for your next growing adventure.",
    price: 19900,
    stock: 50,
    image: "/media/sunflower.webp",
    highlights: [
      "For microgreens growing",
      "Suited to shallow trays",
      "Seed-specific growing guide",
    ],
    included: ["1 seed pack, 50 g", "Growing instructions"],
    instructions: [
      "Soak according to the packet instructions.",
      "Sow densely into moist medium.",
      "Mist daily and expose to indirect light after sprouting.",
      "Harvest above the growing medium.",
    ],
    timeline: "8–14 days",
    featured: true,
  },
  {
    ...base,
    id: "radish-seeds",
    slug: "radish-microgreens-seeds",
    name: "Radish Microgreens Seeds",
    category_id: "seeds",
    description:
      "A peppery little addition to your plate. Discover the joy of quick-growing radish shoots.",
    price: 14900,
    stock: 45,
    image: "/media/radish.webp",
    highlights: [
      "Quick-growing variety",
      "Peppery flavour",
      "Suitable for beginner growers",
    ],
    included: ["1 seed pack, 30 g", "Growing instructions"],
    instructions: [
      "Spread seeds onto moist growing medium.",
      "Mist gently and cover until sprouts appear.",
      "Move to bright indirect light.",
      "Harvest shoots with clean scissors.",
    ],
    timeline: "5–10 days",
    featured: false,
  },
  {
    ...base,
    id: "basil-seeds",
    slug: "basil-seeds",
    name: "Basil Seeds",
    category_id: "seeds",
    description:
      "The beginning of a fragrant windowsill garden. Grow fresh basil for your favourite recipes.",
    price: 9900,
    stock: 40,
    image: "/media/basil.webp",
    highlights: [
      "For pots and containers",
      "A kitchen garden favourite",
      "Seed-specific guide included",
    ],
    included: ["1 seed pack, 5 g", "Sowing instructions"],
    instructions: [
      "Sow shallowly in moist medium.",
      "Keep in a warm, bright spot.",
      "Water gently, avoiding waterlogged soil.",
      "Pinch tips once the plant is well established.",
    ],
    timeline: "4–8 weeks to first leaves",
    featured: false,
  },
  {
    ...base,
    id: "cocopeat",
    slug: "cocopeat-growing-medium",
    name: "Cocopeat Growing Medium",
    category_id: "accessories",
    description:
      "A light, moisture-retaining foundation for your little garden. Simply hydrate and start growing.",
    price: 17900,
    stock: 35,
    image: media.seed,
    highlights: [
      "Compact and easy to store",
      "Holds moisture",
      "Suitable for growing trays",
    ],
    included: ["1 compressed cocopeat block, 500 g"],
    instructions: [
      "Place the block in a large container.",
      "Add water gradually and allow to expand.",
      "Fluff by hand and drain excess water.",
      "Use as a growing medium; add nutrition as plants require.",
    ],
    timeline: "Ready after hydration",
    featured: false,
  },
  {
    ...base,
    id: "growing-tray",
    slug: "reusable-growing-tray",
    name: "Reusable Growing Tray",
    category_id: "accessories",
    description:
      "Made for many little harvests. A simple, sturdy growing tray for your microgreens routine.",
    price: 24900,
    stock: 30,
    image: "/media/tray.webp",
    highlights: ["Reusable design", "Compact footprint", "Easy to clean"],
    included: ["1 growing tray, approximately 25 × 15 cm"],
    instructions: [
      "Clean before use.",
      "Fill with a shallow layer of growing medium.",
      "Sow seeds and mist.",
      "Wash thoroughly between growing cycles.",
    ],
    timeline: "For repeated growing cycles",
    featured: false,
  },
  {
    ...base,
    id: "beginner-bundle",
    slug: "beginner-gardening-bundle",
    name: "The Little Garden Bundle",
    category_id: "gifts",
    description:
      "A thoughtful invitation to slow down and grow. Our starter kit and growing essentials, brought together.",
    price: 179900,
    stock: 12,
    image: media.kit,
    highlights: [
      "A meaningful growing gift",
      "All the essentials together",
      "Beginner friendly instructions",
    ],
    included: [
      "Microgreens starter kit",
      "Indoor herb seed selection",
      "Extra cocopeat block",
      "Growing journal",
    ],
    instructions: [
      "Choose a bright spot for your garden.",
      "Set up your trays using the included guide.",
      "Follow the seed-specific care instructions.",
      "Note your progress and enjoy each small milestone.",
    ],
    timeline: "First greens in 7–14 days",
    featured: true,
    activation_type: "bundle",
  },
];
export const articles: Article[] = [
  {
    id: "microgreens-guide",
    slug: "grow-microgreens-at-home",
    title: "A little tray. Your first harvest.",
    excerpt:
      "A simple guide to growing microgreens at home, one small step at a time.",
    image: media.microgreens,
    published: true,
    created_at: base.created_at,
    body: "Microgreens are young edible seedlings harvested just above the growing medium. A bright windowsill and a shallow tray are a good place to start.\n\nStart clean\nWash your tray, hands and tools before sowing. Choose seeds intended for edible microgreens and follow the packet guidance. Some seeds need soaking; others do not.\n\nSow and mist\nHydrate your growing medium, spread a shallow even layer and sow without overcrowding. Mist gently. Follow your seed guide for covering and germination. Keep the medium moist, never waterlogged.\n\nLet there be light\nOnce germinated, move the tray to bright indirect light with good airflow. Rotate it occasionally for even growth.\n\nHarvest thoughtfully\nUse clean scissors to cut above the medium. Rinse before eating. Discard any tray that develops mould, an unpleasant smell or unusual discolouration. Timelines vary by seed, warmth and light. Wash trays before the next cycle.",
  },
  {
    id: "indoor-guide",
    slug: "beginners-guide-indoor-gardening",
    title: "Your windowsill has potential.",
    excerpt:
      "Find the right light, pick your plants, and make a little room for nature.",
    image: media.monstera,
    published: true,
    created_at: base.created_at,
    body: "You do not need a balcony to begin gardening. Start with one container and a bright spot you see every day.\n\nUnderstand your light\nWatch how sunlight moves across your home. Most culinary herbs enjoy several hours of good light. Keep new seedlings away from harsh midday sun until established.\n\nWater with attention\nCheck moisture with your finger rather than watering to a rigid schedule. Containers need drainage. Empty standing water from saucers.\n\nKeep it simple\nStart with one or two varieties. Read the seed-specific guide and note when you sowed. Growing takes practice, and a slow start is part of learning.",
  },
  {
    id: "herb-guide",
    slug: "best-herbs-kitchen",
    title: "Fresh flavour starts at home.",
    excerpt: "Meet the herbs that make a kitchen garden feel right at home.",
    image: media.kit,
    published: true,
    created_at: base.created_at,
    body: "Fresh herbs bring a little delight to everyday cooking. Pick varieties you already love to use.\n\nBasil\nBasil likes warmth and bright light. Keep the medium evenly moist and pinch growing tips once established to encourage branching.\n\nCoriander\nSow directly where it will grow. Coriander can bolt quickly in hot weather, so choose a cooler bright spot and sow small batches.\n\nMint\nMint grows vigorously once established. Give it its own pot, bright light and consistent moisture. Seeds can take patience; follow the packet guidance.\n\nHarvest gently\nTake a few leaves at a time and leave enough growth for the plant to recover. Never remove all the foliage at once.",
  },
  {
    id: "mistakes-guide",
    slug: "common-indoor-gardening-mistakes",
    title: "Small changes. Happier plants.",
    excerpt: "The common growing missteps, and the simple habits that help.",
    image: media.seed,
    published: true,
    created_at: base.created_at,
    body: "Most growing problems begin with a mismatch between the plant and its environment. Observation is your best tool.\n\nToo much water\nWet roots need air as well as water. Check moisture and drainage before watering again.\n\nToo little light\nLong, leaning stems can indicate insufficient light. Move gradually to a brighter position and rotate containers.\n\nSowing too densely\nOvercrowded seedlings compete for light and airflow. Follow the packet spacing and thin when needed.\n\nExpecting instant results\nGermination and growth depend on temperature, light and seed variety. Keep notes, change one thing at a time, and give yourself room to learn.",
  },
];
// The store always uses INR integer paise. Avoid repeatedly loading browser ICU data during hydration.
export function money(paise: number) {
  const amount = Math.abs(Math.round(paise));
  const digits = String(Math.floor(amount / 100));
  const grouped =
    digits.length > 3
      ? digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") +
        "," +
        digits.slice(-3)
      : digits;
  const fraction = amount % 100;
  return `${paise < 0 ? "-" : ""}₹${grouped}${fraction ? "." + String(fraction).padStart(2, "0").replace(/0$/, "") : ""}`;
}
export const shippingFor = (subtotal: number) =>
  subtotal >= 149900 ? 0 : 7900;
export const announcement =
  "A little green goes a long way. Start your growing journey.";
