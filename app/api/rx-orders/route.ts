import { NextRequest, NextResponse } from 'next/server';

// Mock database for RX orders
let rxOrders: any[] = [
  {
    id: 'rx_order_001',
    customer_name: 'John Doe',
    customer_phone: '+255123456789',
    customer_username: 'john_doe',
    pharmacy_subdomain: 'medicare',
    items: [
      {
        productId: 'prod_001',
        name: 'Amoxicillin 250mg',
        quantity: 1,
        sellPackageId: 'pack_001',
        requiresPrescription: true
      }
    ],
    prescription_file_name: 'prescription_123456.jpg',
    prescription_file_url: '/uploads/prescriptions/prescription_123456.jpg',
    total_tzs: 5000,
    status: 'pending',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const customerToken = searchParams.get('customerToken');
    const pharmacyId = searchParams.get('pharmacyId');

    // In production, validate the token and filter by customer/pharmacy
    if (customerToken) {
      // Return orders for specific customer
      const customerOrders = rxOrders.filter(order => 
        order.customer_username === customerToken.split('_')[1] // Simple token parsing
      );
      return NextResponse.json(customerOrders);
    } else if (pharmacyId) {
      // Return orders for specific pharmacy
      const pharmacyOrders = rxOrders.filter(order => 
        order.pharmacy_subdomain === pharmacyId
      );
      return NextResponse.json(pharmacyOrders);
    } else {
      // Return all orders (for admin)
      return NextResponse.json(rxOrders);
    }
  } catch (error) {
    console.error('Error fetching RX orders:', error);
    return NextResponse.json(
      { error: 'Failed to fetch RX orders' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const authorization = request.headers.get('authorization');
    
    // Validate authorization token
    if (!authorization) {
      return NextResponse.json(
        { error: 'Authorization token required' },
        { status: 401 }
      );
    }

    // Extract customer info from token (simplified)
    const token = authorization.replace('Bearer ', '');
    const customerInfo = parseCustomerToken(token);
    
    if (!customerInfo) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 403 }
      );
    }

    // Validate required fields
    if (!body.customer_name || !body.customer_phone || !body.items || !Array.isArray(body.items)) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate prescription requirement for RX items
    const hasRxItems = body.items.some((item: any) => item.requiresPrescription);
    if (hasRxItems && !body.prescription_file_name) {
      return NextResponse.json(
        { error: 'Prescription file required for RX items' },
        { status: 400 }
      );
    }

    // Create new RX order
    const newOrder = {
      id: `rx_order_${Date.now().toString(36).substr(2, 9).toUpperCase()}`,
      customer_name: body.customer_name,
      customer_phone: body.customer_phone,
      customer_username: customerInfo.username,
      pharmacy_subdomain: body.pharmacy_subdomain || 'medicare',
      items: body.items,
      prescription_file_name: body.prescription_file_name,
      prescription_file_url: body.prescription_file_url || '',
      total_tzs: body.total_tzs || 0,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Add to mock database
    rxOrders.unshift(newOrder);

    return NextResponse.json(newOrder, { status: 201 });
  } catch (error) {
    console.error('Error creating RX order:', error);
    return NextResponse.json(
      { error: 'Failed to create RX order' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');
    const pharmacyId = searchParams.get('pharmacyId');
    
    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID required' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const authorization = request.headers.get('authorization');

    // Validate authorization
    if (!authorization) {
      return NextResponse.json(
        { error: 'Authorization token required' },
        { status: 401 }
      );
    }

    // Find and update order
    const orderIndex = rxOrders.findIndex(order => order.id === orderId);
    if (orderIndex === -1) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Update order
    const updatedOrder = {
      ...rxOrders[orderIndex],
      status: body.status,
      staff_note: body.staff_note,
      updated_at: new Date().toISOString()
    };

    rxOrders[orderIndex] = updatedOrder;

    return NextResponse.json(updatedOrder);
  } catch (error) {
    console.error('Error updating RX order:', error);
    return NextResponse.json(
      { error: 'Failed to update RX order' },
      { status: 500 }
    );
  }
}

// Helper function to parse customer token (simplified)
function parseCustomerToken(token: string) {
  try {
    // In production, use proper JWT verification
    // For now, simple token parsing
    if (token.includes('customer_')) {
      const parts = token.split('_');
      return {
        username: parts[1],
        pharmacyId: parts[2] || 'medicare'
      };
    }
    return null;
  } catch (error) {
    return null;
  }
}
