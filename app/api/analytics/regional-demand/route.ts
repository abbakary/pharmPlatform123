import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Mock regional demand data - in production, this would come from geographic analysis
    const regionalDemand = {
      region: "Dar es Salaam",
      topCategories: ["Pain Relief", "Antibiotics", "Vitamins", "Cold & Flu", "First Aid"],
      demandIndex: 85.7,
      growthRate: "+12.3%",
      hotspots: [
        {
          lat: -6.8,
          lng: 39.2,
          intensity: 0.85,
          product_name: "Paracetamol 500mg",
          demand_score: 92,
          zone: "City Center District",
          price: 2500,
          currency: "TZS",
          sales_count: 245
        },
        {
          lat: -6.79,
          lng: 39.21,
          intensity: 0.72,
          product_name: "Amoxicillin 250mg",
          demand_score: 78,
          zone: "Kinondoni Zone",
          price: 4200,
          currency: "TZS",
          sales_count: 189
        },
        {
          lat: -6.81,
          lng: 39.19,
          intensity: 0.68,
          product_name: "Vitamin C 500mg",
          demand_score: 71,
          zone: "Temeke District",
          price: 3800,
          currency: "TZS",
          sales_count: 156
        },
        {
          lat: -6.78,
          lng: 39.22,
          intensity: 0.59,
          product_name: "Ibuprofen 200mg",
          demand_score: 65,
          zone: "Ilala District",
          price: 1800,
          currency: "TZS",
          sales_count: 124
        },
        {
          lat: -6.82,
          lng: 39.18,
          intensity: 0.55,
          product_name: "Cough Syrup",
          demand_score: 61,
          zone: "Ubungo District",
          price: 5500,
          currency: "TZS",
          sales_count: 98
        }
      ],
      topProducts: [
        { rank: 1, name: "Paracetamol 500mg", note: "High demand in city center", price: 2500 },
        { rank: 2, name: "Amoxicillin 250mg", note: "Consistent demand across regions", price: 4200 },
        { rank: 3, name: "Vitamin C 500mg", note: "Seasonal demand increase", price: 3800 }
      ]
    };

    return NextResponse.json(regionalDemand);
  } catch (error) {
    console.error('Error fetching regional demand:', error);
    return NextResponse.json(
      { error: 'Failed to fetch regional demand' },
      { status: 500 }
    );
  }
}
