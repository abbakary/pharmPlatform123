import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Mock stock alerts data - replace with real database query
    const stockAlerts = [
      {
        id: '1',
        type: 'low_stock',
        priority: 'high',
        message: 'Paracetamol 500mg running low - only 25 units remaining',
        action: 'Reorder recommended',
        product_id: 'prod_001',
        product_name: 'Paracetamol 500mg',
        current_stock: 25,
        threshold: 30,
        created_at: new Date().toISOString()
      },
      {
        id: '2',
        type: 'expiry_warning',
        priority: 'medium',
        message: 'Amoxicillin 250mg expiring in 15 days',
        action: 'Plan clearance sale',
        product_id: 'prod_002',
        product_name: 'Amoxicillin 250mg',
        expiry_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date().toISOString()
      },
      {
        id: '3',
        type: 'out_of_stock',
        priority: 'critical',
        message: 'Ibuprofen 200mg is out of stock',
        action: 'Urgent reorder required',
        product_id: 'prod_003',
        product_name: 'Ibuprofen 200mg',
        current_stock: 0,
        threshold: 10,
        created_at: new Date().toISOString()
      }
    ];

    return NextResponse.json(stockAlerts);
  } catch (error) {
    console.error('Error fetching stock alerts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stock alerts' },
      { status: 500 }
    );
  }
}
