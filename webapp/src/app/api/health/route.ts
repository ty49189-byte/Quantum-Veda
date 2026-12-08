import { NextResponse } from 'next/server';
export const dynamic = "force-static";

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'quantum-veda-frontend',
    version: '3.0',
    timestamp: new Date().toISOString()
  });
}
