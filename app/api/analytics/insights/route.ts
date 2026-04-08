import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Mock AI insights data - in production, this would come from AI analysis
    const insights = [
      {
        type: "stock_alert",
        priority: "high",
        message: "Amoxicillin 250mg running low - only 15 units remaining",
        action: "Reorder recommended"
      },
      {
        type: "trend",
        priority: "medium",
        message: "Vitamin C sales increased by 25% this week",
        action: "Consider increasing stock"
      },
      {
        type: "pricing",
        priority: "low",
        message: "Paracetamol price is below market average",
        action: "Review pricing strategy"
      },
      {
        type: "stock_alert",
        priority: "high",
        message: "Ibuprofen 200mg out of stock",
        action: "Urgent reorder required"
      }
    ];

    return NextResponse.json(insights);
  } catch (error) {
    console.error('Error fetching AI insights:', error);
    return NextResponse.json(
      { error: 'Failed to fetch AI insights' },
      { status: 500 }
    );
  }
}
