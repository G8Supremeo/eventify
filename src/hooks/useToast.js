import { useCallback, useState } from 'react'

let nextId = 1

export function useToast() {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback(
    (message, variant = 'info', duration = 4000) => {
      const id = nextId++
      setToasts((current) => [...current, { id, message, variant }])
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration)
      }
      return id
    },
    [removeToast],
  )

  return { toasts, addToast, removeToast }
}
