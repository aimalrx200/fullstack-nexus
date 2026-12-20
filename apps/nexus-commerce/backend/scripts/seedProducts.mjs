// apps/nexus-commerce/backend/scripts/seedProducts.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { Product, Variant, InventoryHold } from "../src/models/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, "..");

// Load .env.production.local first, falling back to .env
const prodEnvPath = path.join(backendRoot, ".env.production.local");
const defaultEnvPath = path.join(backendRoot, ".env");

if (fs.existsSync(prodEnvPath)) {
  dotenv.config({ path: prodEnvPath, override: true });
  console.log("Loaded environment from .env.production.local");
} else if (fs.existsSync(defaultEnvPath)) {
  dotenv.config({ path: defaultEnvPath, override: true });
  console.log("Loaded environment from .env");
} else {
  console.error("No .env.production.local or .env file found.");
  process.exit(1);
}

const MOCK_CATALOG = [
  {
    title: "Titanium Pulse ANC Headphones",
    slug: "titanium-pulse-anc-headphones",
    description:
      "Studio-grade wireless over-ear headphones engineered with 40mm beryllium drivers, adaptive hybrid active noise cancellation (-45dB), spatial audio tracking, and 48-hour battery life with USB-C fast charging.",
    category: "Audio",
    tags: ["headphones", "anc", "wireless", "titanium", "studio-audio"],
    basePriceUSD: 279,
    basePricePKR: 78000,
    rating: 4.9,
    reviewCount: 42,
    isFeatured: true,
    images: [
      {
        url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&q=80",
        alt: "Titanium Pulse ANC Headphones side profile",
        isPrimary: true,
      },
      {
        url: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=1200&q=80",
        alt: "Titanium Pulse ANC Headphones acoustic detail",
        isPrimary: false,
      },
    ],
    video: {
      url: "https://res.cloudinary.com/demo/video/upload/elephants.mp4",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&q=80",
    },
    variants: [
      {
        sku: "TP-ANC-BLK-01",
        title: "Obsidian Black",
        attributes: { color: "Black", material: "Anodized Titanium" },
        stock: 34,
      },
      {
        sku: "TP-ANC-SLV-02",
        title: "Titanium Silver",
        attributes: { color: "Silver", material: "Brushed Titanium" },
        stock: 22,
      },
      {
        sku: "TP-ANC-NVY-03",
        title: "Midnight Navy",
        attributes: { color: "Navy", material: "Anodized Titanium" },
        stock: 18,
      },
    ],
  },
  {
    title: "Apex Chrono Smartwatch",
    slug: "apex-chrono-smartwatch",
    description:
      "Aerospace-grade titanium smartwatch featuring a sapphire crystal LTPO OLED display, dual-frequency GPS, continuous ECG & HRV biometrics, and 100m water resistance.",
    category: "Electronics",
    tags: ["smartwatch", "wearable", "titanium", "fitness", "oled"],
    basePriceUSD: 299,
    basePricePKR: 83500,
    rating: 4.8,
    reviewCount: 31,
    isFeatured: true,
    images: [
      {
        url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200&q=80",
        alt: "Apex Chrono Smartwatch front dial",
        isPrimary: true,
      },
      {
        url: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=1200&q=80",
        alt: "Apex Chrono Smartwatch on wrist",
        isPrimary: false,
      },
    ],
    video: {
      url: "https://res.cloudinary.com/demo/video/upload/ski_jump.mp4",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200&q=80",
    },
    variants: [
      {
        sku: "AC-SW-GRP-01",
        title: "Graphite Titanium / 45mm",
        attributes: { color: "Graphite", size: "45mm", material: "Titanium" },
        stock: 28,
      },
      {
        sku: "AC-SW-ORN-02",
        title: "Alpine Orange / 45mm",
        attributes: { color: "Orange", size: "45mm", material: "Fluoroelastomer" },
        stock: 19,
      },
      {
        sku: "AC-SW-STL-03",
        title: "Starlight / 41mm",
        attributes: { color: "Starlight", size: "41mm", material: "Titanium" },
        stock: 25,
      },
    ],
  },
  {
    title: "Mechanical Apex 75% Keyboard",
    slug: "mechanical-apex-75-keyboard",
    description:
      "CNC-machined aluminum wireless mechanical keyboard with gasket-mount acoustics, hot-swappable PCB, QMK/VIA programmability, and tri-mode 2.4GHz / Bluetooth 5.3 connectivity.",
    category: "Workspace",
    tags: ["keyboard", "mechanical", "workspace", "aluminum", "wireless"],
    basePriceUSD: 199,
    basePricePKR: 55500,
    rating: 4.9,
    reviewCount: 27,
    isFeatured: true,
    images: [
      {
        url: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=1200&q=80",
        alt: "Mechanical Apex 75% Keyboard top view",
        isPrimary: true,
      },
      {
        url: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=1200&q=80",
        alt: "Mechanical Apex 75% Keyboard keycap closeup",
        isPrimary: false,
      },
    ],
    variants: [
      {
        sku: "MA-KB-BLK-01",
        title: "Carbon Black / Tactile",
        attributes: { color: "Black", size: "75%", material: "CNC Aluminum" },
        stock: 30,
      },
      {
        sku: "MA-KB-WHT-02",
        title: "Shell White / Linear",
        attributes: { color: "White", size: "75%", material: "CNC Aluminum" },
        stock: 24,
      },
    ],
  },
  {
    title: "Nomad Minimalist Tech Backpack",
    slug: "nomad-minimalist-tech-backpack",
    description:
      "Weatherproof 1680D ballistic nylon everyday carry pack featuring a suspended 16-inch laptop vault, magnetic Fidlock sternum strap, and modular cable organizer.",
    category: "Lifestyle",
    tags: ["backpack", "edc", "travel", "waterproof", "minimalist"],
    basePriceUSD: 149,
    basePricePKR: 41500,
    rating: 4.7,
    reviewCount: 19,
    isFeatured: false,
    images: [
      {
        url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=1200&q=80",
        alt: "Nomad Minimalist Tech Backpack",
        isPrimary: true,
      },
    ],
    variants: [
      {
        sku: "NM-BP-SLT-01",
        title: "Matte Slate / 24L",
        attributes: { color: "Slate", size: "24L", material: "Ballistic Nylon" },
        stock: 40,
      },
      {
        sku: "NM-BP-BLK-02",
        title: "Jet Black / 28L",
        attributes: { color: "Black", size: "28L", material: "Ballistic Nylon" },
        stock: 26,
      },
    ],
  },
  {
    title: "MagSafe 3-in-1 Power Dock",
    slug: "magsafe-3-in-1-power-dock",
    description:
      "Qi2-certified 15W magnetic wireless charging station crafted from solid zinc alloy and vegan leather. Simultaneously powers phone, watch, and earbuds from a single USB-C cable.",
    category: "Electronics",
    tags: ["charger", "magsafe", "qi2", "dock", "desk"],
    basePriceUSD: 119,
    basePricePKR: 33200,
    rating: 4.8,
    reviewCount: 22,
    isFeatured: false,
    images: [
      {
        url: "https://images.unsplash.com/photo-1586816879360-004f5b0c51e5?w=1200&q=80",
        alt: "MagSafe 3-in-1 Power Dock",
        isPrimary: true,
      },
    ],
    variants: [
      {
        sku: "MS-DK-GRY-01",
        title: "Space Gray Aluminum",
        attributes: { color: "Space Gray", material: "Zinc Alloy" },
        stock: 45,
      },
      {
        sku: "MS-DK-SLV-02",
        title: "Anodized Silver",
        attributes: { color: "Silver", material: "Zinc Alloy" },
        stock: 32,
      },
    ],
  },
  {
    title: "AeroLite Wireless Gaming Mouse",
    slug: "aerolite-wireless-gaming-mouse",
    description:
      "Ultralight 49g magnesium-shell wireless mouse with PAW3950 30K optical sensor, 8000Hz polling rate dongle, and optical microswitches rated for 90M clicks.",
    category: "Workspace",
    tags: ["mouse", "wireless", "gaming", "ultralight", "8k-polling"],
    basePriceUSD: 89,
    basePricePKR: 24800,
    rating: 4.8,
    reviewCount: 36,
    isFeatured: false,
    images: [
      {
        url: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=1200&q=80",
        alt: "AeroLite Wireless Gaming Mouse",
        isPrimary: true,
      },
    ],
    variants: [
      {
        sku: "AL-MS-BLK-01",
        title: "Stealth Black",
        attributes: { color: "Black", material: "Magnesium Alloy" },
        stock: 38,
      },
      {
        sku: "AL-MS-WHT-02",
        title: "Glacier White",
        attributes: { color: "White", material: "Magnesium Alloy" },
        stock: 29,
      },
    ],
  },
  {
    title: "Ember Ceramic Smart Mug",
    slug: "ember-ceramic-smart-mug",
    description:
      "Temperature-controlled ceramic desk mug that maintains your coffee or tea at your exact preferred degree (50°C–62.5°C) for up to 90 minutes on battery or all day on its charging coaster.",
    category: "Lifestyle",
    tags: ["mug", "smart-home", "ceramic", "coffee", "desk"],
    basePriceUSD: 129,
    basePricePKR: 36000,
    rating: 4.6,
    reviewCount: 15,
    isFeatured: false,
    images: [
      {
        url: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=1200&q=80",
        alt: "Ember Ceramic Smart Mug",
        isPrimary: true,
      },
    ],
    variants: [
      {
        sku: "EC-MG-BLK-01",
        title: "Matte Black / 12oz",
        attributes: { color: "Black", size: "12oz", material: "Ceramic" },
        stock: 21,
      },
      {
        sku: "EC-MG-COP-02",
        title: "Warm Copper / 12oz",
        attributes: { color: "Copper", size: "12oz", material: "Ceramic" },
        stock: 16,
      },
    ],
  },
  {
    title: "StudioMonitor Asymmetric Light Bar",
    slug: "studiomonitor-asymmetric-light-bar",
    description:
      "Zero-glare asymmetric LED monitor light bar with wireless rotary dimmer puck, CRI 97+ true-color rendering, and stepless 2700K–6500K color temperature tuning.",
    category: "Workspace",
    tags: ["lighting", "monitor", "desk-setup", "cri-97", "led"],
    basePriceUSD: 79,
    basePricePKR: 22000,
    rating: 4.9,
    reviewCount: 24,
    isFeatured: false,
    images: [
      {
        url: "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=1200&q=80",
        alt: "StudioMonitor Asymmetric Light Bar on desk setup",
        isPrimary: true,
      },
    ],
    variants: [
      {
        sku: "SM-LB-ALY-01",
        title: "Brushed Alloy / 50cm",
        attributes: { color: "Silver", size: "50cm", material: "Aluminum" },
        stock: 35,
      },
      {
        sku: "SM-LB-BLK-02",
        title: "Matte Black / 50cm",
        attributes: { color: "Black", size: "50cm", material: "Aluminum" },
        stock: 42,
      },
    ],
  },
  {
    title: "Acoustic Reference Earbuds Pro",
    slug: "acoustic-reference-earbuds-pro",
    description:
      "True wireless in-ear monitors with dual planar-magnetic + dynamic drivers, LDAC lossless streaming, IPX5 sweat resistance, and pocket-sized wireless charging case.",
    category: "Audio",
    tags: ["earbuds", "tws", "ldac", "audio", "anc"],
    basePriceUSD: 159,
    basePricePKR: 44500,
    rating: 4.7,
    reviewCount: 29,
    isFeatured: false,
    images: [
      {
        url: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=1200&q=80",
        alt: "Acoustic Reference Earbuds Pro",
        isPrimary: true,
      },
    ],
    variants: [
      {
        sku: "AR-EB-CHR-01",
        title: "Satin Charcoal",
        attributes: { color: "Charcoal", material: "Polycarbonate" },
        stock: 48,
      },
      {
        sku: "AR-EB-WHT-02",
        title: "Pearl White",
        attributes: { color: "White", material: "Polycarbonate" },
        stock: 33,
      },
    ],
  },
];

async function seedProducts() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing in environment configuration.");
    process.exit(1);
  }

  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB successfully.\n");

    console.log("Clearing existing products, variants, and inventory holds...");
    const [deletedHolds, deletedVariants, deletedProducts] = await Promise.all([
      InventoryHold.deleteMany({}),
      Variant.deleteMany({}),
      Product.deleteMany({}),
    ]);
    console.log(
      `Cleared: ${deletedProducts.deletedCount} products, ${deletedVariants.deletedCount} variants, ${deletedHolds.deletedCount} inventory holds.\n`,
    );

    let totalProducts = 0;
    let totalVariants = 0;

    for (const item of MOCK_CATALOG) {
      const { variants, ...productData } = item;
      const product = await Product.create(productData);
      totalProducts += 1;

      const variantDocs = variants.map((v) => ({
        ...v,
        productId: product._id,
      }));
      const insertedVariants = await Variant.insertMany(variantDocs);
      totalVariants += insertedVariants.length;

      console.log(
        `[SEEDED] ${product.title} (${product.category}) — $${product.basePriceUSD} / Rs.${product.basePricePKR} | ${insertedVariants.length} variants${product.video?.url ? " | +Video" : ""}${product.isFeatured ? " | ★ Featured" : ""}`,
      );
    }

    console.log("\n==========================================");
    console.log(
      `Seed complete: ${totalProducts} products and ${totalVariants} variants inserted.`,
    );
    console.log("==========================================");
  } catch (error) {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

seedProducts();
