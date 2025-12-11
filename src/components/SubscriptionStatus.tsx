import { useSubscription } from '../hooks/useSubscription'

export function SubscriptionStatus() {
  const { subscription, isPro, createPortalSession, createCheckoutSession, loading } = useSubscription()

  if (loading) return null

  const handleManage = async () => {
    if (isPro) {
      await createPortalSession()
    } else {
      await createCheckoutSession()
    }
  }

  return (
    <div className="subscription-status">
      <div className="plan-badge">
        {isPro ? (
          <span className="badge pro">Pro</span>
        ) : (
          <span className="badge free">Free</span>
        )}
      </div>
      {isPro && subscription?.current_period_end && (
        <span className="renewal-date">
          Renews: {new Date(subscription.current_period_end).toLocaleDateString()}
        </span>
      )}
      <button onClick={handleManage} className="btn-manage">
        {isPro ? 'Manage Subscription' : 'Upgrade to Pro'}
      </button>
    </div>
  )
}
