import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

// In-memory storage for prescription records (in production, use a database)
const prescriptionRecords = new Map<string, {
  id: string;
  originalFileName: string;
  savedFileName: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  customerToken: string;
  pharmacySubdomain: string;
  uploadedAt: string;
}>();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const customerToken = formData.get('customerToken') as string;
    const pharmacySubdomain = formData.get('pharmacySubdomain') as string;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (!customerToken) {
      return NextResponse.json(
        { error: 'Customer token required' },
        { status: 401 }
      );
    }

    if (!pharmacySubdomain) {
      return NextResponse.json(
        { error: 'Pharmacy subdomain required' },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only images (JPEG, PNG) and PDF are allowed' },
        { status: 400 }
      );
    }

    // Validate file size (max 20MB)
    const maxSize = 20 * 1024 * 1024; // 20MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 20MB' },
        { status: 400 }
      );
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), 'uploads', 'prescriptions');
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // Directory might already exist, ignore error
    }

    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const fileExtension = file.name.split('.').pop();
    const fileName = `prescription_${timestamp}_${randomString}.${fileExtension}`;
    const filePath = join(uploadsDir, fileName);

    // Save file to disk
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Verify file was saved
    if (!existsSync(filePath)) {
      return NextResponse.json(
        { error: 'Failed to save file' },
        { status: 500 }
      );
    }

    // Generate prescription ID
    const prescriptionId = `rx_${timestamp}_${randomString}`;

    // Store prescription record
    const prescriptionRecord = {
      id: prescriptionId,
      originalFileName: file.name,
      savedFileName: fileName,
      fileUrl: `/uploads/prescriptions/${fileName}`,
      fileSize: file.size,
      fileType: file.type,
      customerToken,
      pharmacySubdomain,
      uploadedAt: new Date().toISOString()
    };

    prescriptionRecords.set(prescriptionId, prescriptionRecord);

    console.log(`Prescription uploaded: ${prescriptionId} for pharmacy: ${pharmacySubdomain}`);
    
    return NextResponse.json({
      success: true,
      prescriptionId,
      fileName: file.name,
      savedFileName: fileName,
      fileUrl: prescriptionRecord.fileUrl,
      fileSize: file.size,
      fileType: file.type,
      uploadedAt: prescriptionRecord.uploadedAt
    });

  } catch (error) {
    console.error('Prescription upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload prescription' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Prescription upload endpoint',
    usage: 'POST with FormData containing file, customerToken, and pharmacySubdomain',
    stats: {
      totalUploads: prescriptionRecords.size,
      supportedFormats: ['JPEG', 'PNG', 'PDF'],
      maxFileSize: '10MB'
    }
  });
}
