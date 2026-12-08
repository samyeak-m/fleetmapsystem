import type {
  Driver,
  PlatformSettings,
  PlatformUser,
  Category,
  Product,
  Supplier,
  Vehicle,
  Warehouse,
  Rate,
  RoadConditionReport,
  Order,
  Quotation,
} from "@/types";

/* Deterministic Kathmandu-valley development fixtures. NOT production data. */

export const categories: Category[] = [
  { id: "c1", name: "Cement", slug: "cement", kind: "material", productCount: 3, image: "/images/cement.jpg" },
  { id: "c2", name: "Aggregates & sand", slug: "aggregates-sand", kind: "material", productCount: 3, image: "/images/sand.jpg" },
  { id: "c3", name: "Reinforcement steel", slug: "reinforcement-steel", kind: "material", productCount: 2, image: "/images/rebar.jpg" },
  { id: "c4", name: "Bricks & blocks", slug: "bricks-blocks", kind: "material", productCount: 2, image: "/images/bricks.jpg" },
  { id: "c5", name: "Earth-moving machinery", slug: "earth-moving", kind: "machinery", productCount: 2, image: "/images/excavator.jpg" },
  { id: "c6", name: "Lifting & cranes", slug: "lifting-cranes", kind: "machinery", productCount: 1, image: "/images/cranes.jpg" },
];

export const suppliers: Supplier[] = [
  { id: "s1", name: "Himalaya Cement Depot", slug: "himalaya-cement-depot", district: "Bhaktapur", verified: true, rating: 4.6, categories: ["c1"], productCount: 3, image: "/images/cement.jpg", logo: "/images/suppliers/himalaya-cement-depot.svg", about: "Authorised cement distributor serving the Kathmandu valley since 2009." },
  { id: "s2", name: "Valley Aggregates", slug: "valley-aggregates", district: "Lalitpur", verified: true, rating: 4.3, categories: ["c2"], productCount: 3, image: "/images/sand.jpg", logo: "/images/suppliers/valley-aggregates.svg", about: "Crushed stone, sand and gravel from Lele and Chobhar quarries." },
  { id: "s3", name: "Everest Steel House", slug: "everest-steel-house", district: "Kathmandu", verified: true, rating: 4.7, categories: ["c3"], productCount: 2, image: "/images/rebar.jpg", logo: "/images/suppliers/everest-steel-house.svg", about: "TMT reinforcement bar stockist and fabricator." },
  { id: "s4", name: "Newa Brick Works", slug: "newa-brick-works", district: "Bhaktapur", verified: false, rating: 4.0, categories: ["c4"], productCount: 2, image: "/images/bricks.jpg", logo: "/images/suppliers/newa-brick-works.svg", about: "Traditional and machine-made bricks and hollow blocks." },
  { id: "s5", name: "Sagarmatha Equipment", slug: "sagarmatha-equipment", district: "Kathmandu", verified: true, rating: 4.5, categories: ["c5", "c6"], productCount: 3, image: "/images/excavator-site.jpg", logo: "/images/suppliers/sagarmatha-equipment.svg", about: "Sale and rental of earth-moving machinery and cranes." },
];

export const warehouses: Warehouse[] = [
  { id: "w1", name: "Himalaya Depot — Sano Thimi", district: "Bhaktapur", lat: 27.6766, lng: 85.3878, supplierId: "s1" },
  { id: "w2", name: "Valley Aggregates — Chobhar", district: "Kathmandu", lat: 27.6539, lng: 85.2903, supplierId: "s2" },
  { id: "w3", name: "Everest Steel — Balaju", district: "Kathmandu", lat: 27.7349, lng: 85.3015, supplierId: "s3" },
  { id: "w4", name: "Newa Brick — Thimi", district: "Bhaktapur", lat: 27.6823, lng: 85.3846, supplierId: "s4" },
  { id: "w5", name: "Sagarmatha Yard — Satdobato", district: "Lalitpur", lat: 27.6587, lng: 85.3247, supplierId: "s5" },
  { id: "w6", name: "Himalaya Depot — Hetauda", district: "Makwanpur", lat: 27.4287, lng: 85.0322, supplierId: "s1" },
  { id: "w7", name: "Valley Aggregates — Bharatpur", district: "Chitwan", lat: 27.6833, lng: 84.4333, supplierId: "s2" },
  { id: "w8", name: "Everest Steel — Birgunj", district: "Parsa", lat: 27.0104, lng: 84.877, supplierId: "s3" },
  { id: "w9", name: "Newa Brick — Butwal", district: "Rupandehi", lat: 27.7006, lng: 83.4483, supplierId: "s4" },
  { id: "w10", name: "Sagarmatha Yard — Pokhara", district: "Kaski", lat: 28.2096, lng: 83.9856, supplierId: "s5" },
];

function spec(label: string, value: string | null) {
  return { label, value };
}

export const products: Product[] = [
  {
    id: "p1", name: "OPC 53-grade cement", slug: "opc-53-grade-cement", kind: "material",
    categoryId: "c1", categoryName: "Cement", supplierId: "s1", supplierName: "Himalaya Cement Depot",
    supplierVerified: true, warehouseId: "w1", warehouseName: "Himalaya Depot — Sano Thimi", district: "Bhaktapur",
    price: 880, unit: "bag", availability: "in_stock", minOrderQty: 50, image: "/images/cement.jpg",
    shortDescription: "Ordinary Portland cement, 50 kg bag, 53-grade.",
    description: "High-strength OPC 53-grade cement suitable for structural concrete, columns and beams.",
    specs: [spec("Grade", "53 OPC"), spec("Bag weight", "50 kg"), spec("Setting time", "30 min (initial)"), spec("Standard", "NS 49")],
    densityKgM3: null,
  },
  {
    id: "p4", name: "Crushed stone 20 mm", slug: "crushed-stone-20mm", kind: "material",
    categoryId: "c2", categoryName: "Aggregates & sand", supplierId: "s2", supplierName: "Valley Aggregates",
    supplierVerified: true, warehouseId: "w2", warehouseName: "Valley Aggregates — Chobhar", district: "Kathmandu",
    price: 2950, unit: "m3", availability: "in_stock", minOrderQty: 3, image: "/images/gravel.jpg",
    shortDescription: "20 mm graded crushed stone aggregate.",
    description: "Hard crushed stone aggregate for structural concrete. Washed and graded.",
    specs: [spec("Nominal size", "20 mm"), spec("Type", "Crushed stone"), spec("Grading", "Single-size")],
    densityKgM3: 1500,
  },
  {
    id: "p7", name: "TMT rebar 16 mm", slug: "tmt-rebar-16mm", kind: "material",
    categoryId: "c3", categoryName: "Reinforcement steel", supplierId: "s3", supplierName: "Everest Steel House",
    supplierVerified: true, warehouseId: "w3", warehouseName: "Everest Steel — Balaju", district: "Kathmandu",
    price: 128, unit: "kg", availability: "in_stock", minOrderQty: 500, image: "/images/rebar.jpg",
    shortDescription: "Fe 500D thermo-mechanically treated rebar, 16 mm.",
    description: "Fe 500D grade TMT reinforcement bar. Sold by weight; standard 12 m lengths.",
    specs: [spec("Diameter", "16 mm"), spec("Grade", "Fe 500D"), spec("Length", "12 m"), spec("Standard", "NS 191")],
    densityKgM3: null,
  },
  {
    id: "p11", name: "20-tonne hydraulic excavator", slug: "20t-hydraulic-excavator", kind: "machinery",
    categoryId: "c5", categoryName: "Earth-moving machinery", supplierId: "s5", supplierName: "Sagarmatha Equipment",
    supplierVerified: true, warehouseId: "w5", warehouseName: "Sagarmatha Yard — Satdobato", district: "Lalitpur",
    price: 18000, unit: "day", availability: "in_stock", minOrderQty: 1, image: "/images/excavator.jpg",
    shortDescription: "Crawler excavator, 20 t class, rental per day.",
    description: "20-tonne class crawler excavator for bulk excavation and foundation work. Operator included.",
    specs: [spec("Manufacturer", "—"), spec("Operating weight", "20,500 kg"), spec("Bucket capacity", "0.9 m³"), spec("Transport length", "9.5 m"), spec("Transport height", "3.0 m")],
    densityKgM3: null,
    rentalOrSale: "rental",
  },
  {
    id: "p9", name: "Machine-made brick", slug: "machine-made-brick", kind: "material",
    categoryId: "c4", categoryName: "Bricks & blocks", supplierId: "s4", supplierName: "Newa Brick Works",
    supplierVerified: false, warehouseId: "w4", warehouseName: "Newa Brick — Thimi", district: "Bhaktapur",
    price: 22, unit: "piece", availability: "in_stock", minOrderQty: 1000, image: "/images/bricks.jpg",
    shortDescription: "First-class machine-made clay brick.",
    specs: [spec("Class", "First class"), spec("Size", "230 × 110 × 55 mm"), spec("Compressive strength", null)],
    densityKgM3: null,
  },
  {
    id: "p5", name: "River sand (fine)", slug: "river-sand-fine", kind: "material",
    categoryId: "c2", categoryName: "Aggregates & sand", supplierId: "s2", supplierName: "Valley Aggregates",
    supplierVerified: true, warehouseId: "w2", warehouseName: "Valley Aggregates — Chobhar", district: "Kathmandu",
    price: 3400, unit: "m3", availability: "in_stock", minOrderQty: 3, image: "/images/sand.jpg",
    shortDescription: "Fine river sand for plastering.",
    specs: [spec("Type", "River sand"), spec("Grade", "Fine"), spec("Fineness modulus", null)],
    densityKgM3: 1600,
  },
  {
    id: "p13", name: "25-tonne mobile crane", slug: "25t-mobile-crane", kind: "machinery",
    categoryId: "c6", categoryName: "Lifting & cranes", supplierId: "s5", supplierName: "Sagarmatha Equipment",
    supplierVerified: true, warehouseId: "w5", warehouseName: "Sagarmatha Yard — Satdobato", district: "Lalitpur",
    price: 32000, unit: "day", availability: "made_to_order", minOrderQty: 1, image: "/images/crawler-crane.jpg",
    shortDescription: "Truck-mounted mobile crane, 25 t capacity.",
    specs: [spec("Max capacity", "25,000 kg"), spec("Max boom", "30 m"), spec("Axles", "3")],
    densityKgM3: null,
    rentalOrSale: "rental",
  },
  {
    id: "p8", name: "TMT rebar 12 mm", slug: "tmt-rebar-12mm", kind: "material",
    categoryId: "c3", categoryName: "Reinforcement steel", supplierId: "s3", supplierName: "Everest Steel House",
    supplierVerified: true, warehouseId: "w3", warehouseName: "Everest Steel — Balaju", district: "Kathmandu",
    price: 130, unit: "kg", availability: "in_stock", minOrderQty: 500, image: "/images/rebar-coil.jpg",
    shortDescription: "Fe 500D TMT rebar, 12 mm.",
    specs: [spec("Diameter", "12 mm"), spec("Grade", "Fe 500D"), spec("Length", "12 m")],
    densityKgM3: null,
  },
  {
    id: "p2", name: "PPC cement", slug: "ppc-cement", kind: "material",
    categoryId: "c1", categoryName: "Cement", supplierId: "s1", supplierName: "Himalaya Cement Depot",
    supplierVerified: true, warehouseId: "w1", warehouseName: "Himalaya Depot — Sano Thimi", district: "Bhaktapur",
    price: 810, unit: "bag", availability: "in_stock", minOrderQty: 50, image: "/images/cement.jpg",
    shortDescription: "Portland pozzolana cement, 50 kg bag.",
    specs: [spec("Type", "PPC"), spec("Bag weight", "50 kg"), spec("Standard", "NS 385")],
    densityKgM3: null,
  },
  {
    id: "p12", name: "Backhoe loader", slug: "backhoe-loader", kind: "machinery",
    categoryId: "c5", categoryName: "Earth-moving machinery", supplierId: "s5", supplierName: "Sagarmatha Equipment",
    supplierVerified: true, warehouseId: "w5", warehouseName: "Sagarmatha Yard — Satdobato", district: "Lalitpur",
    price: 11000, unit: "day", availability: "low_stock", minOrderQty: 1, image: "/images/excavator-site.jpg",
    shortDescription: "Backhoe loader, rental per day, operator included.",
    specs: [spec("Operating weight", "7,800 kg"), spec("Dig depth", "4.4 m"), spec("Bucket capacity", "0.3 m³")],
    densityKgM3: null,
    rentalOrSale: "rental",
  },
  {
    id: "p10", name: "Hollow concrete block 6\"", slug: "hollow-block-6in", kind: "material",
    categoryId: "c4", categoryName: "Bricks & blocks", supplierId: "s4", supplierName: "Newa Brick Works",
    supplierVerified: false, warehouseId: "w4", warehouseName: "Newa Brick — Thimi", district: "Bhaktapur",
    price: 72, unit: "piece", availability: "in_stock", minOrderQty: 500, image: "/images/bricks.jpg",
    shortDescription: "150 mm hollow concrete masonry block.",
    specs: [spec("Width", "150 mm"), spec("Type", "Hollow")],
    densityKgM3: null,
  },
  {
    id: "p6", name: "Pit sand (coarse)", slug: "pit-sand-coarse", kind: "material",
    categoryId: "c2", categoryName: "Aggregates & sand", supplierId: "s2", supplierName: "Valley Aggregates",
    supplierVerified: true, warehouseId: "w2", warehouseName: "Valley Aggregates — Chobhar", district: "Kathmandu",
    price: 2600, unit: "m3", availability: "made_to_order", minOrderQty: 5, image: "/images/sand.jpg",
    shortDescription: "Coarse pit sand for concrete.",
    specs: [spec("Type", "Pit sand"), spec("Grade", "Coarse")],
    densityKgM3: 1550,
  },
  {
    id: "p3", name: "White cement", slug: "white-cement", kind: "material",
    categoryId: "c1", categoryName: "Cement", supplierId: "s1", supplierName: "Himalaya Cement Depot",
    supplierVerified: true, warehouseId: "w1", warehouseName: "Himalaya Depot — Sano Thimi", district: "Bhaktapur",
    price: 1650, unit: "bag", availability: "low_stock", minOrderQty: 10, image: "/images/cement.jpg",
    shortDescription: "White cement for finishing, 40 kg bag.",
    specs: [spec("Type", "White"), spec("Bag weight", "40 kg")],
    densityKgM3: null,
  },
];

/** A listing of the same product from another of the supplier's warehouses: the buyer sees two offers. */
function alsoAt(id: string, warehouseId: string, rest: Partial<Product>): Product {
  const base = products.find((x) => x.id === id)!;
  const w = warehouses.find((x) => x.id === warehouseId)!;
  return { ...base, ...rest, warehouseId: w.id, warehouseName: w.name, district: w.district };
}

products.push(
  alsoAt("p1", "w6", { id: "p14", slug: "opc-53-grade-cement-hetauda", price: 860 }),
  alsoAt("p4", "w7", { id: "p15", slug: "crushed-stone-20mm-bharatpur", price: 2600 }),
  alsoAt("p7", "w8", { id: "p16", slug: "tmt-rebar-16mm-birgunj", price: 124 }),
  alsoAt("p9", "w9", { id: "p17", slug: "machine-made-brick-butwal", price: 19 }),
  alsoAt("p11", "w10", { id: "p18", slug: "20t-hydraulic-excavator-pokhara", price: 17500 }),
  alsoAt("p1", "w6", {
    id: "p19", name: "Sulphate-resistant cement", slug: "sulphate-resistant-cement", price: 1050, minOrderQty: 50,
    shortDescription: "SRC cement for foundations in sulphate-rich soil, 50 kg bag.",
    description: "Low C3A cement for foundations, retaining walls and works in contact with sulphate-bearing soil or water.",
    specs: [spec("Type", "Sulphate resisting"), spec("Bag weight", "50 kg"), spec("Standard", null)],
  }),
  alsoAt("p4", "w7", {
    id: "p20", name: "Boulders 150–300 mm", slug: "boulders-150-300mm", price: 2200, minOrderQty: 5,
    shortDescription: "River boulders for gabions and retaining walls.",
    description: "Hard river boulders sorted to 150–300 mm, for gabion baskets, stone masonry and river training.",
    specs: [spec("Size", "150–300 mm"), spec("Type", "River boulder")], densityKgM3: 1600,
  }),
  alsoAt("p7", "w8", {
    id: "p21", name: "Binding wire 18 gauge", slug: "binding-wire-18-gauge", price: 145, minOrderQty: 25,
    shortDescription: "Annealed GI binding wire for tying rebar.",
    description: "Soft annealed binding wire, 18 SWG, supplied in 25 kg coils.",
    specs: [spec("Gauge", "18 SWG"), spec("Finish", "Annealed"), spec("Coil", "25 kg")],
  }),
  alsoAt("p9", "w9", {
    id: "p22", name: "Fly-ash brick", slug: "fly-ash-brick", price: 17, minOrderQty: 1000,
    shortDescription: "Machine-pressed fly-ash brick, uniform size.",
    specs: [spec("Size", "230 × 110 × 75 mm"), spec("Compressive strength", null)],
  }),
  alsoAt("p11", "w10", {
    id: "p23", name: "Wheel loader 3 m³", slug: "wheel-loader-3m3", price: 14000,
    shortDescription: "Wheel loader with 3 m³ bucket, rental per day.",
    description: "Articulated wheel loader for stockpile loading and site clearing. Operator included.",
    specs: [spec("Bucket capacity", "3 m³"), spec("Operating weight", "16,800 kg"), spec("Transport length", "8.2 m"), spec("Transport height", "3.4 m")],
  }),
);

for (const c of categories) c.productCount = products.filter((x) => x.categoryId === c.id).length;
for (const sp of suppliers) sp.productCount = products.filter((x) => x.supplierId === sp.id).length;

export const vehicles: Vehicle[] = [
  { id: "v1", registration: "BA 2 KHA 1234", type: "pickup", typeLabel: "Pickup", make: "Mahindra", model: "Bolero", providerName: "Valley Movers", maxPayloadKg: 1200, grossWeightKg: 2800, lengthM: 4.9, widthM: 1.8, heightM: 1.9, groundClearanceM: 0.2, loadedFuelPer100: 12, emptyFuelPer100: 9, availability: "available", verified: true },
  { id: "v2", registration: "BA 5 CHA 4420", type: "mini_truck", typeLabel: "Mini truck", make: "Tata", model: "407", providerName: "Valley Movers", maxPayloadKg: 2500, grossWeightKg: 5000, lengthM: 6.0, widthM: 2.0, heightM: 2.4, groundClearanceM: 0.22, loadedFuelPer100: 18, emptyFuelPer100: 13, availability: "available", verified: true },
  { id: "v3", registration: "BA 7 KHA 7781", type: "light_truck", typeLabel: "Light truck", make: "Tata", model: "709", providerName: "Trishuli Transport", maxPayloadKg: 5000, grossWeightKg: 9000, lengthM: 7.2, widthM: 2.2, heightM: 2.6, groundClearanceM: 0.24, loadedFuelPer100: 24, emptyFuelPer100: 17, availability: "available", verified: true },
  { id: "v4", registration: "BA 9 PA 3310", type: "medium_truck", typeLabel: "Medium truck", make: "Ashok Leyland", model: "1212", providerName: "Trishuli Transport", maxPayloadKg: 9000, grossWeightKg: 16000, lengthM: 8.5, widthM: 2.4, heightM: 2.8, groundClearanceM: 0.25, loadedFuelPer100: 32, emptyFuelPer100: 22, availability: "on_delivery", verified: true },
  { id: "v5", registration: "BA 4 KHA 9902", type: "tipper", typeLabel: "Tipper", make: "Tata", model: "LPK 2518", providerName: "Chobhar Haulage", maxPayloadKg: 16000, grossWeightKg: 25000, lengthM: 8.0, widthM: 2.5, heightM: 3.0, groundClearanceM: 0.28, loadedFuelPer100: 42, emptyFuelPer100: 28, availability: "available", verified: true },
  { id: "v6", registration: "BA 1 KHA 5540", type: "heavy_truck", typeLabel: "Heavy truck", make: "Sinotruk", model: "Howo", providerName: "Chobhar Haulage", maxPayloadKg: 25000, grossWeightKg: 40000, lengthM: 10.5, widthM: 2.5, heightM: 3.2, groundClearanceM: null, loadedFuelPer100: 55, emptyFuelPer100: 34, availability: "available", verified: false },
  { id: "v7", registration: "BA 3 KHA 1180", type: "machinery_carrier", typeLabel: "Machinery carrier", make: "Volvo", model: "FM", providerName: "Everest Heavy Lift", maxPayloadKg: 28000, grossWeightKg: 49000, lengthM: 13.0, widthM: 2.8, heightM: 3.5, groundClearanceM: null, loadedFuelPer100: 60, emptyFuelPer100: 38, availability: "reserved", verified: true },
  { id: "v8", registration: "BA 6 KHA 2231", type: "three_wheeler", typeLabel: "Three-wheeler", make: "Bajaj", model: "Maxima", providerName: "City Tempo", maxPayloadKg: 500, grossWeightKg: 900, lengthM: 2.6, widthM: 1.3, heightM: 1.7, groundClearanceM: 0.18, loadedFuelPer100: 6, emptyFuelPer100: 4, availability: "available", verified: true },
];

const now = Date.now();
const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();
const dateIn = (d: number) => new Date(now + d * 86_400_000).toISOString().slice(0, 10);
const finishedAt = (d: number, hour: number, minute: number) => {
  const t = new Date(now - d * 86_400_000);
  t.setHours(hour, minute, 0, 0);
  return t.toISOString();
};

export const rates: Rate[] = [
  { id: "r1", type: "fuel", label: "Diesel", amount: 161.5, unit: "per litre", currency: "NPR", source: "NOC notice", effectiveStart: daysAgo(6), effectiveEnd: null, verifiedAt: daysAgo(6), status: "active" },
  { id: "r2", type: "driver_wage", label: "Driver wage", amount: 2200, unit: "per trip", currency: "NPR", source: "Provider schedule", effectiveStart: daysAgo(40), effectiveEnd: null, verifiedAt: daysAgo(40), status: "active" },
  { id: "r3", type: "helper_wage", label: "Helper wage", amount: 1400, unit: "per trip", currency: "NPR", source: "Provider schedule", effectiveStart: daysAgo(40), effectiveEnd: null, verifiedAt: daysAgo(40), status: "active" },
  { id: "r4", type: "loading", label: "Loading", amount: 1500, unit: "per trip", currency: "NPR", source: "Provider schedule", effectiveStart: daysAgo(90), effectiveEnd: null, verifiedAt: daysAgo(90), status: "active" },
  { id: "r5", type: "unloading", label: "Unloading", amount: 1500, unit: "per trip", currency: "NPR", source: "Provider schedule", effectiveStart: daysAgo(90), effectiveEnd: null, verifiedAt: daysAgo(90), status: "active" },
  { id: "r6", type: "toll", label: "Toll", amount: 300, unit: "per trip", currency: "NPR", source: "Estimate", effectiveStart: daysAgo(120), effectiveEnd: null, verifiedAt: null, status: "active" },
  { id: "r7", type: "overhead", label: "Operating overhead", amount: 0.12, unit: "fraction of subtotal", currency: "NPR", source: "Policy", effectiveStart: daysAgo(200), effectiveEnd: null, verifiedAt: daysAgo(200), status: "active" },
  { id: "r8", type: "margin", label: "Provider margin", amount: 0.15, unit: "fraction of subtotal", currency: "NPR", source: "Policy", effectiveStart: daysAgo(200), effectiveEnd: null, verifiedAt: daysAgo(200), status: "active" },
];

export const roadConditions: RoadConditionReport[] = [
  { id: "rc1", roadName: "Araniko Highway (Suryabinayak section)", condition: "fair", severity: "low", reporter: "Dispatcher", reportedAt: daysAgo(3), verified: true, confidence: "high", validFrom: daysAgo(3), expectedExpiry: null, state: "current" },
  { id: "rc2", roadName: "Chobhar–Dakshinkali road", condition: "poor", severity: "medium", reporter: "Driver", reportedAt: daysAgo(10), verified: true, confidence: "medium", validFrom: daysAgo(10), expectedExpiry: null, state: "current" },
  { id: "rc3", roadName: "Balaju bypass", condition: "under_construction", severity: "high", reporter: "Admin", reportedAt: daysAgo(2), verified: true, confidence: "high", validFrom: daysAgo(2), expectedExpiry: new Date(now + 20 * 86_400_000).toISOString(), state: "active_closure" },
  { id: "rc4", roadName: "Satdobato–Godawari road", condition: "landslide", severity: "high", reporter: "Local report", reportedAt: daysAgo(1), verified: false, confidence: "low", validFrom: daysAgo(1), expectedExpiry: null, state: "unverified" },
  { id: "rc5", roadName: "Ring Road (Koteshwor)", condition: "good", severity: "low", reporter: "Dispatcher", reportedAt: daysAgo(45), verified: true, confidence: "medium", validFrom: daysAgo(45), expectedExpiry: null, state: "historical" },
  { id: "rc6", roadName: "Thimi inner road", condition: "flooded", severity: "medium", reporter: "Driver", reportedAt: daysAgo(70), verified: true, confidence: "medium", validFrom: daysAgo(70), expectedExpiry: daysAgo(40), state: "expired" },
];

export const orders: Order[] = [
  { id: "o1", buyerId: "u1", code: "ORD-2041", productName: "OPC 53-grade cement", supplierName: "Himalaya Cement Depot", quantity: 200, unit: "bag", destinationDistrict: "Lalitpur", status: "in_transit", total: 189600, createdAt: daysAgo(2), assignedVehicle: { id: "v4", registration: "BA 9 PA 3310", typeLabel: "Medium truck" }, driverName: "Ram Bahadur" },
  { id: "o2", buyerId: "u2", code: "ORD-2038", productName: "TMT rebar 16 mm", supplierName: "Everest Steel House", quantity: 3000, unit: "kg", destinationDistrict: "Kathmandu", status: "quotation_received", total: 402000, createdAt: daysAgo(4) },
  { id: "o3", buyerId: "u2", code: "ORD-2032", productName: "Crushed stone 20 mm", supplierName: "Valley Aggregates", quantity: 12, unit: "m3", destinationDistrict: "Bhaktapur", status: "delivered", total: 41400, createdAt: daysAgo(12), assignedVehicle: { id: "v2", registration: "BA 5 CHA 4420", typeLabel: "Mini truck" }, driverName: "Bikash Tamang", finishedAt: daysAgo(11) },
  { id: "o4", buyerId: "u1", code: "ORD-2050", productName: "20-tonne hydraulic excavator", supplierName: "Sagarmatha Equipment", quantity: 3, unit: "day", destinationDistrict: "Kathmandu", status: "awaiting_buyer_approval", total: null, createdAt: daysAgo(1) },
  { id: "o5", buyerId: "u1", code: "ORD-2051", productName: "River sand (fine)", supplierName: "Valley Aggregates", quantity: 8, unit: "m3", destinationDistrict: "Lalitpur", status: "enquiry_submitted", total: null, createdAt: daysAgo(0) },
  { id: "o6", buyerId: "u10", code: "ORD-2044", productName: "Machine-made brick", supplierName: "Newa Brick Works", quantity: 4000, unit: "piece", destinationDistrict: "Bhaktapur", status: "confirmed", total: 68000, createdAt: daysAgo(3) },
  { id: "o7", buyerId: "u10", code: "ORD-2046", productName: "Crushed stone 20 mm", supplierName: "Valley Aggregates", quantity: 10, unit: "m3", destinationDistrict: "Kathmandu", status: "awaiting_dispatch", total: 34500, createdAt: daysAgo(1) },
  { id: "o8", buyerId: "u1", code: "ORD-2027", productName: "OPC 53-grade cement", supplierName: "Himalaya Cement Depot", quantity: 150, unit: "bag", destinationDistrict: "Kathmandu", status: "delivered", total: 142500, createdAt: daysAgo(18), assignedVehicle: { id: "v3", registration: "BA 7 KHA 7781", typeLabel: "Light truck" }, driverName: "Bikash Tamang", finishedAt: daysAgo(17) },
  { id: "o9", buyerId: "u2", code: "ORD-2022", productName: "TMT rebar 16 mm", supplierName: "Everest Steel House", quantity: 2000, unit: "kg", destinationDistrict: "Lalitpur", status: "delivered", total: 268000, createdAt: daysAgo(25), assignedVehicle: { id: "v4", registration: "BA 9 PA 3310", typeLabel: "Medium truck" }, driverName: "Ram Bahadur", finishedAt: daysAgo(24) },
  { id: "o10", buyerId: "u11", code: "ORD-2019", productName: "River sand (fine)", supplierName: "Valley Aggregates", quantity: 6, unit: "m3", destinationDistrict: "Kavrepalanchok", status: "failed_delivery", total: 22800, createdAt: daysAgo(30), assignedVehicle: { id: "v5", registration: "BA 4 KHA 9902", typeLabel: "Tipper" }, driverName: "Suresh Gurung", finishedAt: daysAgo(29) },
  { id: "o11", buyerId: "u1", code: "ORD-2047", productName: "Crushed stone 20 mm", supplierName: "Valley Aggregates", quantity: 10, unit: "m3", destinationDistrict: "Kathmandu", status: "assigned", total: 34500, createdAt: daysAgo(1), assignedVehicle: { id: "v4", registration: "BA 9 PA 3310", typeLabel: "Medium truck" }, driverName: "Ram Bahadur" },
  { id: "o12", buyerId: "u10", code: "ORD-2049", productName: "PPC cement", supplierName: "Himalaya Cement Depot", quantity: 300, unit: "bag", destinationDistrict: "Kathmandu", status: "awaiting_supplier", total: null, createdAt: daysAgo(1) },
  { id: "o13", buyerId: "u2", code: "ORD-2048", productName: "Hollow concrete block 6\"", supplierName: "Newa Brick Works", quantity: 1200, unit: "piece", destinationDistrict: "Bhaktapur", status: "enquiry_submitted", total: null, createdAt: daysAgo(0) },
  { id: "o14", buyerId: "u1", code: "ORD-2016", productName: "OPC 53-grade cement", supplierName: "Himalaya Cement Depot", quantity: 100, unit: "bag", destinationDistrict: "Kathmandu", status: "delivered", total: 95000, createdAt: daysAgo(3), assignedVehicle: { id: "v4", registration: "BA 9 PA 3310", typeLabel: "Medium truck" }, driverName: "Ram Bahadur", finishedAt: finishedAt(2, 9, 40) },
  { id: "o15", buyerId: "u10", code: "ORD-2015", productName: "Crushed stone 20 mm", supplierName: "Valley Aggregates", quantity: 8, unit: "m3", destinationDistrict: "Lalitpur", status: "delivered", total: 27600, createdAt: daysAgo(3), assignedVehicle: { id: "v4", registration: "BA 9 PA 3310", typeLabel: "Medium truck" }, driverName: "Ram Bahadur", finishedAt: finishedAt(2, 13, 15) },
  { id: "o16", buyerId: "u2", code: "ORD-2014", productName: "River sand (fine)", supplierName: "Valley Aggregates", quantity: 5, unit: "m3", destinationDistrict: "Bhaktapur", status: "delivered", total: 19000, createdAt: daysAgo(3), assignedVehicle: { id: "v5", registration: "BA 4 KHA 9902", typeLabel: "Tipper" }, driverName: "Suresh Gurung", finishedAt: finishedAt(2, 11, 5) },
  { id: "o17", buyerId: "u1", code: "ORD-2013", productName: "TMT rebar 12 mm", supplierName: "Everest Steel House", quantity: 1500, unit: "kg", destinationDistrict: "Kathmandu", status: "delivered", total: 193500, createdAt: daysAgo(4), assignedVehicle: { id: "v3", registration: "BA 7 KHA 7781", typeLabel: "Light truck" }, driverName: "Bikash Tamang", finishedAt: finishedAt(3, 10, 20) },
  { id: "o18", buyerId: "u2", code: "ORD-2012", productName: "Machine-made brick", supplierName: "Newa Brick Works", quantity: 3000, unit: "piece", destinationDistrict: "Lalitpur", status: "failed_delivery", total: 51000, createdAt: daysAgo(4), assignedVehicle: { id: "v3", registration: "BA 7 KHA 7781", typeLabel: "Light truck" }, driverName: "Bikash Tamang", finishedAt: finishedAt(3, 15, 50) },
  { id: "o19", buyerId: "u10", code: "ORD-2011", productName: "PPC cement", supplierName: "Himalaya Cement Depot", quantity: 120, unit: "bag", destinationDistrict: "Kathmandu", status: "delivered", total: 98400, createdAt: daysAgo(4), assignedVehicle: { id: "v4", registration: "BA 9 PA 3310", typeLabel: "Medium truck" }, driverName: "Ram Bahadur", finishedAt: finishedAt(3, 12, 30) },
  { id: "o20", buyerId: "u1", code: "ORD-2010", productName: "Pit sand (coarse)", supplierName: "Valley Aggregates", quantity: 6, unit: "m3", destinationDistrict: "Kavrepalanchok", status: "delivered", total: 15600, createdAt: daysAgo(6), assignedVehicle: { id: "v5", registration: "BA 4 KHA 9902", typeLabel: "Tipper" }, driverName: "Suresh Gurung", finishedAt: finishedAt(5, 8, 55) },
  { id: "o21", buyerId: "u2", code: "ORD-2009", productName: "Crushed stone 20 mm", supplierName: "Valley Aggregates", quantity: 10, unit: "m3", destinationDistrict: "Bhaktapur", status: "delivered", total: 34500, createdAt: daysAgo(6), assignedVehicle: { id: "v5", registration: "BA 4 KHA 9902", typeLabel: "Tipper" }, driverName: "Suresh Gurung", finishedAt: finishedAt(5, 14, 10) },
  { id: "o22", buyerId: "u10", code: "ORD-2008", productName: "Hollow concrete block 6\"", supplierName: "Newa Brick Works", quantity: 800, unit: "piece", destinationDistrict: "Kathmandu", status: "delivered", total: 52000, createdAt: daysAgo(7), assignedVehicle: { id: "v2", registration: "BA 5 CHA 4420", typeLabel: "Mini truck" }, driverName: "Bikash Tamang", finishedAt: finishedAt(6, 10, 45) },
  { id: "o23", buyerId: "u1", code: "ORD-2007", productName: "OPC 53-grade cement", supplierName: "Himalaya Cement Depot", quantity: 80, unit: "bag", destinationDistrict: "Lalitpur", status: "delivered", total: 76000, createdAt: daysAgo(9), assignedVehicle: { id: "v4", registration: "BA 9 PA 3310", typeLabel: "Medium truck" }, driverName: "Ram Bahadur", finishedAt: finishedAt(8, 9, 30) },
  { id: "o24", buyerId: "u2", code: "ORD-2006", productName: "TMT rebar 16 mm", supplierName: "Everest Steel House", quantity: 1000, unit: "kg", destinationDistrict: "Kathmandu", status: "failed_delivery", total: 134000, createdAt: daysAgo(9), assignedVehicle: { id: "v4", registration: "BA 9 PA 3310", typeLabel: "Medium truck" }, driverName: "Ram Bahadur", finishedAt: finishedAt(8, 16, 20) },
  { id: "o25", buyerId: "u10", code: "ORD-2005", productName: "River sand (fine)", supplierName: "Valley Aggregates", quantity: 4, unit: "m3", destinationDistrict: "Lalitpur", status: "cancelled", total: 15200, createdAt: daysAgo(10), assignedVehicle: { id: "v5", registration: "BA 4 KHA 9902", typeLabel: "Tipper" }, driverName: "Suresh Gurung", finishedAt: finishedAt(9, 11, 0) },
];

export const drivers: Driver[] = [
  { id: "d1", name: "Ram Bahadur", phone: "9841000001", licenceNumber: "03-06-00412345", licenceExpiry: dateIn(600), status: "on_delivery", vehicleRegistration: "BA 9 PA 3310" },
  { id: "d2", name: "Bikash Tamang", phone: "9841000002", licenceNumber: "03-06-00498812", licenceExpiry: dateIn(410), status: "on_duty", vehicleRegistration: null },
  { id: "d3", name: "Suresh Gurung", phone: "9841000003", licenceNumber: "05-02-00133904", licenceExpiry: dateIn(21), status: "on_duty", vehicleRegistration: null },
  { id: "d4", name: "Kamal Shrestha", phone: "9841000004", licenceNumber: "03-06-00377120", licenceExpiry: dateIn(-12), status: "off_duty", vehicleRegistration: null },
  { id: "d5", name: "Dawa Sherpa", phone: "9841000005", licenceNumber: "01-01-00256733", licenceExpiry: dateIn(900), status: "on_leave", vehicleRegistration: null },
];

export const quotations: Quotation[] = [
  {
    id: "q1", buyerId: "u2", code: "QTN-5521", productName: "TMT rebar 16 mm", quantity: 3000, unit: "kg",
    destinationDistrict: "Kathmandu", currentVersion: 2, distanceKm: 8.4, durationMin: 34,
    warnings: ["Balaju bypass is under construction — allow extra time."],
    versions: [
      { version: 1, total: 18400, createdAt: daysAgo(5), status: "superseded", validUntil: daysAgo(-2) },
      { version: 2, total: 17950, createdAt: daysAgo(3), status: "sent", validUntil: new Date(now + 4 * 86_400_000).toISOString() },
    ],
    components: [
      { key: "fuel", label: "Fuel", amount: 4850 },
      { key: "driver", label: "Driver", amount: 2200 },
      { key: "helper", label: "Helper", amount: 1400 },
      { key: "loading", label: "Loading", amount: 1500 },
      { key: "unloading", label: "Unloading", amount: 1500 },
      { key: "toll", label: "Toll", amount: 300 },
      { key: "overhead", label: "Operating overhead", amount: 1470 },
      { key: "margin", label: "Provider margin", amount: 1730 },
    ],
  },
  {
    id: "q2", buyerId: "u10", code: "QTN-5518", productName: "Machine-made brick", quantity: 4000, unit: "piece",
    destinationDistrict: "Bhaktapur", currentVersion: 2, distanceKm: null, durationMin: null, warnings: [],
    versions: [
      { version: 1, total: 76000, createdAt: daysAgo(6), status: "superseded", validUntil: daysAgo(-1) },
      { version: 2, total: 68000, createdAt: daysAgo(4), status: "accepted", validUntil: daysAgo(-3) },
    ],
    components: [{ key: "materials", label: "Machine-made brick, 4,000 piece at NPR 17 per piece", amount: 68000 }],
  },
  {
    id: "q3", buyerId: "u1", code: "QTN-5509", productName: "White cement", quantity: 40, unit: "bag",
    destinationDistrict: "Lalitpur", currentVersion: 1, distanceKm: null, durationMin: null, warnings: [],
    versions: [{ version: 1, total: 66000, createdAt: daysAgo(10), status: "sent", validUntil: daysAgo(3) }],
    components: [{ key: "materials", label: "White cement, 40 bag at NPR 1,650 per bag", amount: 66000 }],
  },
];

export const users: PlatformUser[] = [
  { id: "u1", name: "Anita Shrestha", email: "anita@demo.np", role: "buyer", active: true },
  { id: "u2", name: "Suman Karki", email: "suman@demo.np", role: "buyer", active: true },
  { id: "u10", name: "Bishal Construction", email: "site@bishalconstruction.np", role: "buyer", active: true },
  { id: "u11", name: "Gita Tamang", email: "gita@demo.np", role: "buyer", active: false },
  { id: "u3", name: "Himalaya Cement Depot", email: "sales@himalaya.np", role: "supplier", active: true },
  { id: "u4", name: "Everest Steel House", email: "info@evereststeel.np", role: "supplier", active: false },
  { id: "u5", name: "Valley Movers", email: "ops@valleymovers.np", role: "transport", active: true },
  { id: "u6", name: "Chobhar Haulage", email: "desk@chobharhaulage.np", role: "transport", active: true },
  { id: "u7", name: "Dispatch desk", email: "dispatch@buildhaul.np", role: "dispatcher", active: true },
  { id: "u8", name: "Ram Bahadur", email: "ram@demo.np", role: "driver", active: true },
  { id: "u9", name: "Platform admin", email: "admin@buildhaul.np", role: "admin", active: true },
];

export const settings: PlatformSettings = {
  companyName: "BuildHaul",
  supportEmail: "support@buildhaul.np",
  supportPhone: "9801234567",
  quotationValidityDays: 7,
  roadReportExpiryDays: 14,
  returnTripDefault: true,
  requireVerifiedVehicles: true,
  notifyByEmail: true,
  notifyBySms: false,
};
