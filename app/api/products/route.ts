import { NextRequest, NextResponse } from 'next/server';

// Mock database - in production, this would be a real database
let products: any[] = [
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

export async function GET(request: NextRequest) {
  try {
    // Return all products
    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate required fields
    if (!body.name) {
      return NextResponse.json(
        { error: 'Product name is required' },
        { status: 400 }
      );
    }

    // Create new product
    const newProduct = {
      id: `prod_${Date.now().toString(36).substr(2, 9).toUpperCase()}`,
      name: body.name,
      generic_name: body.generic_name || '',
      category: body.category || 'Other',
      subcategory: body.subcategory || 'Other',
      base_unit: body.base_unit || 'tablet',
      requires_prescription: body.requires_prescription || false,
      packaging_levels: body.packaging_levels || [],
      stock: body.stock || 0,
      price: body.price || 0,
      image: body.image || '',
      batches: body.batches || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Add to products array
    products.unshift(newProduct);

    return NextResponse.json(newProduct, { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    const body = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
    }

    // Find and update product
    const productIndex = products.findIndex(p => p.id === id);
    if (productIndex === -1) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Update product fields
    const updatedProduct = {
      ...products[productIndex],
      ...body,
      updated_at: new Date().toISOString()
    };

    products[productIndex] = updatedProduct;

    return NextResponse.json(updatedProduct);
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json(
      { error: 'Failed to update product' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();

    if (!id) {
      return NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
    }

    // Find and delete product
    const productIndex = products.findIndex(p => p.id === id);
    if (productIndex === -1) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Remove product
    products.splice(productIndex, 1);

    return NextResponse.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { error: 'Failed to delete product' },
      { status: 500 }
    );
  }
}
