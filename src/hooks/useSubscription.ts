import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import type { Subscription } from '../types/database'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'
const FREE_ITEM_LIMIT = 5

export function useSubscription() {
  const { user } = useAuth()
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchSubscription = useCallback(async () => {
    if (!user) {
      setSubscription(null)
      setLoading(false)
      return
    }

    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!error && data) {
      setSubscription(data)
    }
    setLoading(false)
  }, [user])

  useEffect(() => {
    fetchSubscription()
  }, [fetchSubscription])

  const isPro = subscription?.plan === 'pro' && subscription?.status === 'active'

  const createCheckoutSession = async () => {
    if (!user) return { error: 'Not authenticated' }

    try {
      const response = await fetch(`${API_URL}/create-checkout-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          email: user.email,
        }),
      })

      const data = await response.json()
      if (data.url) {
        window.location.href = data.url
      }
      return { error: null }
    } catch (err) {
      return { error: 'Failed to create checkout session' }
    }
  }

  const createPortalSession = async () => {
    if (!user || !subscription?.stripe_customer_id) {
      return { error: 'No subscription found' }
    }

    try {
      const response = await fetch(`${API_URL}/create-portal-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: subscription.stripe_customer_id,
        }),
      })

      const data = await response.json()
      if (data.url) {
        window.location.href = data.url
      }
      return { error: null }
    } catch (err) {
      return { error: 'Failed to create portal session' }
    }
  }

  return {
    subscription,
    loading,
    isPro,
    freeItemLimit: FREE_ITEM_LIMIT,
    createCheckoutSession,
    createPortalSession,
    refetch: fetchSubscription,
  }
}
