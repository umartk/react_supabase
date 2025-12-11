import { useSubscription } from '../hooks/useSubscription'

interface SubscriptionBannerProps {
  itemCount: number
}

export function SubscriptionBanner({ itemCount }: SubscriptionBannerProps) {
  const { isPro, freeItemLimit, createCheckoutSession, loading } = useSubscription()

  if (loading || isPro) return null

  const isAtLimit = itemCount >= freeItemLimit
  const remaining = freeItemLimit - itemCount

  const handleUpgrade = async () => {
    await createCheckoutSession()
  }

  return (
    <div className={`subscription-banner ${isAtLimit ? 'at-limit' : ''}`}>
      <div className="banner-content">
        {isAtLimit ? (
          <>
            <span className="banner-icon">🔒</span>
            <span>You've reached the free limit of {freeItemLimit} items.</span>
          </>
        ) : (
          <>
            <span className="banner-icon">💡</span>
            <span>{remaining} free items remaining.</span>
          </>
        )}
        <button onClick={handleUpgrade} className="btn-upgrade">
          Upgrade to Pro - Unlimited Items
        </button>
      </div>
    </div>
  )
}
