import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const app = express()
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173'
const PRICE_ID = process.env.STRIPE_PRICE_ID

// CORS for frontend
app.use(cors({ origin: FRONTEND_URL }))

// Webhook needs raw body
app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature']
  let event

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    )
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message)
    return res.status(400).send(`Webhook Error: ${err.message}`)
  }

  // Handle subscription events
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object
      const userId = session.metadata.userId
      const customerId = session.customer
      const subscriptionId = session.subscription

      // Get subscription details
      const subscription = await stripe.subscriptions.retrieve(subscriptionId)

      await supabase
        .from('subscriptions')
        .update({
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          status: 'active',
          plan: 'pro',
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)

      console.log(`Subscription activated for user ${userId}`)
      break
    }

    case 'customer.subscription.updated': {
      const subscription = event.data.object
      const status = subscription.status === 'active' ? 'active' : 
                     subscription.status === 'past_due' ? 'past_due' : 'canceled'

      await supabase
        .from('subscriptions')
        .update({
          status,
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', subscription.id)

      console.log(`Subscription ${subscription.id} updated to ${status}`)
      break
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object

      await supabase
        .from('subscriptions')
        .update({
          status: 'canceled',
          plan: 'free',
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', subscription.id)

      console.log(`Subscription ${subscription.id} canceled`)
      break
    }
  }

  res.json({ received: true })
})

// JSON parsing for other routes
app.use(express.json())

// Create Stripe Checkout session
app.post('/create-checkout-session', async (req, res) => {
  const { userId, email } = req.body

  if (!userId || !email) {
    return res.status(400).json({ error: 'Missing userId or email' })
  }

  try {
    const session = await stripe.checkout.sessions.create({
      customer_email: email,
      mode: 'subscription',
      line_items: [{ price: PRICE_ID, quantity: 1 }],
      success_url: `${FRONTEND_URL}/dashboard?success=true`,
      cancel_url: `${FRONTEND_URL}/dashboard?canceled=true`,
      metadata: { userId },
    })

    res.json({ url: session.url })
  } catch (err) {
    console.error('Checkout error:', err)
    res.status(500).json({ error: err.message })
  }
})

// Create Stripe Customer Portal session
app.post('/create-portal-session', async (req, res) => {
  const { customerId } = req.body

  if (!customerId) {
    return res.status(400).json({ error: 'Missing customerId' })
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${FRONTEND_URL}/dashboard`,
    })

    res.json({ url: session.url })
  } catch (err) {
    console.error('Portal error:', err)
    res.status(500).json({ error: err.message })
  }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Stripe server running on port ${PORT}`)
})
