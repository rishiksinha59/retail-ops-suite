import type { Db } from 'mongodb';
import { getCollections } from '../src/lib/db/collections';
import type {
  InventoryDoc,
  ProductDoc,
  StockMovementDoc,
} from '../src/types/domain';
import { SEED_USERS, SEED_WAREHOUSES } from './seed-data';

export const PRODUCTS_PER_COMPANY = 250;

const MERIDIAN_CATEGORIES = [
  { name: 'Audio', prefix: 'AUD', base: 2400, nouns: ['Earbuds', 'Soundbar', 'Speaker', 'DAC Amp', 'Headset'] },
  { name: 'Computing', prefix: 'CMP', base: 8500, nouns: ['Monitor', 'Dock', 'Keyboard', 'Mouse', 'Webcam'] },
  { name: 'Power', prefix: 'PWR', base: 1450, nouns: ['GaN Charger', 'Power Bank', 'Surge Bar', 'UPS Mini', 'Cable Kit'] },
  { name: 'Smart Home', prefix: 'SMH', base: 3200, nouns: ['Bridge Hub', 'Dimmer Switch', 'Light Strip', 'Smart Lock', 'Air Sensor'] },
  { name: 'Networking', prefix: 'NET', base: 4600, nouns: ['Wi-Fi Mesh', 'PoE Switch', 'Access Point', 'Router', 'Patch Panel'] },
];

const NORTHSTAR_CATEGORIES = [
  { name: 'Tableware', prefix: 'TBL', base: 1200, nouns: ['Dinner Set', 'Serving Bowl', 'Platter', 'Carafe', 'Teacup Set'] },
  { name: 'Kitchen', prefix: 'KTC', base: 2200, nouns: ['Dutch Oven', 'Chef Knife', 'Skillet', 'Kettle', 'Mortar Set'] },
  { name: 'Lighting', prefix: 'LGT', base: 3800, nouns: ['Table Lamp', 'Pendant', 'Sconce', 'Floor Lamp', 'Lantern'] },
  { name: 'Textiles', prefix: 'TXT', base: 1600, nouns: ['Linen Throw', 'Runner', 'Napkin Set', 'Cushion', 'Bath Towel'] },
  { name: 'Storage', prefix: 'STR', base: 1900, nouns: ['Canister Set', 'Tray', 'Woven Basket', 'Spice Rack', 'Bread Box'] },
];

const ADJECTIVES = [
  'Series A',
  'Pro',
  'Studio',
  'Compact',
  'Essential',
  'Precision',
  'Matte',
  'Edition II',
  'Core',
  'Flagship',
];

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export async function seedInventory(db: Db): Promise<{
  products: number;
  inventoryRows: number;
  movements: number;
}> {
  const cols = getCollections(db);
  const existingProducts = await cols.products.countDocuments();
  if (existingProducts >= PRODUCTS_PER_COMPANY * 2) {
    return { products: existingProducts, inventoryRows: 0, movements: 0 };
  }

  const now = new Date();
  const configs = [
    {
      tenantId: 'cmp_meridian',
      skuTag: 'MER',
      categories: MERIDIAN_CATEGORIES,
      seed: 101,
    },
    {
      tenantId: 'cmp_northstar',
      skuTag: 'NOR',
      categories: NORTHSTAR_CATEGORIES,
      seed: 202,
    },
  ];

  let totalProducts = 0;
  let totalInv = 0;
  let totalMovements = 0;

  for (const cfg of configs) {
    const existingForTenant = await cols.products.countDocuments({
      tenantId: cfg.tenantId,
    });
    if (existingForTenant >= PRODUCTS_PER_COMPANY) {
      totalProducts += existingForTenant;
      continue;
    }

    const rand = seededRandom(cfg.seed);
    const tenantWarehouses = SEED_WAREHOUSES.filter(
      (w) => w.tenantId === cfg.tenantId
    );
    const admin = SEED_USERS.find(
      (u) => u.tenantId === cfg.tenantId && u.role === 'ADMIN'
    )!;

    const productOps: ProductDoc[] = [];
    const invOps: InventoryDoc[] = [];
    const movOps: StockMovementDoc[] = [];

    for (let i = 1; i <= PRODUCTS_PER_COMPANY; i++) {
      const cat = cfg.categories[(i - 1) % cfg.categories.length]!;
      const noun = cat.nouns[Math.floor((i - 1) / cfg.categories.length) % cat.nouns.length]!;
      const adj = ADJECTIVES[i % ADJECTIVES.length]!;
      const productId = `prd_${cfg.skuTag.toLowerCase()}_${String(i).padStart(4, '0')}`;
      const sku = `${cfg.skuTag}-${cat.prefix}-${String(i).padStart(4, '0')}`;
      const priceFactor = 0.65 + rand() * 2.1;
      const unitPrice = Math.round((cat.base * priceFactor) / 50) * 50;
      const reorderLevel = 15 + Math.floor(rand() * 35);
      const createdAt = new Date(
        now.getTime() - Math.floor(rand() * 120) * 86_400_000
      );

      productOps.push({
        _id: productId,
        tenantId: cfg.tenantId,
        sku,
        name: `${adj} ${noun} ${100 + i}`,
        description: `Wholesale ${cat.name.toLowerCase()} SKU supplied in retail-ready packaging.`,
        category: cat.name,
        unitPrice,
        reorderLevel,
        unit: cat.name === 'Textiles' ? 'set' : 'pcs',
        isActive: true,
        createdAt,
        updatedAt: createdAt,
      });

      // Deterministic distribution: ~6% out of stock, ~14% low stock, ~80% healthy
      const bucket = i % 50;
      const isOut = bucket === 0 || bucket === 17 || bucket === 39;
      const isLow = !isOut && bucket % 7 === 0;

      for (let wIdx = 0; wIdx < tenantWarehouses.length; wIdx++) {
        const wh = tenantWarehouses[wIdx]!;
        let onHand = 0;
        if (isOut) {
          onHand = 0;
        } else if (isLow) {
          onHand = Math.max(
            2,
            Math.floor((reorderLevel * (0.25 + rand() * 0.45)) / tenantWarehouses.length)
          );
        } else {
          onHand = 40 + Math.floor(rand() * 180) + (wIdx === 0 ? 25 : 0);
        }

        const invId = `inv_${productId}_${wh.code.toLowerCase().replaceAll('-', '')}`;
        invOps.push({
          _id: invId,
          tenantId: cfg.tenantId,
          productId,
          warehouseId: wh._id,
          onHand,
          reserved: 0,
          updatedAt: createdAt,
        });

        if (onHand > 0) {
          movOps.push({
            _id: `mov_init_${invId}`,
            tenantId: cfg.tenantId,
            productId,
            warehouseId: wh._id,
            movementType: 'INITIAL',
            quantityDelta: onHand,
            reservedDelta: 0,
            onHandAfter: onHand,
            reservedAfter: 0,
            reason: 'Initial opening warehouse stock',
            performedBy: admin._id,
            performedByName: admin.name,
            createdAt,
          });
        }
      }
    }

    await cols.products.bulkWrite(
      productOps.map((doc) => ({
        updateOne: {
          filter: { _id: doc._id },
          update: { $setOnInsert: doc },
          upsert: true,
        },
      })),
      { ordered: false }
    );
    await cols.inventory.bulkWrite(
      invOps.map((doc) => ({
        updateOne: {
          filter: { _id: doc._id },
          update: { $setOnInsert: doc },
          upsert: true,
        },
      })),
      { ordered: false }
    );
    if (movOps.length > 0) {
      await cols.stockMovements.bulkWrite(
        movOps.map((doc) => ({
          updateOne: {
            filter: { _id: doc._id },
            update: { $setOnInsert: doc },
            upsert: true,
          },
        })),
        { ordered: false }
      );
    }

    totalProducts += productOps.length;
    totalInv += invOps.length;
    totalMovements += movOps.length;
  }

  return {
    products: totalProducts,
    inventoryRows: totalInv,
    movements: totalMovements,
  };
}
