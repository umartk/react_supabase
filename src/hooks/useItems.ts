import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import type { Item } from '../types/database'

export function useItems() {
  const { user } = useAuth()
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchItems = useCallback(async () => {
    if (!user) return

    setLoading(true)
    setError(null)

    const { data, error } = await supabase
      .from('items')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setItems(data || [])
    }
    setLoading(false)
  }, [user])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const createItem = async (content: string) => {
    if (!user) return { error: 'Not authenticated' }

    const { error } = await supabase
      .from('items')
      .insert({ user_id: user.id, content })

    if (!error) {
      await fetchItems()
    }
    return { error: error?.message || null }
  }

  const deleteItem = async (id: string) => {
    const { error } = await supabase
      .from('items')
      .delete()
      .eq('id', id)

    if (!error) {
      setItems(items.filter(item => item.id !== id))
    }
    return { error: error?.message || null }
  }

  const updateItem = async (id: string, content: string) => {
    const { error } = await supabase
      .from('items')
      .update({ content })
      .eq('id', id)

    if (!error) {
      setItems(items.map(item => item.id === id ? { ...item, content } : item))
    }
    return { error: error?.message || null }
  }

  return { items, loading, error, createItem, deleteItem, updateItem, refetch: fetchItems }
}
