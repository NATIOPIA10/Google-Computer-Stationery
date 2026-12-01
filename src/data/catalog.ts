import type { GalleryFrame, Product } from '../types';

export const HERO_IMAGE =
  '/src/assets/images/hero_showroom_hardware_1796125198610.jpg';
export const LAPTOP_IMAGE =
  '/src/assets/images/product_workstation_laptop_1796125199208.jpg';
export const PRINTER_IMAGE =
  '/src/assets/images/product_laser_printer_1796125199207.jpg';
export const STATIONERY_IMAGE =
  '/src/assets/images/product_executive_stationery_1796125199838.jpg';
export const PERIPHERALS_IMAGE =
  '/src/assets/images/product_mechanical_peripherals_1796125200085.jpg';
export const WAREHOUSE_IMAGE =
  '/src/assets/images/gallery_importer_warehouse_1796125200473.jpg';

export const HP_AIO_FRONT = '/assets/aistudio/image_43e99c02.png';
export const HP_AIO_SIDE = '/assets/aistudio/image_3387c9c1.png';
export const HP_AIO_REAR = '/assets/aistudio/image_6ebb5d1f.png';

export const GAMING_PC_THREE_QUARTER = '/assets/aistudio/image_675ec795.png';
export const GAMING_PC_INTERIOR = '/assets/aistudio/image_3e60a249.png';
export const GAMING_PC_FRONT_MESH = '/assets/aistudio/image_2959e745.png';

export const ULTRA9_PC_THREE_QUARTER = '/assets/aistudio/image_458e3251.png';
export const ULTRA9_PC_SIDE = '/assets/aistudio/image_4a9ee58e.png';
export const ULTRA9_PC_FRONT_MESH = '/assets/aistudio/image_c3459e7b.png';
export const ULTRA9_PC_REAR = '/assets/aistudio/image_8583e1df.png';

export const AENEON_SSD_GRID = '/assets/aistudio/image_1dcf006b.png';
export const AENEON_SSD_FAN = '/assets/aistudio/image_03165571.png';
export const AENEON_SSD_ANGLE = '/assets/aistudio/image_26298153.png';

export const ENVY_X360_DISPLAY = '/assets/aistudio/image_95258229.png';
export const ENVY_X360_SIDE = '/assets/aistudio/image_d552345e.png';
export const ENVY_X360_KEYBOARD = '/assets/aistudio/image_877a9326.png';
export const ENVY_X360_DECK = '/assets/aistudio/image_7b11db0b.png';
export const ENVY_X360_LID = '/assets/aistudio/image_34819a2c.png';
export const ENVY_X360_PORTS = '/assets/aistudio/image_3a3471f4.png';

export const SEED_PRODUCTS: Product[] = [
  {
    id: 'sku-hp-envy-x360-14-es1',
    sku: 'GCS-LT-ENV1425',
    name: 'HP Envy x360 14 (2025 · Core 7 150U · 16GB / 1TB)',
    brand: 'HP',
    category: 'Computers',
    price: 165000,
    wholesalePrice: 158000,
    stockCount: 6,
    reorderThreshold: 2,
    unit: 'Unit',
    description:
      'Brand new 2025 HP Envy x360 14-es1xxxx 14-inch 2-in-1 touchscreen laptop in Natural Silver. Powered by Intel Core 7 150U (up to 5.4 GHz, 10 cores / 12 threads), 16GB DDR4-1800 MHz onboard RAM, 1TB PCIe NVMe M.2 SSD, 14" FHD (1920x1080) IPS multitouch 300-nit edge-to-edge glass display, 360-degree hinge, backlit keyboard, 5MP HP True Vision webcam with privacy shutter, fingerprint reader, Wi-Fi 6E, Bluetooth 5.3, USB-C (PD/DP), 2x USB-A, HDMI 2.1, and Windows 11 Home (approx. 1.5 kg).',
    specs:
      'Core 7 150U (5.4GHz, 10C/12T) · 16GB RAM · 1TB NVMe SSD · 14" FHD IPS Touch 360° · 5MP Cam · Wi-Fi 6E · BT 5.3 · Fingerprint · Win 11',
    imageUrl: ENVY_X360_DISPLAY,
    featured: true,
    totalSold: 2,
  },
  {
    id: 'sku-galaxy-tab-s10-ultra-5g',
    sku: 'GCS-TAB-S10U5G',
    name: 'Samsung Galaxy Tab S10 Ultra 5G (12GB / 256GB)',
    brand: 'Samsung',
    category: 'Computers',
    price: 185000,
    wholesalePrice: 175000,
    stockCount: 5,
    reorderThreshold: 2,
    unit: 'Unit',
    description:
      'Brand new Samsung Galaxy Tab S10 Ultra 5G (Model SM-X926B, Moonstone Gray) with S Pen included. Features a 14.6-inch Dynamic AMOLED 2X anti-reflective display (2960 x 1848, 120Hz, HDR10+), 12GB RAM, 256GB storage, Android 14 with One UI 6.1, dual 13MP + 8MP rear cameras, dual 12MP + 12MP (120° ultra-wide) front cameras, 11,200 mAh battery, Wi-Fi 7, Bluetooth 5.3, and 5G cellular.',
    specs:
      '14.6" AMOLED 2X 120Hz · 12GB/256GB · Dual 13+8MP / Dual 12MP · 11,200mAh · Wi-Fi 7 · BT 5.3 · 5G · S Pen',
    imageUrl: '',
    featured: true,
    totalSold: 2,
  },
  {
    id: 'sku-aeneon-256-ssd',
    sku: 'GCS-SSD-AE256',
    name: '256GB SATA III 2.5" SSD — AENEON (Brand New)',
    brand: 'AENEON',
    category: 'Peripherals',
    price: 8900,
    wholesalePrice: 8200,
    stockCount: 50,
    reorderThreshold: 10,
    unit: 'Piece',
    description:
      'Brand new AENEON 256GB 2.5-inch SATA III V-NAND Solid State Drive (P/N MS8756G-TW-AE01, Made in Taiwan). Verified 100% health and 100% performance, 50 pieces ready in stock for laptop and desktop upgrades.',
    specs:
      '256GB SATA III 2.5" · 100% Health · 100% Performance · Brand New · 50 Pieces Available',
    imageUrl: AENEON_SSD_GRID,
    featured: true,
    totalSold: 15,
  },
  {
    id: 'sku-gaming-u9-5060',
    sku: 'GCS-GM-U95060',
    name: 'Gaming Desktop (Core Ultra 9 286K · RTX 5060 8GB)',
    brand: 'Custom Build · Thermaltake / ASUS',
    category: 'Computers',
    price: 999000,
    wholesalePrice: 955000,
    stockCount: 5,
    reorderThreshold: 2,
    unit: 'Unit',
    description:
      'High-airflow white Thermaltake gaming desktop featuring Intel Core Ultra 9 286K processor, 32GB DDR5 memory, NVIDIA GeForce RTX 5060 8GB GPU, 1TB NVMe SSD storage, white 360mm liquid cooler, and Toughpower GT 1000W power supply.',
    specs:
      'Intel Core Ultra 9 286K · 32GB DDR5 · RTX 5060 8GB · 1TB SSD · White Thermaltake Tempered Glass',
    imageUrl: ULTRA9_PC_THREE_QUARTER,
    featured: true,
    totalSold: 4,
  },
  {
    id: 'sku-gaming-i9-4070tis',
    sku: 'GCS-GM-13900',
    name: 'Assembled Gaming Desktop (Core i9-13900K · RTX 4070 Ti SUPER)',
    brand: 'Custom Build · ASUS / NZXT',
    category: 'Computers',
    price: 1150000,
    wholesalePrice: 1100000,
    stockCount: 4,
    reorderThreshold: 2,
    unit: 'Unit',
    description:
      'Flagship custom assembled gaming and creative workstation PC: Intel Core i9-13900K (24 cores / 32 threads), NVIDIA GeForce RTX 4070 Ti SUPER 16 GB VRAM, 32 GB (2x16 GB) Kingston DDR5-6000 RAM, ASUS PRIME Z790-P motherboard, 1 TB Kingston NVMe SSD, 240mm liquid cooler, NZXT H5 Flow RGB case, and Windows 11 Pro 64-bit.',
    specs:
      'i9-13900K (24C/32T) · RTX 4070 Ti SUPER 16GB · 32GB DDR5-6000 · ASUS Z790-P · 1TB NVMe · NZXT H5 Flow RGB · Win 11 Pro',
    imageUrl: GAMING_PC_THREE_QUARTER,
    featured: true,
    totalSold: 3,
  },
  {
    id: 'sku-hp-aio-24-i5',
    sku: 'GCS-AIO-2413',
    name: 'HP All-in-One 24" Desktop (Core i5 13th Gen)',
    brand: 'HP',
    category: 'Computers',
    price: 890,
    wholesalePrice: 810,
    stockCount: 14,
    reorderThreshold: 4,
    unit: 'Unit',
    description:
      'HP All-in-One 24-inch desktop PC powered by a 13th Generation Intel Core i5 processor, 8GB RAM, and 512GB SSD storage. Includes matching white wired keyboard and mouse, dual front-firing speakers, and pop-up privacy camera.',
    specs: 'Intel Core i5 13th Gen · 8GB RAM · 512GB SSD · 24" Screen · Keyboard & Mouse',
    imageUrl: HP_AIO_FRONT,
    featured: true,
    totalSold: 19,
  },
  {
    id: 'sku-zenith-pro-14',
    sku: 'GCS-LT-1401',
    name: 'Zenith Pro 14 Workstation Laptop',
    brand: 'Zenith Hardware',
    category: 'Computers',
    price: 1180,
    wholesalePrice: 1060,
    stockCount: 24,
    reorderThreshold: 8,
    unit: 'Unit',
    description:
      'CNC-milled anodized aluminum 14-inch business workstation built for enterprise engineering, financial modeling, and all-day mobile battery reliability.',
    specs: '16GB LPDDR5X · 512GB NVMe Gen4 · 2.8K Anti-Glare · Dual Thunderbolt 4',
    imageUrl: LAPTOP_IMAGE,
    featured: true,
    totalSold: 38,
  },
  {
    id: 'sku-showroom-4k-hub',
    sku: 'GCS-MON-3204',
    name: 'UltraSharp 32" 4K Studio Monitor Bundle',
    brand: 'Dell / Precision',
    category: 'Computers',
    price: 740,
    wholesalePrice: 675,
    stockCount: 15,
    reorderThreshold: 5,
    unit: 'Unit',
    description:
      'Factory-calibrated 4K IPS Black reference display with 90W USB-C single-cable power delivery and ergonomic height-adjustable aluminum stand.',
    specs: '3840x2160 IPS · 98% DCI-P3 · 90W USB-C Hub · Factory Calibrated',
    imageUrl: HERO_IMAGE,
    featured: true,
    totalSold: 21,
  },
  {
    id: 'sku-laserjet-pro-400',
    sku: 'GCS-PRT-4002',
    name: 'LaserJet Pro M404 Enterprise Printer',
    brand: 'HP Enterprise',
    category: 'Printers & Paper',
    price: 395,
    wholesalePrice: 350,
    stockCount: 19,
    reorderThreshold: 6,
    unit: 'Unit',
    description:
      'High-speed monochrome duplex laser printer engineered for busy offices, customs documentation desks, and high-volume print rooms.',
    specs: '40 ppm Monochrome · Auto Duplex · Gigabit Ethernet · 250-Sheet Tray',
    imageUrl: PRINTER_IMAGE,
    featured: true,
    totalSold: 44,
  },
  {
    id: 'sku-archival-a4-carton',
    sku: 'GCS-PPR-8005',
    name: 'Double-A 80GSM Archival A4 Paper (5-Ream Box)',
    brand: 'Double A',
    category: 'Printers & Paper',
    price: 34,
    wholesalePrice: 28,
    stockCount: 340,
    reorderThreshold: 60,
    unit: 'Box (2,500 Sheets)',
    description:
      'Ultra-smooth 80GSM bright white archival copy paper imported in moisture-sealed pallet cartons for jam-free high-speed laser and offset printing.',
    specs: '80 GSM · 5 Reams x 500 Sheets · 104% CIE Whiteness · Acid-Free',
    imageUrl: PRINTER_IMAGE,
    featured: false,
    totalSold: 512,
  },
  {
    id: 'sku-exec-stationery-suite',
    sku: 'GCS-STN-1008',
    name: 'Executive Linen Ledger & Fountain Pen Set',
    brand: 'Habte Signature',
    category: 'Executive Stationery',
    price: 88,
    wholesalePrice: 72,
    stockCount: 46,
    reorderThreshold: 12,
    unit: 'Gift Box',
    description:
      'Curated executive desk suite pairing two thread-sewn linen hardcover notebooks, matte brass-barrel fountain pen, solid brass architectural ruler, and walnut tray.',
    specs: '120GSM Cream Paper · M-Nib Fountain Pen · 30cm Brass Scale · Walnut Tray',
    imageUrl: STATIONERY_IMAGE,
    featured: true,
    totalSold: 96,
  },
  {
    id: 'sku-mech-key-bundle',
    sku: 'GCS-PER-7501',
    name: 'Keychron Aluminum Mechanical Keyboard & Hub Kit',
    brand: 'Keychron / Anker',
    category: 'Peripherals',
    price: 215,
    wholesalePrice: 185,
    stockCount: 31,
    reorderThreshold: 10,
    unit: 'Kit',
    description:
      'CNC aluminum 75% hot-swappable wireless mechanical keyboard paired with ergonomic multi-device mouse and 8-in-1 aluminum USB-C workstation dock.',
    specs: 'Tri-Mode Wireless · PBT Keycaps · 4K HDMI USB-C Hub · 4000mAh Battery',
    imageUrl: PERIPHERALS_IMAGE,
    featured: true,
    totalSold: 67,
  },
  {
    id: 'sku-toner-89a-pack',
    sku: 'GCS-OFF-8900',
    name: 'Original 59A High-Yield Black Toner Cartridge',
    brand: 'HP Genuine',
    category: 'Office Supplies',
    price: 112,
    wholesalePrice: 95,
    stockCount: 7,
    reorderThreshold: 10,
    unit: 'Cartridge',
    description:
      'Factory-sealed genuine black laser toner engineered for crisp micro-typography and 3,000-page consistent yield without drum wear.',
    specs: '3,000 Page Yield · JetIntelligence Chip · Tamper-Evident Import Seal',
    imageUrl: '',
    featured: false,
    totalSold: 128,
  },
  {
    id: 'sku-pilot-g2-box',
    sku: 'GCS-OFF-2040',
    name: 'Precision Gel Rollerball Pen Display (Box of 24)',
    brand: 'Pilot / Staedtler',
    category: 'Office Supplies',
    price: 42,
    wholesalePrice: 34,
    stockCount: 118,
    reorderThreshold: 25,
    unit: 'Box of 24',
    description:
      'Smooth 0.5mm archival gel ink pens stocked in wholesale counter display boxes for corporate offices, universities, and retail stationery shops.',
    specs: '0.5mm Tungsten Tip · Quick-Dry Archival Ink · Assorted Blue & Black',
    imageUrl: WAREHOUSE_IMAGE,
    featured: false,
    totalSold: 284,
  },
];

export const GALLERY_FRAMES: GalleryFrame[] = [
  {
    id: 'gal-envy-x360-display',
    title: 'HP Envy x360 14 (2025) — 14" FHD IPS Multitouch Edge-to-Edge Glass',
    collection: 'Workstations & Display',
    caption:
      'Brand new 2025 HP Envy x360 14-es1xxxx 2-in-1 convertible laptop featuring a 14" FHD (1920x1080) IPS 300-nit touchscreen, 5MP HP True Vision webcam with privacy shutter, and Windows 11 Home.',
    technicalNote: 'Core 7 150U (5.4GHz) · 16GB RAM · 1TB NVMe SSD · 14" FHD Touch · Win 11',
    imageUrl: ENVY_X360_DISPLAY,
    fallbackIcon: 'laptop',
    aspectRatio: '16:9',
    linkedProductId: 'sku-hp-envy-x360-14-es1',
    origin: 'Brand New 2025 · 2-in-1 Convertible',
  },
  {
    id: 'gal-envy-x360-side',
    title: 'HP Envy x360 14 (2025) — Natural Silver Slim Chassis Profile',
    collection: 'Workstations & Display',
    caption:
      'Lightweight ~1.5 kg Natural Silver aluminum chassis with 360-degree convertible hinge for laptop, tablet, tent, and stand modes plus side I/O connectivity.',
    technicalNote: '1.5 kg Chassis · 360° Hinge · Wi-Fi 6E · Bluetooth 5.3',
    imageUrl: ENVY_X360_SIDE,
    fallbackIcon: 'laptop',
    aspectRatio: '16:9',
    linkedProductId: 'sku-hp-envy-x360-14-es1',
    origin: 'Brand New 2025 · Side Profile',
  },
  {
    id: 'gal-envy-x360-keyboard',
    title: 'HP Envy x360 14 (2025) — Backlit Keyboard, Poly Studio & Fingerprint',
    collection: 'Workstations & Display',
    caption:
      'Full-size Natural Silver backlit keyboard with Poly Studio audio tuning, integrated biometric fingerprint reader, and Intel Core 7 badge.',
    technicalNote: 'Backlit Keyboard · Fingerprint Reader · Poly Studio Audio',
    imageUrl: ENVY_X360_KEYBOARD,
    fallbackIcon: 'laptop',
    aspectRatio: '16:9',
    linkedProductId: 'sku-hp-envy-x360-14-es1',
    origin: 'Brand New 2025 · Palmrest & Security',
  },
  {
    id: 'gal-envy-x360-deck',
    title: 'HP Envy x360 14 (2025) — Full-Size Keyboard Deck & Precision Touchpad',
    collection: 'Workstations & Display',
    caption:
      'Clean top-down view of the HP Envy x360 14-es1xxxx keyboard deck, Copilot key, precision glass-like touchpad, and dual 360° hinge mounts.',
    technicalNote: '16GB DDR4-1800 Onboard · 1TB PCIe NVMe M.2 SSD',
    imageUrl: ENVY_X360_DECK,
    fallbackIcon: 'laptop',
    aspectRatio: '16:9',
    linkedProductId: 'sku-hp-envy-x360-14-es1',
    origin: 'Brand New 2025 · Top Deck',
  },
  {
    id: 'gal-envy-x360-lid',
    title: 'HP Envy x360 14 (2025) — Minimalist Natural Silver Aluminum Lid',
    collection: 'Workstations & Display',
    caption:
      'Brushed Natural Silver outer shell with precision HP geometric emblem and dual-axis 360-degree hinges built for daily mobile productivity.',
    technicalNote: 'Natural Silver Aluminum · Dual 360° Hinges · Brand New 2025',
    imageUrl: ENVY_X360_LID,
    fallbackIcon: 'laptop',
    aspectRatio: '4:3',
    linkedProductId: 'sku-hp-envy-x360-14-es1',
    origin: 'Brand New 2025 · Outer Lid',
  },
  {
    id: 'gal-envy-x360-ports',
    title: 'HP Envy x360 14 (2025) — Full I/O Port Architecture',
    collection: 'Workstations & Display',
    caption:
      'Complete connectivity breakdown featuring 1x USB-C (Power Delivery & DisplayPort), 2x USB-A, HDMI 2.1, Micro SD card reader, AC smart pin, and headphone/mic combo.',
    technicalNote: 'USB-C (PD + DP) · 2x USB-A · HDMI 2.1 · Micro SD · Audio Combo',
    imageUrl: ENVY_X360_PORTS,
    fallbackIcon: 'laptop',
    aspectRatio: '16:9',
    linkedProductId: 'sku-hp-envy-x360-14-es1',
    origin: 'Brand New 2025 · Port Diagram',
  },
  {
    id: 'gal-tab-s10-ultra-5g',
    title: 'Samsung Galaxy Tab S10 Ultra 5G (SM-X926B · Moonstone Gray)',
    collection: 'Workstations & Display',
    caption:
      'Brand new 14.6-inch Dynamic AMOLED 2X tablet (2960 x 1848, 120Hz, HDR10+) with anti-reflective coating, 12GB RAM, 256GB storage, Android 14 One UI 6.1, 11,200 mAh battery, Wi-Fi 7, Bluetooth 5.3, 5G cellular, and S Pen.',
    technicalNote: 'SM-X926B · 14.6" 120Hz AMOLED · 12GB/256GB · 11,200 mAh · 5G · Brand New',
    imageUrl: '',
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-galaxy-tab-s10-ultra-5g',
    origin: 'Brand New · S Pen Included',
  },
  {
    id: 'gal-aeneon-ssd-grid',
    title: 'AENEON 256GB SATA III SSD — Bulk Fresh Stock Batch',
    collection: 'Import Warehouse & Peripherals',
    caption:
      'Brand new AENEON 256GB 2.5-inch SATA III V-NAND SSDs (P/N MS8756G-TW-AE01) with 100% health, 100% performance, and 50 pieces available.',
    technicalNote: '256GB SATA III · 100% Health · 50 Pieces Available · Price: 8,900',
    imageUrl: AENEON_SSD_GRID,
    fallbackIcon: 'keyboard',
    aspectRatio: '4:3',
    linkedProductId: 'sku-aeneon-256-ssd',
    origin: 'Direct Import · 50 Pcs In Stock',
  },
  {
    id: 'gal-aeneon-ssd-fan',
    title: 'AENEON 256GB SATA SSD — Gold Connector & Serial Verification',
    collection: 'Import Warehouse & Peripherals',
    caption:
      'Close-up inspection of brand new AENEON 256GB SATA III drives showing factory serial barcodes, Taiwan origin labeling, and clean SATA connectors.',
    technicalNote: 'Made in Taiwan · DC +5V 1.1A · RoHS / FC / CE Certified',
    imageUrl: AENEON_SSD_FAN,
    fallbackIcon: 'keyboard',
    aspectRatio: '4:3',
    linkedProductId: 'sku-aeneon-256-ssd',
    origin: 'Quality Check · 100% Health',
  },
  {
    id: 'gal-aeneon-ssd-angle',
    title: 'AENEON 256GB 870 EVO V-NAND — Multi-Unit Hand Inspection',
    collection: 'Import Warehouse & Peripherals',
    caption:
      'Ready-to-dispatch AENEON 256GB 2.5" SATA SSDs tested at 100% performance for single retail upgrades or bulk technician orders.',
    technicalNote: '2.5" Form Factor · Brand New Sealed · Wholesale & Retail',
    imageUrl: AENEON_SSD_ANGLE,
    fallbackIcon: 'keyboard',
    aspectRatio: '4:3',
    linkedProductId: 'sku-aeneon-256-ssd',
    origin: 'Warehouse Stock · Ready Dispatch',
  },
  {
    id: 'gal-ultra9-pc-3q',
    title: 'Gaming Desktop — Core Ultra 9 286K & RTX 5060 White Build',
    collection: 'Workstations & Display',
    caption:
      'White Thermaltake tempered-glass gaming tower powered by Intel Core Ultra 9 286K, 32GB DDR5 RAM, NVIDIA GeForce RTX 5060 8GB graphics, and 1TB SSD.',
    technicalNote: 'Ultra 9 286K · 32GB DDR5 · RTX 5060 8GB · 1TB SSD · Price: 999,000',
    imageUrl: ULTRA9_PC_THREE_QUARTER,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-gaming-u9-5060',
    origin: 'Showroom Build · White Edition',
  },
  {
    id: 'gal-ultra9-pc-side',
    title: 'Gaming Desktop — Tempered Glass & 360mm Liquid Cooling',
    collection: 'Workstations & Display',
    caption:
      'Clear side-panel view showcasing the white 360mm AIO liquid cooler, ASUS GeForce RTX 5060 8GB GPU, and Toughpower GT 1000W modular PSU.',
    technicalNote: '360mm White Liquid Cooler · ASUS RTX 5060 8GB · 1000W PSU',
    imageUrl: ULTRA9_PC_SIDE,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-gaming-u9-5060',
    origin: 'Showroom Build · Side Interior',
  },
  {
    id: 'gal-ultra9-pc-mesh',
    title: 'Gaming Desktop — Thermaltake Perforated White Front Mesh',
    collection: 'Workstations & Display',
    caption:
      'Full-height precision-perforated white Thermaltake front airflow bezel engineered for unrestricted intake cooling.',
    technicalNote: 'Thermaltake High-Airflow Front Mesh · White Chassis',
    imageUrl: ULTRA9_PC_FRONT_MESH,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-gaming-u9-5060',
    origin: 'Showroom Build · Front Mesh',
  },
  {
    id: 'gal-ultra9-pc-rear',
    title: 'Gaming Desktop — Rear I/O & Expansion Architecture',
    collection: 'Workstations & Display',
    caption:
      'Rear chassis layout featuring integrated motherboard I/O shield, ventilated honeycombed exhaust, and clean multi-slot GPU mounting.',
    technicalNote: 'Ventilated Exhaust · Integrated Rear I/O · 1TB SSD',
    imageUrl: ULTRA9_PC_REAR,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-gaming-u9-5060',
    origin: 'Showroom Build · Rear Angle',
  },
  {
    id: 'gal-gaming-pc-3q',
    title: 'Assembled Gaming Desktop — Core i9-13900K & RTX 4070 Ti SUPER',
    collection: 'Workstations & Display',
    caption:
      'Custom NZXT H5 Flow RGB build equipped with Intel Core i9-13900K (24C/32T), NVIDIA GeForce RTX 4070 Ti SUPER 16 GB VRAM, 32 GB Kingston DDR5-6000, ASUS PRIME Z790-P, 1 TB NVMe SSD, and Windows 11 Pro.',
    technicalNote: 'i9-13900K · RTX 4070 Ti SUPER 16GB · 32GB DDR5-6000 · Price: 1,150,000',
    imageUrl: GAMING_PC_THREE_QUARTER,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-gaming-i9-4070tis',
    origin: 'Showroom Custom Rig · Ready Build',
  },
  {
    id: 'gal-gaming-pc-interior',
    title: 'Assembled Gaming Desktop — ASUS Z790-P & Liquid Cooling Interior',
    collection: 'Workstations & Display',
    caption:
      'Clean open-chassis interior showing the ASUS PRIME Z790-P motherboard, dual-fan 240mm AIO liquid cooler, ASUS GeForce RTX 4070 Ti SUPER 16 GB GPU, and dual Kingston DDR5-6000 RGB modules.',
    technicalNote: 'ASUS PRIME Z790-P · 240mm Liquid Cooler · 1TB Kingston NVMe SSD',
    imageUrl: GAMING_PC_INTERIOR,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-gaming-i9-4070tis',
    origin: 'Showroom Custom Rig · Internal Layout',
  },
  {
    id: 'gal-gaming-pc-front',
    title: 'Assembled Gaming Desktop — NZXT H5 Flow RGB Airflow Mesh',
    collection: 'Workstations & Display',
    caption:
      'High-airflow perforated NZXT H5 Flow RGB front mesh panel with triple ARGB intake fans tuned for sustained 24-core thermal headroom.',
    technicalNote: 'NZXT H5 Flow RGB · Triple ARGB Front Intake · Windows 11 Pro 64-bit',
    imageUrl: GAMING_PC_FRONT_MESH,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-gaming-i9-4070tis',
    origin: 'Showroom Custom Rig · Front Airflow',
  },
  {
    id: 'gal-hp-aio-front',
    title: 'HP All-in-One 24" — Front Display & Peripherals',
    collection: 'Workstations & Display',
    caption:
      '24-inch HP All-in-One desktop (Intel Core i5 13th Gen, 8GB RAM, 512GB SSD) running Windows 11 with matching white keyboard and optical mouse.',
    technicalNote: 'Core i5 13th Gen · 8GB RAM · 512GB SSD · 24" Display',
    imageUrl: HP_AIO_FRONT,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-hp-aio-24-i5',
    origin: 'Showroom Unit · Ready Stock',
  },
  {
    id: 'gal-hp-aio-side',
    title: 'HP All-in-One 24" — Core i5 13th Gen Chassis Profile',
    collection: 'Workstations & Display',
    caption:
      'Slim white micro-edge 24-inch bezel with front-firing acoustic speaker bar, brushed aluminum open-frame stand, and Intel Core i5 badge.',
    technicalNote: '24" Micro-Edge Screen · Integrated Speaker Bar · Aluminum Stand',
    imageUrl: HP_AIO_SIDE,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-hp-aio-24-i5',
    origin: 'Showroom Unit · Side Profile',
  },
  {
    id: 'gal-hp-aio-rear',
    title: 'HP All-in-One 24" — Rear I/O Ports & Pop-Up Camera',
    collection: 'Workstations & Display',
    caption:
      'Clean matte-white rear chassis with embossed HP emblem, pop-up privacy webcam, HDMI out, Gigabit Ethernet, USB ports, and matching white peripherals.',
    technicalNote: 'HDMI · RJ-45 Ethernet · USB-A Ports · Pop-Up Privacy Camera',
    imageUrl: HP_AIO_REAR,
    fallbackIcon: 'monitor',
    aspectRatio: '4:3',
    linkedProductId: 'sku-hp-aio-24-i5',
    origin: 'Showroom Unit · Rear I/O View',
  },
  {
    id: 'gal-flagship-desk',
    title: 'Flagship Architectural Workstation Setup',
    collection: 'Workstations & Display',
    caption:
      'Showroom demonstration pairing calibrated 4K IPS displays with CNC mechanical keyboards and linen executive ledgers.',
    technicalNote: 'Calibrated Delta-E < 2 · Single-cable 90W USB-C power',
    imageUrl: HERO_IMAGE,
    fallbackIcon: 'monitor',
    aspectRatio: '16:9',
    linkedProductId: 'sku-showroom-4k-hub',
    origin: 'Direct Import · Showroom Bay 01',
  },
  {
    id: 'gal-zenith-laptop',
    title: 'Zenith Pro 14 Anodized Chassis Detail',
    collection: 'Workstations & Display',
    caption:
      'Bead-blasted aluminum unibody tested for durability across corporate, NGO, and architecture studio deployments.',
    technicalNote: '1.32 kg Chassis · Dual Thunderbolt 4 · Matte Anti-Glare',
    imageUrl: LAPTOP_IMAGE,
    fallbackIcon: 'laptop',
    aspectRatio: '4:3',
    linkedProductId: 'sku-zenith-pro-14',
    origin: 'Verified Hardware Batch · Q4 2026',
  },
  {
    id: 'gal-laser-print-bay',
    title: 'High-Throughput Monochrome Print Bay',
    collection: 'Printing & Archival Paper',
    caption:
      'Enterprise duplex laser hardware paired with moisture-protected 80GSM archival A4 paper reams ready for same-day dispatch.',
    technicalNote: '40 PPM Output · 80GSM Bright White · 2,500 Sheets / Carton',
    imageUrl: PRINTER_IMAGE,
    fallbackIcon: 'printer',
    aspectRatio: '4:3',
    linkedProductId: 'sku-laserjet-pro-400',
    origin: 'Office Print Division · Addis Hub',
  },
  {
    id: 'gal-paper-gsm-plate',
    title: 'Archival Paper Caliper & Opacity Standard',
    collection: 'Printing & Archival Paper',
    caption:
      'Technical comparison of our imported 80GSM, 100GSM, and 120GSM stationery grades for duplex laser and fountain pen ink.',
    technicalNote: 'ISO 9706 Archival · 96% Opacity · Zero Feathering',
    imageUrl: '',
    fallbackIcon: 'printer',
    aspectRatio: '4:3',
    linkedProductId: 'sku-archival-a4-carton',
    origin: 'Paper Quality Lab · Specification Plate',
  },
  {
    id: 'gal-exec-stationery',
    title: 'Executive Linen & Solid Brass Desk Suite',
    collection: 'Executive Stationery',
    caption:
      'Thread-sewn linen-bound journals, balanced matte black fountain pens, and precision 30cm solid brass drafting rulers.',
    technicalNote: '120GSM Ivory Paper · Solid Brass Scale · Walnut Organizer',
    imageUrl: STATIONERY_IMAGE,
    fallbackIcon: 'pen',
    aspectRatio: '4:3',
    linkedProductId: 'sku-exec-stationery-suite',
    origin: 'Habte Signature Stationery Line',
  },
  {
    id: 'gal-pen-nib-plate',
    title: 'Precision Drafting & Nib Engineering',
    collection: 'Executive Stationery',
    caption:
      'Micro-machined stainless and iridium-tipped writing instruments curated for executive signing, drafting, and architectural notes.',
    technicalNote: '0.5mm Fine / Medium Nib · Archival Carbon Black Ink',
    imageUrl: '',
    fallbackIcon: 'pen',
    aspectRatio: '4:3',
    linkedProductId: 'sku-pilot-g2-box',
    origin: 'Writing Instruments Gallery · Bay 03',
  },
  {
    id: 'gal-mech-peripherals',
    title: 'CNC Mechanical Keyboard & Dock Assembly',
    collection: 'Import Warehouse & Peripherals',
    caption:
      'Tactile aluminum keyboards paired with multi-host ergonomic mice and high-wattage USB-C hubs for hybrid office desks.',
    technicalNote: 'Hot-Swap Tactile Switches · 8-Port Aluminum Hub',
    imageUrl: PERIPHERALS_IMAGE,
    fallbackIcon: 'keyboard',
    aspectRatio: '4:3',
    linkedProductId: 'sku-mech-key-bundle',
    origin: 'Peripherals Showcase · Studio Desk',
  },
  {
    id: 'gal-warehouse-logistics',
    title: 'Wholesale Import & Pallet Fulfillment Center',
    collection: 'Import Warehouse & Peripherals',
    caption:
      'Climate-monitored warehouse aisles stocking boxed monitors, bulk A4 cartons, and retail stationery displays for immediate dispatch.',
    technicalNote: 'Aisles A3–B4 · Barcode Verified · Retail & Wholesale Ready',
    imageUrl: WAREHOUSE_IMAGE,
    fallbackIcon: 'warehouse',
    aspectRatio: '16:9',
    linkedProductId: 'sku-archival-a4-carton',
    origin: 'Google Computer & Stationery Importer Hub',
  },
];
