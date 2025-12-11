# Supabase React App with Stripe Subscriptions

A full-stack React + Supabase application with authentication, Row Level Security (RLS), and Stripe subscription billing.

## Features

- Email/password authentication (sign-up, login, logout)
- Protected routes with session persistence
- CRUD operations for user-owned items
- Row Level Security ensuring users can only access their own data
- **Stripe Subscriptions**: Free tier (5 items) and Pro tier (unlimited)
- Stripe Customer Portal for subscription management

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
│   ├── types/
│   │   └── database.ts           # TypeScript types
│   ├── App.tsx
│   ├── App.css
│   ├── main.tsx
│   └── index.css
├── server/                        # Stripe backend
│   ├── index.js                   # Express server with Stripe endpoints
│   ├── package.json
│   └── .env.example
├── supabase/
│   └── schema.sql                 # Database schema + RLS policies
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
4. Set up a webhook endpoint pointing to `http://your-server/webhook` with these events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

### 4. Configure Environment

**Frontend (.env):**
```bash
cp .env.example .env
```
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anon key
- `VITE_STRIPE_PUBLISHABLE_KEY`: Stripe publishable key (pk_test_...)
- `VITE_API_URL`: Backend URL (http://localhost:3001)

**Backend (server/.env):**
```bash
cp server/.env.example server/.env
```
- `STRIPE_SECRET_KEY`: Stripe secret key (sk_test_...)
- `STRIPE_WEBHOOK_SECRET`: Webhook signing secret (whsec_...)
- `STRIPE_PRICE_ID`: Your subscription price ID
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key (for backend)

### 5. Install Dependencies

```bash
# Frontend
npm install

# Backend
cd server && npm install
```

### 6. Run Development Servers

```bash
# Terminal 1 - Frontend
npm run dev

# Terminal 2 - Backend
cd server && npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`

### 7. Test Webhooks Locally

Use Stripe CLI to forward webhooks:
```bash
stripe listen --forward-to localhost:3001/webhook
```

## Authentication Flow

1. New users sign up with email/password
2. Supabase sends a confirmation email (configurable in dashboard)
3. After confirmation, users can log in
4. Session is persisted in localStorage automatically
5. Protected routes redirect unauthenticated users to login

## Row Level Security

The `items` table has RLS enabled with these policies:

- **SELECT**: Users can only view their own items (`auth.uid() = user_id`)
- **INSERT**: Users can only create items with their own user_id
- **UPDATE**: Users can only update their own items
- **DELETE**: Users can only delete their own items

The `subscriptions` table:
- Users can only view their own subscription
- Only the backend (service role) can modify subscriptions

This ensures data isolation at the database level, regardless of frontend code.

## Subscription Tiers

| Feature | Free | Pro |
|---------|------|-----|
| Items | 5 max | Unlimited |
| Price | $0 | $9.99/month |

Free users see an upgrade banner when approaching or at their limit.

## API Usage

### Auth Context

```tsx
import { useAuth } from './contexts/AuthContext'

function MyComponent() {
  const { user, signIn, signUp, signOut, loading } = useAuth()
  // ...
}
```

### Items Hook

```tsx
import { useItems } from './hooks/useItems'

function MyComponent() {
  const { items, loading, createItem, deleteItem, updateItem } = useItems()
  // ...
}
```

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
  // ...
}
```

## Production Deployment

1. Build the frontend: `npm run build`
2. Deploy the `dist` folder to your hosting provider (Vercel, Netlify, etc.)
3. Deploy the `server` folder to a Node.js host (Railway, Render, Fly.io, etc.)
4. Update environment variables:
   - Set `VITE_API_URL` to your production backend URL
   - Set `FRONTEND_URL` in server to your production frontend URL
   - Use production Stripe keys (pk_live_, sk_live_)
5. Update Stripe webhook endpoint to your production server URL
