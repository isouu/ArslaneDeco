import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import DeleteMessageModal from './DeleteMessageModal'
import MessageStatus from './MessageStatus'
import { Copy } from 'lucide-react'

const MESSAGE_PREVIEW_LENGTH = 240

const formatMessageDate = (date) =>
  new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))

const MessageCard = ({ message, onDelete, onStatusChange }) => {
  const [isCopied, setIsCopied] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const text = message.message || 'Aucun détail de projet fourni.'
  const isLong = text.length > MESSAGE_PREVIEW_LENGTH
  // Keep long messages compact until the admin chooses to expand them.
  const visibleText =
    isLong && !isExpanded
      ? `${Array.from(text).slice(0, MESSAGE_PREVIEW_LENGTH).join('')}...`
      : text

  const handleDelete = async () => {
    setIsDeleting(true)
    setDeleteError('')
    try {
      await onDelete(message._id)
    } catch (requestError) {
      setDeleteError(requestError.message || 'Impossible de supprimer ce message.')
      setIsConfirmOpen(false)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <li className="rounded-lg border border-[var(--surface-border)] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">

        {/* Message Header */}
        <div>
          <h2 className="text-2xl font-semibold text-[var(--text)]">
            {message.name}
          </h2>

          <div className="mt-1 flex items-center gap-2">
            <span className="font-bold text-gray-900">
              Tél. : <span className="text-gray-700">{message.phone}</span>
            </span>
          {/*Copy Phone Number Button*/}
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(message.phone)
                setIsCopied(true)

                setTimeout(() => {
                  setIsCopied(false)
                }, 2000)
              }}
              className="rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-black"
              title="Copier le numéro de téléphone"
            >
              {isCopied ? 'Copié' : <Copy size={16} />}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <MessageStatus message={message} onStatusChange={onStatusChange} />
          <time dateTime={message.createdAt} className="text-xs text-[var(--muted-text)]">
            {formatMessageDate(message.createdAt)}
          </time>
          <button
            type="button"
            onClick={() => setIsConfirmOpen(true)}
            aria-label={`Supprimer le message de ${message.name}`}
            title="Supprimer le message"
            className="grid size-9 place-items-center rounded-md text-red-700 transition hover:bg-red-50"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[var(--text)]">
        {visibleText}
      </p>
      {isLong && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((expanded) => !expanded)}
          className="mt-2 text-sm font-semibold text-[var(--moss)] hover:underline"
        >
          {isExpanded ? 'Réduire' : 'Lire la suite'}
        </button>
      )}
      {deleteError && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {deleteError}
        </p>
      )}
      <DeleteMessageModal
        isOpen={isConfirmOpen}
        messageName={message.name}
        isDeleting={isDeleting}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </li>
  )
}

export default MessageCard
