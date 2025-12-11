import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useItems } from '../hooks/useItems'
import { useSubscription } from '../hooks/useSubscription'
import { SubscriptionBanner } from './SubscriptionBanner'
import { SubscriptionStatus } from './SubscriptionStatus'

export function Dashboard() {
  const { user, signOut } = useAuth()
  const { items, loading, error, createItem, deleteItem } = useItems()
  const { isPro, freeItemLimit } = useSubscription()
  const [newContent, setNewContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const canAddMore = isPro || items.length < freeItemLimit

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const handleCreateItem = async (e: FormEvent) => {
    e.preventDefault()
    if (!newContent.trim() || !canAddMore) return

    setSubmitting(true)
    const { error } = await createItem(newContent.trim())
    if (!error) {
      setNewContent('')
    }
    setSubmitting(false)
  }

  const handleDeleteItem = async (id: string) => {
    await deleteItem(id)
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>My Items</h1>
        <div className="user-info">
          <SubscriptionStatus />
          <span>{user?.email}</span>
          <button onClick={handleSignOut} className="btn-secondary">
            Sign Out
          </button>
        </div>
      </header>

      <SubscriptionBanner itemCount={items.length} />

      <main className="dashboard-main">
        <form onSubmit={handleCreateItem} className="create-form">
          <input
            type="text"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder={canAddMore ? "Enter new item content..." : "Upgrade to Pro to add more items"}
            disabled={submitting || !canAddMore}
          />
          <button type="submit" disabled={submitting || !newContent.trim() || !canAddMore}>
            {submitting ? 'Adding...' : 'Add Item'}
          </button>
        </form>

        {error && <div className="error">{error}</div>}

        {loading ? (
          <div className="loading">Loading items...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No items yet. Create your first item above!</p>
          </div>
        ) : (
          <ul className="items-list">
            {items.map((item) => (
              <li key={item.id} className="item">
                <span className="item-content">{item.content}</span>
                <span className="item-date">
                  {new Date(item.created_at).toLocaleDateString()}
                </span>
                <button
                  onClick={() => handleDeleteItem(item.id)}
                  className="btn-delete"
                  aria-label="Delete item"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
