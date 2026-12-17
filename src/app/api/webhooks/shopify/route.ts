import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const hmacHeader = req.headers.get('x-shopify-hmac-sha256');
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET || '';

  const generatedHash = crypto
    .createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('base64');

  if (hmacHeader !== generatedHash) {
    return NextResponse.json({ error: 'Signature invalide' }, { status: 401 });
  }

  const data = JSON.parse(rawBody);
  const topic = req.headers.get('x-shopify-topic');

  if (topic === 'orders/paid' || topic === 'subscription_contracts/create') {
    const email = data.email || data.customer?.email;
    const shopifyCustomerId = String(data.customer?.id || '');
    const name = data.customer?.first_name || 'Membre Couture';

    if (email) {
      const subscriptionEndsAt = new Date();
      subscriptionEndsAt.setDate(subscriptionEndsAt.getDate() + 31);

      const existingUser = await prisma.user.findUnique({ where: { email } });

      if (existingUser) {
        await prisma.user.update({
          where: { email },
          data: { isSubscribed: true, subscriptionEndsAt, shopifyCustomerId },
        });
      } else {
        const tempPassword = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
        await prisma.user.create({
          data: {
            email,
            name,
            password: tempPassword,
            isSubscribed: true,
            subscriptionEndsAt,
            shopifyCustomerId,
          },
        });
      }
    }
  }

  if (topic === 'subscription_contracts/update' && data.status === 'CANCELLED') {
    const shopifyCustomerId = String(data.customer?.id || '');
    if (shopifyCustomerId) {
      await prisma.user.updateMany({
        where: { shopifyCustomerId },
        data: { isSubscribed: false },
      });
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
