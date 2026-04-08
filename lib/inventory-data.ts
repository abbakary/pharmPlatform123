export interface InventoryProductTemplate {
  id: string;
  name: string;
  genericName?: string;
  baseUnit: string;
  requiresPrescription: boolean;
  packagingOptions: { id: string; name: string; baseUnitsPerPackage: number }[];
  suggestedBatches?: string[];
}

export interface InventorySubCategory {
  id: string;
  name: string;
  icon: string;
  products: InventoryProductTemplate[];
}

export interface InventoryCategory {
  id: string;
  name: string;
  icon: string;
  subcategories: InventorySubCategory[];
}

export const INVENTORY_DATA: InventoryCategory[] = [
  {
    id: "cat-pain",
    name: "Painkillers",
    icon: "💊",
    subcategories: [
      {
        id: "sub-p-tab",
        name: "Tablets",
        icon: "💊",
        products: [
          {
            id: "prod-panadol-500",
            name: "Panadol 500mg",
            genericName: "Paracetamol",
            baseUnit: "tablet",
            requiresPrescription: false,
            packagingOptions: [
              { id: "strip", name: "Strip", baseUnitsPerPackage: 10 },
              { id: "box", name: "Box", baseUnitsPerPackage: 100 }
            ],
            suggestedBatches: ["BN123", "BN456"]
          },
          {
            id: "prod-diclofenac",
            name: "Diclofenac 50mg",
            genericName: "Diclofenac Sodium",
            baseUnit: "tablet",
            requiresPrescription: true,
            packagingOptions: [
              { id: "strip", name: "Strip", baseUnitsPerPackage: 10 },
              { id: "box", name: "Box", baseUnitsPerPackage: 100 }
            ]
          }
        ]
      },
      {
        id: "sub-p-syr",
        name: "Syrups",
        icon: "🧪",
        products: [
          {
            id: "prod-calpol",
            name: "Calpol 120mg/5ml",
            genericName: "Paracetamol",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box", name: "Carton of 12", baseUnitsPerPackage: 12 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: "cat-antibiotic",
    name: "Antibiotics",
    icon: "🦠",
    subcategories: [
      {
        id: "sub-a-cap",
        name: "Capsules",
        icon: "💊",
        products: [
          {
            id: "prod-amox-500",
            name: "Amoxicillin 500mg",
            genericName: "Amoxicillin Trihydrate",
            baseUnit: "capsule",
            requiresPrescription: true,
            packagingOptions: [
              { id: "strip", name: "Strip", baseUnitsPerPackage: 10 },
              { id: "box", name: "Box", baseUnitsPerPackage: 100 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: "cat-chronic",
    name: "Chronic Care",
    icon: "🫀",
    subcategories: [
      {
        id: "sub-heart",
        name: "Hypertension",
        icon: "💓",
        products: [
          {
            id: "prod-amlodipine",
            name: "Amlodipine 5mg",
            baseUnit: "tablet",
            requiresPrescription: true,
            packagingOptions: [
              { id: "strip", name: "Strip", baseUnitsPerPackage: 14 },
              { id: "box", name: "Box", baseUnitsPerPackage: 28 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: "cat-vits",
    name: "Vitamins/Supplements",
    icon: "🌿",
    subcategories: [
      {
        id: "sub-vit",
        name: "General Health",
        icon: "🍎",
        products: [
          {
            id: "prod-vit-c",
            name: "Vitamin C 500mg",
            baseUnit: "tablet",
            requiresPrescription: false,
            packagingOptions: [
              { id: "bottle", name: "Bottle of 100", baseUnitsPerPackage: 100 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: "cat-cosmetics",
    name: "Cosmetics",
    icon: "✨",
    subcategories: [
      {
        id: "sub-cos-skin",
        name: "Skin Care",
        icon: "🧴",
        products: [
          {
            id: "prod-nivea-lotion",
            name: "Nivea Body Lotion 400ml",
            genericName: "Moisturizing Lotion",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 },
              { id: "carton", name: "Carton of 24", baseUnitsPerPackage: 24 }
            ]
          },
          {
            id: "prod-nice-lovely",
            name: "Nice & Lovely Lotion 200ml",
            genericName: "Skin Lightening Moisturizer",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 },
              { id: "carton", name: "Carton of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-movit-lotion",
            name: "Movit Body Lotion 200ml",
            genericName: "Herbal Body Lotion",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          },
          {
            id: "prod-acne-cream",
            name: "Acne Cream 30g",
            genericName: "Benzoyl Peroxide Cream",
            baseUnit: "tube",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-face-serum",
            name: "Face Serum 30ml",
            genericName: "Vitamin C Serum",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          },
          {
            id: "prod-skin-light-cream",
            name: "Skin Lightening Cream 50g",
            genericName: "Hydroquinone Cream",
            baseUnit: "tube",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-vaseline",
            name: "Vaseline Petroleum Jelly 250ml",
            genericName: "Petroleum Jelly",
            baseUnit: "jar",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 },
              { id: "carton", name: "Carton of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-aloe-gel",
            name: "Aloe Vera Gel 100ml",
            genericName: "Aloe Vera Extract Gel",
            baseUnit: "tube",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-calamine",
            name: "Calamine Lotion 100ml",
            genericName: "Calamine + Zinc Oxide",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 }
            ]
          }
        ]
      },
      {
        id: "sub-cos-hair",
        name: "Hair Care",
        icon: "💇",
        products: [
          {
            id: "prod-dark-lovely",
            name: "Dark & Lovely Hair Relaxer",
            genericName: "Chemical Hair Relaxer",
            baseUnit: "pack",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 },
              { id: "carton", name: "Carton of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-hair-oil",
            name: "Hair Oil 100ml",
            genericName: "Coconut Hair Oil",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-shampoo",
            name: "Shampoo 250ml",
            genericName: "Anti-Dandruff Shampoo",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 },
              { id: "carton", name: "Carton of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-conditioner",
            name: "Hair Conditioner 250ml",
            genericName: "Moisturizing Conditioner",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          },
          {
            id: "prod-hair-food",
            name: "Hair Food 150ml",
            genericName: "Hair Nourishing Cream",
            baseUnit: "jar",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 }
            ]
          }
        ]
      },
      {
        id: "sub-cos-makeup",
        name: "Makeup & Beauty",
        icon: "💄",
        products: [
          {
            id: "prod-lip-balm",
            name: "Lip Balm SPF 15",
            genericName: "Medicated Lip Balm",
            baseUnit: "stick",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 },
              { id: "box24", name: "Box of 24", baseUnitsPerPackage: 24 }
            ]
          },
          {
            id: "prod-face-powder",
            name: "Face Powder Compact",
            genericName: "Cosmetic Face Powder",
            baseUnit: "piece",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          },
          {
            id: "prod-foundation",
            name: "Liquid Foundation 30ml",
            genericName: "Face Foundation",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          },
          {
            id: "prod-lipstick",
            name: "Lipstick (Assorted)",
            genericName: "Cosmetic Lipstick",
            baseUnit: "piece",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 },
              { id: "box24", name: "Display of 24", baseUnitsPerPackage: 24 }
            ]
          },
          {
            id: "prod-nail-polish",
            name: "Nail Polish 15ml",
            genericName: "Cosmetic Nail Lacquer",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 }
            ]
          }
        ]
      },
      {
        id: "sub-cos-sun",
        name: "Sun Protection",
        icon: "☀️",
        products: [
          {
            id: "prod-sunscreen-30",
            name: "Sunscreen SPF 30 100ml",
            genericName: "UV Protection Lotion SPF 30",
            baseUnit: "tube",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 },
              { id: "carton", name: "Carton of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-sunscreen-50",
            name: "Sunscreen SPF 50 100ml",
            genericName: "UV Protection Lotion SPF 50",
            baseUnit: "tube",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          },
          {
            id: "prod-sunblock",
            name: "Sunblock Lotion 150ml",
            genericName: "Physical Sunblock",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          },
          {
            id: "prod-after-sun",
            name: "After Sun Soothing Gel 100ml",
            genericName: "Aloe After-Sun Gel",
            baseUnit: "tube",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 }
            ]
          }
        ]
      },
      {
        id: "sub-cos-baby",
        name: "Baby & Kids Care",
        icon: "👶",
        products: [
          {
            id: "prod-baby-oil",
            name: "Baby Oil 200ml",
            genericName: "Mineral Oil Baby Formula",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 },
              { id: "carton", name: "Carton of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-baby-powder",
            name: "Baby Powder 200g",
            genericName: "Talcum-Free Baby Powder",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          },
          {
            id: "prod-baby-lotion",
            name: "Baby Lotion 200ml",
            genericName: "Gentle Baby Moisturizer",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          },
          {
            id: "prod-diaper-cream",
            name: "Diaper Rash Cream 50g",
            genericName: "Zinc Oxide Barrier Cream",
            baseUnit: "tube",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box12", name: "Box of 12", baseUnitsPerPackage: 12 }
            ]
          },
          {
            id: "prod-baby-shampoo",
            name: "Baby Shampoo 200ml",
            genericName: "Tear-Free Baby Shampoo",
            baseUnit: "bottle",
            requiresPrescription: false,
            packagingOptions: [
              { id: "box6", name: "Box of 6", baseUnitsPerPackage: 6 }
            ]
          }
        ]
      }
    ]
  }
];
