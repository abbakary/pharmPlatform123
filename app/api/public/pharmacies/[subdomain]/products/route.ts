import { NextRequest, NextResponse } from 'next/server';

// This would typically fetch from a database based on the subdomain
// For now, we'll return mock data for any subdomain

export async function GET(
  request: NextRequest,
  { params }: { params: { subdomain: string } }
) {
  try {
    const { subdomain } = params;
    
    // Mock products data - in production, this would be filtered by subdomain
    const products = [
      {
        id: 'prod_001',
        name: 'Paracetamol 500mg',
        generic_name: 'Acetaminophen 500mg',
        category: 'Pain Relief',
        subcategory: 'Analgesics',
        base_unit: 'tablet',
        requires_prescription: false,
        image: '/placeholder.svg',
        packaging_levels: [
          { level: 1, name: 'tablet', quantity: 1, price: 50 },
          { level: 2, name: 'strip', quantity: 10, price: 500 },
          { level: 3, name: 'box', quantity: 100, price: 5000 }
        ],
        stock: 150,
        price: 50,
        batches: [
          {
            id: 'batch_001',
            batchNo: 'PAR2024001',
            expiryDate: '2025-12-31',
            quantity: 100,
            buyPrice: 30,
            sellPrice: 50
          }
        ],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 'prod_002',
        name: 'Amoxicillin 250mg',
        generic_name: 'Amoxicillin Trihydrate 250mg',
        category: 'Antibiotics',
        subcategory: 'Penicillins',
        base_unit: 'capsule',
        requires_prescription: true,
        image: '/placeholder.svg',
        packaging_levels: [
          { level: 1, name: 'capsule', quantity: 1, price: 100 },
          { level: 2, name: 'strip', quantity: 10, price: 1000 },
          { level: 3, name: 'box', quantity: 50, price: 5000 }
        ],
        stock: 25,
        price: 100,
        batches: [
          {
            id: 'batch_002',
            batchNo: 'AMX2024001',
            expiryDate: '2024-08-15',
            quantity: 25,
            buyPrice: 60,
            sellPrice: 100
          }
        ],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    // In production, you would:
    // 1. Find the pharmacy by subdomain
    // 2. Get products specific to that pharmacy
    // 3. Return only products that should be visible to customers

    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching public products:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}
