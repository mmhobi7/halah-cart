import { NextRequest, NextResponse } from 'next/server';
import { getCodesNearLocation, createCode } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const lat = parseFloat(searchParams.get('lat') || '');
    const lng = parseFloat(searchParams.get('lng') || '');
    const radius = parseFloat(searchParams.get('radius') || '5');

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json(
        { error: 'Invalid latitude or longitude' },
        { status: 400 }
      );
    }

    const codes = getCodesNearLocation(lat, lng, radius);
    return NextResponse.json({ codes });
  } catch (error) {
    console.error('Error fetching codes:', error);
    return NextResponse.json(
      { error: 'Failed to fetch codes' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { lat, lng, address, code, note } = body;

    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !address ||
      typeof address !== 'string' ||
      !code ||
      typeof code !== 'string'
    ) {
      return NextResponse.json(
        { error: 'Missing or invalid required fields: lat, lng, address, code' },
        { status: 400 }
      );
    }

    const newCode = createCode({
      lat,
      lng,
      address: address.trim(),
      code: code.trim(),
      note: note?.trim() || undefined,
    });

    return NextResponse.json({ code: newCode }, { status: 201 });
  } catch (error) {
    console.error('Error creating code:', error);
    return NextResponse.json(
      { error: 'Failed to create code' },
      { status: 500 }
    );
  }
}
