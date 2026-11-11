import { CheckCircle2, Clock } from 'lucide-react'

const QuoteRequestSuccess = ({ onViewRequest, onSendAnother, duplicate = false, previouslyReceived = false, t = {} }) => (
  <div className="mx-auto w-full max-w-xl">
    <section
      aria-labelledby="quote-success-title"
      className="rounded-2xl border border-[var(--soft)] bg-white p-6 text-center shadow-sm sm:p-8"
    >
      <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[var(--bg)] text-[var(--primary)]">
        <CheckCircle2 size={42} strokeWidth={2} aria-hidden="true" />
      </div>

      <h2 id="quote-success-title" className="mt-5 text-2xl font-bold text-[var(--primary)]">
        {duplicate || previouslyReceived ? t.success?.duplicateTitle || 'Demande déjà reçue' : t.success?.sentTitle || 'Demande envoyée !'}
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[var(--muted-text)]">
        {duplicate
          ? t.success?.duplicateMessage || 'Une demande similaire a déjà été reçue. Nous l’avons signalée à notre équipe pour vérification.'
          : previouslyReceived
            ? t.success?.replayMessage || 'Cette demande avait déjà été enregistrée. Aucun doublon supplémentaire n’a été créé.'
            : t.success?.sentMessage || 'Merci, nous avons bien reçu votre projet et nous vous recontacterons pour confirmer votre estimation.'}
      </p>

      <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--bg)] px-4 py-2 text-sm font-medium text-[var(--primary)]">
        <Clock size={16} aria-hidden="true" />
        {t.success?.responseTime || 'Réponse sous 24 h'}
      </p>
    </section>
    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
      {!duplicate && !previouslyReceived && <button
        type="button"
        onClick={onViewRequest}
        autoFocus
        className="min-h-12 flex-1 rounded-xl bg-[var(--cta)] px-5 py-3 font-semibold text-white transition hover:bg-[var(--cta-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
      >
        {t.success?.viewRequest || 'Voir ma demande'}
      </button>}
      <button
        type="button"
        onClick={onSendAnother}
        className="min-h-12 flex-1 rounded-xl border border-[var(--soft)] bg-white px-5 py-3 font-semibold text-[var(--primary)] transition hover:bg-[var(--bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
      >
        {t.success?.newEstimate || 'Nouvelle estimation'}
      </button>
    </div>
  </div>
)

export default QuoteRequestSuccess
