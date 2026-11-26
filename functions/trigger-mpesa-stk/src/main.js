import { Client, Databases, ID } from 'node-appwrite';

const PLANS = {
  TENANT_UNLOCK: { amount: 50, narrative: 'Tenant Contact Unlock (30 Days)' },
  HOST_FEATURED_REEL: { amount: 1000, narrative: 'Host Featured Reel (30 Days)' },
};

function normalizeKenyanPhone(phone) {
  const cleaned = String(phone).replace(/\s+/g, '').replace(/^\+/, '');
  if (cleaned.startsWith('07') || cleaned.startsWith('01')) {
    return '254' + cleaned.slice(1);
  }
  return cleaned;
}

export default async ({ req, res, log, error }) => {
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const { planType, phoneNumber } = body || {};
    // Only trust the signed-in user Appwrite attaches, never a userId sent by the browser.
    const userId = req.headers['x-appwrite-user-id'];

    if (!userId || !planType || !phoneNumber || !PLANS[planType]) {
      return res.json({ success: false, message: 'Invalid userId, planType, or phoneNumber.' }, 400);
    }

    const formattedPhone = normalizeKenyanPhone(phoneNumber);
    if (!/^254(7|1)\d{8}$/.test(formattedPhone)) {
      return res.json({ success: false, message: 'Enter a valid Kenyan M-Pesa number (e.g. 0712345678).' }, 400);
    }

    const plan = PLANS[planType];
    const apiRef = `SUB_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    const client = new Client()
      .setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT)
      .setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID)
      .setKey(process.env.APPWRITE_API_KEY);

    const databases = new Databases(client);
    const databaseId = process.env.APPWRITE_DATABASE_ID || process.env.DATABASE_ID;

    if (!databaseId || !process.env.APPWRITE_API_KEY) {
      error('Missing APPWRITE_DATABASE_ID/DATABASE_ID or APPWRITE_API_KEY.');
      return res.json({ success: false, message: 'Payment database access is not configured.' }, 500);
    }
    if (!process.env.INTASEND_SECRET_KEY) {
      error('Missing INTASEND_SECRET_KEY.');
      return res.json({ success: false, message: 'M-Pesa payment credentials are not configured.' }, 500);
    }

    const paymentDoc = await databases.createDocument(databaseId, 'payments', ID.unique(), {
      user_id: userId,
      plan_type: planType,
      amount: plan.amount,
      phone_number: formattedPhone,
      api_ref: apiRef,
      status: 'PENDING',
    });

    const intasendUrl = process.env.INTASEND_STK_URL || 'https://payment.intasend.com/api/v1/payment/mpesa-stk-push/';
    const intasendRes = await fetch(intasendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.INTASEND_SECRET_KEY}`,
      },
      body: JSON.stringify({
        amount: plan.amount,
        phone_number: formattedPhone,
        api_ref: apiRef,
        narrative: plan.narrative,
      }),
    });

    const intasendData = await intasendRes.json();

    if (!intasendRes.ok) {
      error(`IntaSend error: ${JSON.stringify(intasendData)}`);
      await databases.updateDocument(databaseId, 'payments', paymentDoc.$id, { status: 'FAILED' });
      return res.json({ success: false, message: 'Failed to send M-Pesa prompt.' }, 502);
    }

    log(`STK push sent for ${apiRef}`);
    return res.json({
      success: true,
      paymentDocumentId: paymentDoc.$id,
      apiRef,
    });
  } catch (err) {
    error(err.message);
    return res.json({ success: false, message: 'Server error initiating payment.' }, 500);
  }
};

