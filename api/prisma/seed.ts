import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import type { Prisma } from "../src/generated/prisma/client";
import { PrismaClient, ProductCategory } from "../src/generated/prisma/client";
import { Pool } from "pg";

import {
  COLOR_SEED,
  IMAGE_POOL_UNIQUE,
  SIZE_SEED,
} from "./seed-data";

function getDatabaseUrl(): string {
  const direct = process.env.DATABASE_URL?.trim();
  if (direct) {
    return direct;
  }

  const user = encodeURIComponent(process.env.PG_DATABASE_USER ?? "postgres");
  const password = encodeURIComponent(
    process.env.PG_DATABASE_PASSWORD ?? "postgres",
  );
  const host = process.env.PG_DATABASE_HOST ?? "localhost";
  const port = process.env.PG_DATABASE_PORT ?? "5432";
  const database = encodeURIComponent(
    process.env.PG_DATABASE_NAME ?? "postgres",
  );

  return `postgresql://${user}:${password}@${host}:${port}/${database}`;
}

const PER_CATEGORY = 500;

const pool = new Pool({ connectionString: getDatabaseUrl() });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

type RemoteProduct = {
  title: string;
  description?: string;
  price: number;
  category: ProductCategory;
  image: string;
};

function pick<T>(items: readonly T[], i: number): T {
  return items[i % items.length]!;
}

function productImages(
  category: ProductCategory,
  indexWithinCategory: number,
): { imageUrl: string; productImage: string } {
  const poolUrls = IMAGE_POOL_UNIQUE[category];
  const u = poolUrls[indexWithinCategory % poolUrls.length]!;
  return { imageUrl: u, productImage: u };
}

function rowDescription(
  category: ProductCategory,
  name: string,
  colorLabel: string,
  sizeLabel: string,
): string {
  const c = colorLabel;
  const s = sizeLabel;
  switch (category) {
    case ProductCategory.CLOTHING:
      return `${name} in ${c}, size ${s}. Easy to layer and wear on repeat — soft hand-feel with a clean silhouette.`;
    case ProductCategory.ACCESSORIES:
      return `${name}, ${c} (${s}). Finishing touch for casual and dressy looks; built for daily carry and long wear.`;
    case ProductCategory.FOOTWEAR:
      return `${name} — ${c} colorway, size ${s}. Cushioned step and durable outsole suited to city days and light activity.`;
    case ProductCategory.GROOMING:
      return `${name}. ${c} variant, ${s}. Formulated for a fresh routine; patch-test if you have sensitive skin (demo copy).`;
    case ProductCategory.MAKEUP:
      return `${name} in ${c} (${s}). Blendable payoff for buildable looks — store away from direct heat and sunlight.`;
  }
}

const CLOTHING_ADJ = [
  "Urban",
  "Classic",
  "Minimal",
  "Premium",
  "Essential",
  "Signature",
  "Studio",
  "Soft",
  "Tailored",
  "Relaxed",
  "Slim",
  "Oversized",
  "Heritage",
  "Modern",
  "Vintage",
] as const;

const CLOTHING_NOUN = [
  "Tee",
  "Polo",
  "Hoodie",
  "Sweater",
  "Cardigan",
  "Blazer",
  "Chinos",
  "Jeans",
  "Joggers",
  "Shirt",
  "Tank",
  "Parka",
  "Bomber",
  "Trench",
  "Midi dress",
  "Maxi skirt",
  "Shorts",
  "Leggings",
  "Kurta",
  "Anarkali",
] as const;

const CLOTHING_COLOR = [
  "Black",
  "White",
  "Navy",
  "Olive",
  "Sand",
  "Cream",
  "Charcoal",
  "Burgundy",
  "Sage",
  "Dusty rose",
  "Indigo",
  "Camel",
] as const;

const CLOTHING_SIZE = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "28",
  "30",
  "32",
  "34",
  "36",
  "38",
] as const;

const ACC_ADJ = [
  "Everyday",
  "Statement",
  "Minimal",
  "Travel",
  "Evening",
  "Summer",
  "Winter",
  "Heritage",
] as const;

const ACC_NOUN = [
  "Crossbody",
  "Tote",
  "Clutch",
  "Belt bag",
  "Wallet",
  "Scarf",
  "Beanie",
  "Cap",
  "Sunglasses",
  "Bracelet",
  "Necklace",
  "Earrings",
  "Ring set",
  "Watch strap",
  "Keychain",
] as const;

const ACC_COLOR = [
  "Black",
  "Tan",
  "Cognac",
  "Gunmetal",
  "Gold",
  "Silver",
  "Ivory",
  "Navy",
] as const;

const ACC_SIZE = [
  "One size",
  "S",
  "M",
  "L",
  "40mm",
  "Medium",
  "Large",
  "Mini",
  "Classic",
] as const;

const SHOE_ADJ = [
  "Street",
  "Court",
  "Trail",
  "Classic",
  "Sport",
  "Minimal",
  "Heritage",
  "Lite",
  "Comfort",
  "Flex",
  "Grip",
  "Urban",
  "Metro",
  "Vintage",
  "Eco",
  "Retro",
  "Hybrid",
  "Active",
  "Dress",
  "Casual",
] as const;

const SHOE_NOUN = [
  "Sneakers",
  "Slip-ons",
  "Loafers",
  "Oxfords",
  "Sandals",
  "Slides",
  "Boots",
  "Trail shoes",
  "Training shoes",
  "Running kicks",
  "High-tops",
  "Espadrilles",
  "Mary Janes",
  "Moccasins",
  "Cleats-lite",
  "Derbies",
  "Monk straps",
  "Chelsea boots",
  "Ankle boots",
  "Basketball mids",
  "Court lows",
  "Chunky soles",
] as const;

const SHOE_COLOR = [
  "White",
  "Black",
  "Navy",
  "Taupe",
  "Olive",
  "Cream",
  "Red / white",
  "Carbon",
  "Pastel pack",
] as const;

const SHOE_SIZE = [
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "UK 6",
  "UK 7",
  "UK 8",
  "UK 9",
  "UK 10",
  "EU 39",
  "EU 41",
  "EU 43",
  "EU 45",
];

const GROOM_ADJ = [
  "Daily",
  "Sensitive",
  "Hydrating",
  "Mattifying",
  "Fresh",
  "Deep clean",
  "Cooling",
  "Repair",
  "Night",
  "SPF blend",
  "Clay",
  "Foaming",
] as const;

const GROOM_NOUN = [
  "Face wash",
  "Cleansing balm",
  "Toner mist",
  "Serum concentrate",
  "Moisturizer",
  "Sunscreen lotion",
  "Beard oil",
  "Aftershave balm",
  "Body wash",
  "Shampoo refill",
  "Conditioning mask",
  "Lip balm",
  "Eye gel",
  "Exfoliator",
  "Clay mask packet",
  "Hand cream",
] as const;

const GROOM_COLOR = [
  "Clear",
  "Mint",
  "Ocean",
  "Citrus",
  "Charcoal",
  "Pearl",
  "Botanical green",
  "Aloe",
  "Vitamin-C orange",
  "Unscented",
] as const;

const GROOM_SIZE = [
  "50ml",
  "75ml",
  "100ml",
  "125ml",
  "150ml",
  "30ml",
  "200ml",
  "Travel 30ml",
  "Twin pack",
] as const;

const MAKE_ADJ = [
  "Velvet",
  "Long-wear",
  "Luminous",
  "Matte",
  "HD",
  "Soft-focus",
  "Waterproof",
  "Buildable",
  "Sheer",
  "Full cover",
  "Nude",
  "Party",
] as const;

const MAKE_NOUN = [
  "Lipstick",
  "Liquid lip",
  "Lip liner kit",
  "Blush trio",
  "Highlighter bar",
  "Bronzer duo",
  "Eyeshadow palette",
  "Eyeliner pen",
  "Mascara",
  "Brow pomade",
  "Setting spray",
  "Primer SPF",
  "Concealer stick",
  "Compact powder",
  "Makeup remover",
  "Brush set",
  "Contour stick",
  "Glitter topper",
  "Face palette",
  "Color corrector wheel",
  "Eyebrow gel",
  "Lip tint",
  "Cheek tint",
  "Glow drops",
  "BB cream tube",
  "Tinted moisturizer",
] as const;

const MAKE_COLOR = [
  "Pink nude",
  "Berry",
  "Coral reef",
  "Rosewood",
  "Champagne",
  "Honey glow",
  "Smoky quartz",
  "Classic red",
  "Mauve",
  "Pearl ivory",
  "Ebony duo",
  "Sunset shimmer",
  "Taupe beige",
  "Cool undertone kit",
  "Warm undertone kit",
  "Translucent",
] as const;

const MAKE_SIZE = [
  "3g",
  "4g",
  "6g",
  "8g",
  "10g",
  "12g",
  "15ml",
  "20ml",
  "30ml",
  "40ml",
  "12 shades",
  "9-pan",
  "Set of 3",
  "Set of 5",
  "Full size",
  "Mini duo",
] as const;

function priceInr(category: ProductCategory, i: number): number {
  const spreads: Record<ProductCategory, { min: number; span: number }> = {
    [ProductCategory.CLOTHING]: { min: 499, span: 8500 },
    [ProductCategory.ACCESSORIES]: { min: 299, span: 12500 },
    [ProductCategory.FOOTWEAR]: { min: 899, span: 14000 },
    [ProductCategory.GROOMING]: { min: 99, span: 3200 },
    [ProductCategory.MAKEUP]: { min: 149, span: 4800 },
  };

  const { min, span } = spreads[category];
  const mix = ((i + 3) * 7919 + i * 31 * 17 + category.length * 1000) >>> 0;

  return min + (mix % span);
}

function requireFk<T>(
  map: Map<string, T>,
  key: string,
  kind: string,
): T {
  const v = map.get(key);
  if (v === undefined) {
    throw new Error(`${kind} not found for "${key}". Sync COLOR_SEED / SIZE_SEED.`);
  }
  return v;
}

function clothingRow(
  i: number,
  colorIds: Map<string, string>,
  sizeIds: Map<string, string>,
): Prisma.ProductCreateManyInput {
  const colorLabel = pick(CLOTHING_COLOR, i * 5);
  const sizeLabel = pick(CLOTHING_SIZE, i * 7);
  const name = `${pick(CLOTHING_ADJ, i)} ${pick(CLOTHING_NOUN, i * 3)} ${i + 1}`;

  return {
    name,
    description: rowDescription(ProductCategory.CLOTHING, name, colorLabel, sizeLabel),
    category: ProductCategory.CLOTHING,
    price: priceInr(ProductCategory.CLOTHING, i),
    colorId: requireFk(colorIds, colorLabel, "color"),
    sizeId: requireFk(sizeIds, sizeLabel, "size"),
    ...productImages(ProductCategory.CLOTHING, i),
  };
}

function accessoriesRow(
  i: number,
  colorIds: Map<string, string>,
  sizeIds: Map<string, string>,
): Prisma.ProductCreateManyInput {
  const colorLabel = pick(ACC_COLOR, i * 3);
  const sizeLabel = pick(ACC_SIZE, i * 5);
  const name = `${pick(ACC_ADJ, i)} ${pick(ACC_NOUN, i * 4)} ${i + 1}`;

  return {
    name,
    description: rowDescription(ProductCategory.ACCESSORIES, name, colorLabel, sizeLabel),
    category: ProductCategory.ACCESSORIES,
    price: priceInr(ProductCategory.ACCESSORIES, i),
    colorId: requireFk(colorIds, colorLabel, "color"),
    sizeId: requireFk(sizeIds, sizeLabel, "size"),
    ...productImages(ProductCategory.ACCESSORIES, i),
  };
}

function footwearRow(
  i: number,
  colorIds: Map<string, string>,
  sizeIds: Map<string, string>,
): Prisma.ProductCreateManyInput {
  const colorLabel = pick(SHOE_COLOR, i * 4);
  const sizeLabel = pick(SHOE_SIZE, i);
  const name = `${pick(SHOE_ADJ, i)} ${pick(SHOE_NOUN, i * 2)} ${i + 1}`;

  return {
    name,
    description: rowDescription(ProductCategory.FOOTWEAR, name, colorLabel, sizeLabel),
    category: ProductCategory.FOOTWEAR,
    price: priceInr(ProductCategory.FOOTWEAR, i),
    colorId: requireFk(colorIds, colorLabel, "color"),
    sizeId: requireFk(sizeIds, sizeLabel, "size"),
    ...productImages(ProductCategory.FOOTWEAR, i),
  };
}

function groomingRow(
  i: number,
  colorIds: Map<string, string>,
  sizeIds: Map<string, string>,
): Prisma.ProductCreateManyInput {
  const colorLabel = pick(GROOM_COLOR, i * 6);
  const sizeLabel = pick(GROOM_SIZE, i * 7);
  const name = `${pick(GROOM_ADJ, i)} ${pick(GROOM_NOUN, i * 3)} ${i + 1}`;

  return {
    name,
    description: rowDescription(ProductCategory.GROOMING, name, colorLabel, sizeLabel),
    category: ProductCategory.GROOMING,
    price: priceInr(ProductCategory.GROOMING, i),
    colorId: requireFk(colorIds, colorLabel, "color"),
    sizeId: requireFk(sizeIds, sizeLabel, "size"),
    ...productImages(ProductCategory.GROOMING, i),
  };
}

function makeupRow(
  i: number,
  colorIds: Map<string, string>,
  sizeIds: Map<string, string>,
): Prisma.ProductCreateManyInput {
  const colorLabel = pick(MAKE_COLOR, i * 2);
  const sizeLabel = pick(MAKE_SIZE, i * 11);
  const name = `${pick(MAKE_ADJ, i)} ${pick(MAKE_NOUN, i * 5)} ${i + 1}`;

  return {
    name,
    description: rowDescription(ProductCategory.MAKEUP, name, colorLabel, sizeLabel),
    category: ProductCategory.MAKEUP,
    price: priceInr(ProductCategory.MAKEUP, i),
    colorId: requireFk(colorIds, colorLabel, "color"),
    sizeId: requireFk(sizeIds, sizeLabel, "size"),
    ...productImages(ProductCategory.MAKEUP, i),
  };
}

async function chunkedCreate(rows: Prisma.ProductCreateManyInput[]) {
  const CHUNK = 250;

  for (let i = 0; i < rows.length; i += CHUNK) {
    await prisma.product.createMany({
      data: rows.slice(i, i + CHUNK),
    });
  }
}

async function fetchRemoteCatalogRows(
  colorIds: Map<string, string>,
  sizeIds: Map<string, string>,
): Promise<Prisma.ProductCreateManyInput[]> {
  const byCategory: Record<ProductCategory, string[]> = {
    [ProductCategory.CLOTHING]: ["mens-shirts", "womens-dresses", "tops"],
    [ProductCategory.ACCESSORIES]: [
      "womens-bags",
      "womens-jewellery",
      "sunglasses",
      "mens-watches",
    ],
    [ProductCategory.FOOTWEAR]: ["mens-shoes", "womens-shoes"],
    [ProductCategory.GROOMING]: ["fragrances", "skin-care"],
    [ProductCategory.MAKEUP]: ["beauty"],
  };

  const products: RemoteProduct[] = [];

  for (const [category, remoteCategories] of Object.entries(byCategory) as [
    ProductCategory,
    string[],
  ][]) {
    for (const c of remoteCategories) {
      const res = await fetch(
        `https://dummyjson.com/products/category/${encodeURIComponent(c)}?limit=100`,
      );
      if (!res.ok) {
        continue;
      }

      const body = (await res.json()) as {
        products?: Array<{
          title?: string;
          description?: string;
          price?: number;
          thumbnail?: string;
          images?: string[];
        }>;
      };

      for (const p of body.products ?? []) {
        const image = p.thumbnail ?? p.images?.[0];
        const title = p.title?.trim();
        if (!image || !title) {
          continue;
        }
        products.push({
          title,
          description: p.description?.trim(),
          price: Math.max(99, Math.round((p.price ?? 25) * 85)),
          category,
          image,
        });
      }
    }
  }

  if (products.length === 0) {
    throw new Error("No remote products fetched");
  }

  const colorValues = [...colorIds.keys()];
  const sizeValues = [...sizeIds.keys()];
  const rows: Prisma.ProductCreateManyInput[] = [];

  products.forEach((p, i) => {
    const colorLabel = pick(colorValues, i * 3);
    const sizeLabel = pick(sizeValues, i * 5);
    rows.push({
      name: p.title,
      description:
        p.description && p.description.length > 8
          ? p.description
          : rowDescription(p.category, p.title, colorLabel, sizeLabel),
      category: p.category,
      price: p.price,
      colorId: requireFk(colorIds, colorLabel, "color"),
      sizeId: requireFk(sizeIds, sizeLabel, "size"),
      imageUrl: p.image,
      productImage: p.image,
    });
  });

  return rows;
}

async function main() {
  console.log("Seeding colors/sizes + product catalog. Cart lines will be cleared.");

  await prisma.cartItem.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.color.deleteMany({});
  await prisma.size.deleteMany({});

  await prisma.color.createMany({
    data: COLOR_SEED.map((c) => ({
      name: c.name,
      hexCode: c.hex,
      sortOrder: c.sortOrder,
    })),
  });

  await prisma.size.createMany({
    data: SIZE_SEED.map((s) => ({
      label: s.label,
      sortOrder: s.sortOrder,
    })),
  });

  const allColors = await prisma.color.findMany({
    select: { id: true, name: true },
  });
  const allSizes = await prisma.size.findMany({
    select: { id: true, label: true },
  });

  const colorIds = new Map(allColors.map((c) => [c.name, c.id]));
  const sizeIds = new Map(allSizes.map((s) => [s.label, s.id]));

  let rows: Prisma.ProductCreateManyInput[];
  try {
    rows = await fetchRemoteCatalogRows(colorIds, sizeIds);
    console.log(`Fetched ${rows.length} product rows from remote catalog.`);
  } catch (err) {
    console.warn("Remote catalog fetch failed, using local generator fallback.");
    void err;
    rows = [];

    for (let i = 0; i < PER_CATEGORY; i += 1) {
      rows.push(clothingRow(i, colorIds, sizeIds));
    }

    for (let i = 0; i < PER_CATEGORY; i += 1) {
      rows.push(accessoriesRow(i, colorIds, sizeIds));
    }

    for (let i = 0; i < PER_CATEGORY; i += 1) {
      rows.push(footwearRow(i, colorIds, sizeIds));
    }

    for (let i = 0; i < PER_CATEGORY; i += 1) {
      rows.push(groomingRow(i, colorIds, sizeIds));
    }

    for (let i = 0; i < PER_CATEGORY; i += 1) {
      rows.push(makeupRow(i, colorIds, sizeIds));
    }
  }

  await chunkedCreate(rows);

  const total = await prisma.product.count();
  console.log(`Done. products.count = ${total}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
    process.exit(0);
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
