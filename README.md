# Supabase React App with Stripe Subscriptions

A full-stack React + Supabase application with authentication, Row Level Security (RLS), and Stripe subscription billing using Supabase Edge Functions.

## Features

- Email/password authentication (sign-up, login, logout)
- Protected routes with session persistence
- CRUD operations for user-owned items
- Row Level Security ensuring users can only access their own data
- **Stripe Subscriptions**: Free tier (5 items) and Pro tier (unlimited)
- Stripe Customer Portal for subscription management
- **Serverless**: All backend logic runs on Supabase Edge Functions

## Project Structure

```
├── src/
│   ├── components/
│   │   ├── Dashboard.tsx         # Main dashboard with items CRUD
│   │   ├── Login.tsx             # Login form
│   │   ├── Signup.tsx            # Sign-up form
│   │   ├── ProtectedRoute.tsx
│   │   ├── SubscriptionBanner.tsx # Upgrade prompt
│   │   └── SubscriptionStatus.tsx # Plan badge & manage button
│   ├── contexts/
│   │   └── AuthContext.tsx       # Auth state management
│   ├── hooks/
│   │   ├── useItems.ts           # Items CRUD hook
│   │   └── useSubscription.ts    # Subscription state & Stripe actions
│   ├── lib/
│   │   └── supabase.ts           # Supabase client
│   └── types/
│       └── database.ts           # TypeScript types
├── supabase/
│   ├── functions/
│   │   ├── create-checkout/      # Stripe Checkout session
│   │   ├── create-portal/        # Stripe Customer Portal
│   │   └── stripe-webhook/       # Stripe webhook handler
│   └── schema.sql                # Database schema + RLS policies
└── .env.example
```

## Setup Instructions

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be provisioned

### 2. Set Up Database

1. Go to SQL Editor in your Supabase dashboard
2. Copy the contents of `supabase/schema.sql` and run it
3. This creates the `items` and `subscriptions` tables with RLS policies

### 3. Set Up Stripe

1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Create a Product with a recurring Price in the Stripe Dashboard
3. Note your Price ID (starts with `price_`)

### 4. Deploy Supabase Edge Functions

Install Supabase CLI:
```bash
npm install -g supabase
```

Login and link your project:
```bash
supabase login
supabase link --project-ref your-project-ref
```

Set Edge Function secrets:
```bash
supabase secrets set STRIPE_SECRET_KEY=sk_test_xxx
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_xxx
supabase secrets set STRIPE_PRICE_ID=price_xxx
supabase secrets set FRONTEND_URL=https://your-app.com
```

Deploy functions:
```bash
supabase functions deploy create-checkout
supabase functions deploy create-portal
supabase functions deploy stripe-webhook
```

### 5. Configure Stripe Webhook

1. Go to Stripe Dashboard > Developers > Webhooks
2. Add endpoint: `https://your-project-ref.supabase.co/functions/v1/stripe-webhook`
3. Select events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Copy the signing secret to `STRIPE_WEBHOOK_SECRET`

### 6. Configure Frontend Environment

```bash
cp .env.example .env
```

Update `.env`:
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anon key

### 7. Install & Run

```bash
npm install
npm run dev
```

App available at `http://localhost:5173`

### 8. Test Locally (Optional)

For local Edge Function testing:
```bash
supabase start
supabase functions serve
```

Forward Stripe webhooks locally:
```bash
stripe listen --forward-to localhost:54321/functions/v1/stripe-webhook
```

## Row Level Security

The `items` table:
- Users can only CRUD their own items (`auth.uid() = user_id`)

The `subscriptions` table:
- Users can only view their own subscription
- Only Edge Functions (service role) can modify subscriptions

## Subscription Tiers

| Feature | Free | Pro |
|---------|------|-----|
| Items | 5 max | Unlimited |
| Price | $0 | $9.99/month |

## API Usage

### Subscription Hook

```tsx
import { useSubscription } from './hooks/useSubscription'

function MyComponent() {
  const { 
    subscription, 
    isPro, 
    freeItemLimit,
    createCheckoutSession,  // Redirect to Stripe Checkout
    createPortalSession     // Redirect to Customer Portal
  } = useSubscription()
}
```

## Production Deployment

1. Build: `npm run build`
2. Deploy `dist` to Vercel/Netlify
3. Update `FRONTEND_URL` secret to production URL
4. Use production Stripe keys (pk_live_, sk_live_)
5. Update Stripe webhook to production function URL
