import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const pattern = await prisma.pattern.findUnique({
    where: { id },
  });

  if (!pattern) {
    return NextResponse.json({ error: 'Patron introuvable' }, { status: 404 });
  }

  return NextResponse.redirect(pattern.fileUrl);
}
