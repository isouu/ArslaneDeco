import { useState } from 'react'

const MessageStatus = ({ message, onStatusChange }) => {
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState('')

  const handleStatusChange = async () => {
    setIsUpdating(true)
    setError('')
    try {
      // Toggle between the only two supported message statuses.
      await onStatusChange(message._id, message.status === 'new' ? 'read' : 'new')
    } catch (requestError) {
      setError(requestError.message || 'Impossible de modifier le statut du message.')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
          message.status === 'read'
            ? 'bg-gray-100 text-gray-600'
            : 'bg-green-100 text-green-800'
        }`}
      >
        {message.status === 'read' ? 'Lu' : 'Nouveau'}
      </span>
      <button
        type="button"
        onClick={handleStatusChange}
        disabled={isUpdating}
        className="rounded-md px-2 py-1 text-xs font-semibold text-blue-800 transition hover:bg-blue-50 disabled:cursor-wait disabled:opacity-50"
      >
        {isUpdating
          ? 'Mise à jour...'
          : message.status === 'new'
            ? 'Marquer comme lu'
            : 'Marquer comme nouveau'}
      </button>
      {error && <span role="alert" className="basis-full text-xs text-red-700">{error}</span>}
    </div>
  )
}

export default MessageStatus
