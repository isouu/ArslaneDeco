const DeleteMessageModal = ({
  isOpen,
  messageName,
  isDeleting,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isDeleting) onClose()
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-message-title"
        aria-describedby="delete-message-description"
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl"
      >
        <h2 id="delete-message-title" className="text-lg font-semibold text-[var(--text)]">
          Supprimer le message ?
        </h2>
        <p id="delete-message-description" className="mt-2 text-sm leading-6 text-[var(--muted-text)]">
          Voulez-vous supprimer le message de {messageName} ?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="rounded-md border border-[var(--surface-border)] px-4 py-2 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--bg)] disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-wait disabled:opacity-60"
          >
            {isDeleting ? 'Suppression...' : 'Supprimer'}
          </button>
        </div>
      </section>
    </div>
  )
}

export default DeleteMessageModal
