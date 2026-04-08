import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Mock dashboard stats data - in production, this would come from a database
    const stats = {
      today_sales: 125000, // TZS
      total_products: 156,
      low_stock_count: 8,
      active_orders: 23,
      total_customers: 89,
      weekly_revenue: [
        { day: 'Mon', revenue: 85000 },
        { day: 'Tue', revenue: 92000 },
        { day: 'Wed', revenue: 78000 },
        { day: 'Thu', revenue: 110000 },
        { day: 'Fri', revenue: 125000 },
        { day: 'Sat', revenue: 95000 },
        { day: 'Sun', revenue: 88000 }
      ]
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard stats' },
      { status: 500 }
    );
  }
}
