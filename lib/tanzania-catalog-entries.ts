/**
 * Tanzania-focused master names for search / quick add (merged into global catalog).
 * Categories: medicines, cosmetics, supplements, personal_care
 */
export const TANZANIA_CATALOG_ENTRIES: Array<{
  name: string;
  category: "medicines" | "cosmetics" | "supplements" | "personal_care";
  suggestedRx?: boolean;
}> = [
  // Pain / fever
  { name: "Paracetamol 500mg (generic)", category: "medicines" },
  { name: "Panadol", category: "medicines" },
  { name: "Brufen", category: "medicines" },
  { name: "Diclofenac 50mg", category: "medicines" },
  { name: "Aspirin 75mg", category: "medicines" },
  // Cold & flu
  { name: "Flucold", category: "medicines" },
  { name: "Actifed", category: "medicines" },
  { name: "Piriton (Chlorpheniramine)", category: "medicines" },
  { name: "Benylin", category: "medicines" },
  { name: "Coflin Syrup", category: "medicines" },
  // Malaria
  { name: "Coartem", category: "medicines", suggestedRx: true },
  { name: "Artefan", category: "medicines", suggestedRx: true },
  { name: "Fansidar", category: "medicines", suggestedRx: true },
  { name: "Quinine tablets", category: "medicines", suggestedRx: true },
  { name: "Quinine injection", category: "medicines", suggestedRx: true },
  // Antibiotics
  { name: "Augmentin", category: "medicines", suggestedRx: true },
  // Stomach / ulcers
  { name: "Gaviscon", category: "medicines" },
  { name: "Gelusil", category: "medicines" },
  { name: "Antacid suspension", category: "medicines" },
  // Children
  { name: "Paracetamol Syrup", category: "medicines" },
  { name: "ORS Sachets", category: "medicines" },
  { name: "Vitamin Syrup", category: "supplements" },
  // Chronic
  { name: "Losartan", category: "medicines", suggestedRx: true },
  { name: "Atenolol", category: "medicines", suggestedRx: true },
  // Topical
  { name: "Clotrimazole Cream", category: "medicines" },
  { name: "Betadine Solution", category: "medicines" },
  { name: "Antibiotic ointment", category: "medicines", suggestedRx: true },
  // Body lotions — cosmetics
  { name: "Nivea Lotion", category: "cosmetics" },
  { name: "Nice & Lovely Lotion", category: "cosmetics" },
  { name: "Movit Lotion", category: "cosmetics" },
  // Skin treatment
  { name: "Acne Cream", category: "cosmetics" },
  { name: "Face Serum", category: "cosmetics" },
  { name: "Skin Lightening Cream", category: "cosmetics" },
  // Sun
  { name: "Sunscreen SPF 30", category: "cosmetics" },
  { name: "Sunblock lotion", category: "cosmetics" },
  // Hair
  { name: "Dark & Lovely", category: "cosmetics" },
  { name: "Hair Relaxer", category: "cosmetics" },
  { name: "Hair Oil", category: "cosmetics" },
  { name: "Shampoo (generic)", category: "cosmetics" },
  // Beauty
  { name: "Lip Balm", category: "cosmetics" },
  { name: "Face Powder", category: "cosmetics" },
  { name: "Foundation", category: "cosmetics" },
  // Supplements
  { name: "Vitamin C", category: "supplements" },
  { name: "Multivitamins", category: "supplements" },
  { name: "Omega 3", category: "supplements" },
  { name: "Iron tablets", category: "supplements" },
  { name: "Calcium", category: "supplements" },
  // Personal care
  { name: "Colgate Toothpaste", category: "personal_care" },
  { name: "Sensodyne", category: "personal_care" },
  { name: "Toothbrush", category: "personal_care" },
  { name: "Dettol Soap", category: "personal_care" },
  { name: "Dove Soap", category: "personal_care" },
];
