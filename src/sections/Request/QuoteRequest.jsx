import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import Footer from '@/components/Footer/Footer'
import Navbar from '@/components/Navbar/navbar'
import ProgressSteps from '@/components/default/ProgressSteps'
import QuoteRequestSuccess from '@/components/default/QuoteRequestSuccess'
import { apiFetch } from '@/lib/api'
import {
  estimatorCategories,
  getEstimateLines,
  isValidEstimateMeasurement,
  propertyTypes,
} from '@/lib/estimatorCatalog'
import ContactDetails from './ContactDetails'
import ProjectDetails from './ProjectDetails'
import RequestSummary from './RequestSummary'
import RoomPlanning from './RoomPlanning'
import { createQuoteRequestPayload } from './quoteRequestPayload'
import { withAutoNames } from './roomPlanningUtils'

const steps = [
  { title: 'Vos coordonnées', shortTitle: 'Coordonnées' },
  { title: 'Vos pièces', shortTitle: 'Pièces' },
  { title: 'Zones à rénover', shortTitle: 'Zones' },
  { title: 'Finitions', shortTitle: 'Finitions' },
  { title: 'Récapitulatif', shortTitle: 'Récapitulatif' },
]

const initialValues = {
  firstName: '',
  lastName: '',
  phone: '',
  wilaya: '',
  address: '',
  propertyType: '',
  projectDetails: '',
}

const primaryButtonClass =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--cta)] px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-[var(--cta-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none'
const secondaryButtonClass =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--soft)] bg-white px-5 py-3 font-semibold text-[var(--primary)] transition hover:bg-[var(--bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 motion-reduce:transition-none'
const createSubmissionKey = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`

const QuoteRequest = () => {
  const [values, setValues] = useState(initialValues)
  const [areas, setAreas] = useState({})
  const [measurementMode, setMeasurementMode] = useState('')
  const [rooms, setRooms] = useState([{ id: 'room-1', type: 'chambre', name: 'Chambre 1', surfaceSqm: '' }])
  const [roomCounts, setRoomCounts] = useState({ chambre: '', salon: '', cuisine: '', 'salle-de-bain': '', autre: '', otherType: '' })
  const [preferredAvailability, setPreferredAvailability] = useState('')
  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [isSent, setIsSent] = useState(false)
  const [isDuplicateSubmission, setIsDuplicateSubmission] = useState(false)
  const [isSubmissionReplay, setIsSubmissionReplay] = useState(false)
  const [isViewingRequest, setIsViewingRequest] = useState(false)
  const [isEditingSentRequest, setIsEditingSentRequest] = useState(false)
  const [editSession, setEditSession] = useState(null)
  const [attemptedNext, setAttemptedNext] = useState(false)
  const formRef = useRef(null)
  const previousStepRef = useRef(currentStep)
  const submissionLockRef = useRef(false)
  const submissionKeyRef = useRef(createSubmissionKey())

  const contactErrors = useMemo(() => ({
    lastName: values.lastName.trim() ? '' : 'Le nom est requis.',
    firstName: values.firstName.trim() ? '' : 'Le prénom est requis.',
    phone: /^\d{10}$/.test(values.phone.replace(/\s/g, ''))
      ? ''
      : 'Saisissez un numéro de 10 chiffres.',
    wilaya: values.wilaya.trim() ? '' : 'Indiquez votre wilaya ou votre ville.',
    address: measurementMode === 'visit' && !values.address.trim() ? 'Indiquez votre adresse ou votre quartier.' : '',
  }), [values, measurementMode])
  const isContactValid = !Object.values(contactErrors).some(Boolean)

  // Total des surfaces des pièces (utilisé pour les catégories choisies à l'étape 3)
  const roomTotals = useMemo(() => {
    const missing = rooms.some((room) => (
      room.surfaceSqm === '' || room.surfaceSqm == null || !isValidEstimateMeasurement('sqm', room.surfaceSqm)
    ))
    const total = rooms.reduce((sum, room) => sum + (Number(room.surfaceSqm) || 0), 0)
    return { count: rooms.length, surface: missing ? '' : Math.round(total * 100) / 100 }
  }, [rooms])

  const areaQuantities = useMemo(() => (
    measurementMode === 'known'
      ? { measurementType: 'sqm', surfaceSqm: roomTotals.surface, roomCount: roomTotals.count }
      : { measurementType: 'rooms', surfaceSqm: '', roomCount: '' }
  ), [measurementMode, roomTotals])

  // Si le client revient modifier ses pièces, les catégories déjà choisies se mettent à jour.
  useEffect(() => {
    setAreas((current) => {
      let changed = false
      const next = {}
      Object.entries(current).forEach(([id, area]) => {
        const same = area.measurementType === areaQuantities.measurementType &&
          area.surfaceSqm === areaQuantities.surfaceSqm &&
          area.roomCount === areaQuantities.roomCount
        if (!same) changed = true
        next[id] = same ? area : { ...area, ...areaQuantities }
      })
      return changed ? next : current
    })
  }, [areaQuantities])

  const knownRoomsValid = rooms.length > 0 && rooms.every((room) => (
    room.surfaceSqm === '' || room.surfaceSqm == null || isValidEstimateMeasurement('sqm', room.surfaceSqm)
  ))
  const hasRoomCounts = Object.entries(roomCounts).some(([key, count]) => key !== 'otherType' && Number(count) > 0)
  const otherRoomTypeValid = Number(roomCounts.autre) <= 0 || Boolean(roomCounts.otherType?.trim())
  const unknownRoomsValid = hasRoomCounts && otherRoomTypeValid
  const isPropertyTypeValid = propertyTypes.some((item) => item.value === values.propertyType)
  const isEstimateValid = Boolean(measurementMode) && isPropertyTypeValid && (
    measurementMode === 'known' ? knownRoomsValid
      : measurementMode === 'unknown' ? unknownRoomsValid
        : Boolean(values.address.trim() && preferredAvailability.trim())
  )
  const selectedCategoryCount = estimatorCategories.filter(({ id }) => areas[id]).length
  const categoriesError = selectedCategoryCount > 0 ? '' : 'Sélectionnez au moins une zone à rénover.'
  const areCategoriesValid = !categoriesError
  const finishErrors = estimatorCategories.reduce((errors, category) => {
    if (!areas[category.id]) return errors
    const selectedFinishIds = areas[category.id].finishIds || []
    const allFinishesExist = selectedFinishIds.length > 0 &&
      selectedFinishIds.every((finishId) => category.finishes.some((finish) => finish.serviceId === finishId))
    if (!allFinishesExist) errors[category.id] = 'Choisissez au moins une finition pour cette catégorie.'
    return errors
  }, {})
  const areFinishesValid = Object.keys(finishErrors).length === 0

  const estimateLines = getEstimateLines(areas)
  const estimatedTotalDA = estimateLines.reduce((total, line) => total + (line.subtotalDA || 0), 0)
  const estimateNeedsQuote = estimateLines.some((line) => line.quoteRequired)

  useEffect(() => {
    if (previousStepRef.current !== currentStep) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      formRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
      previousStepRef.current = currentStep
    }
  }, [currentStep])

  useEffect(() => {
    if (!attemptedNext) return
    document.querySelector('[data-focus-invalid="true"], input[aria-invalid="true"]')?.focus()
  }, [attemptedNext, currentStep])

  const updateField = (event) => {
    const { name, value } = event.target
    const nextValue = name === 'phone' ? value.replace(/\D/g, '').slice(0, 10) : value
    setValues((current) => ({ ...current, [name]: nextValue }))
  }

  const toggleCategory = (categoryId) => {
    const category = estimatorCategories.find((option) => option.id === categoryId)
    if (!category) return
    setAreas((current) => {
      if (current[categoryId]) {
        const next = { ...current }
        delete next[categoryId]
        return next
      }
      return {
        ...current,
        [categoryId]: {
          finishIds: [],
          ...areaQuantities,
        },
      }
    })
  }

  const updateArea = (categoryId, changes) => {
    setAreas((current) => ({
      ...current,
      [categoryId]: { ...current[categoryId], ...changes },
    }))
  }

  const updateRooms = (nextRooms) => {
    setRooms(withAutoNames(nextRooms))
  }

  const handleNext = () => {
    setAttemptedNext(true)
    if (currentStep === 1 && !isContactValid) return
    if (currentStep === 2 && !isEstimateValid) return
    if (currentStep === 3 && !areCategoriesValid) return
    if (currentStep === 4 && !areFinishesValid) return
    setError('')
    setAttemptedNext(false)
    setCurrentStep((step) => Math.min(5, step + 1))
  }

  const handleBack = () => {
    setError('')
    setAttemptedNext(false)
    setCurrentStep((step) => Math.max(1, step - 1))
  }

  const handleFormKeyDown = (event) => {
    if (
      event.key !== 'Enter' ||
      !(event.target instanceof HTMLInputElement) ||
      ['checkbox', 'radio', 'button', 'submit', 'reset', 'file'].includes(event.target.type)
    ) {
      return
    }

    event.preventDefault()
    if (!event.target.checkValidity()) {
      event.target.reportValidity()
      return
    }

    const inputs = [...formRef.current.querySelectorAll(
      'input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), select',
    )].filter((input) => !input.disabled && input.getClientRects().length > 0)
    const currentIndex = inputs.indexOf(event.target)
    const nextInput = inputs[currentIndex + 1]

    if (nextInput) {
      nextInput.focus()
    } else if (currentStep < 5) {
      handleNext()
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submissionLockRef.current) return
    if (currentStep < 5) {
      handleNext()
      return
    }

    if (!isContactValid) {
      setError('Vérifiez vos coordonnées avant l’envoi.')
      setAttemptedNext(true)
      setCurrentStep(1)
      return
    }
    if (!isEstimateValid || !areCategoriesValid || !areFinishesValid) {
      setError('Vérifiez le type de bien, les pièces, les zones et les finitions avant l’envoi.')
      setAttemptedNext(true)
      setCurrentStep(!isEstimateValid ? 2 : !areCategoriesValid ? 3 : 4)
      return
    }

    setError('')
    submissionLockRef.current = true
    setIsSubmitting(true)
    try {
      if (isEditingSentRequest && !editSession) {
        throw new Error('Impossible de retrouver cette demande. Veuillez envoyer une nouvelle estimation.')
      }
      const requestBody = createQuoteRequestPayload({
        values, measurementMode, rooms, roomCounts, preferredAvailability,
        photos: [], estimateLines, estimatedTotalDA, estimateNeedsQuote,
      })
      const isEditing = isEditingSentRequest
      const response = await apiFetch(
        isEditing ? `/api/requests/${editSession.id}` : '/api/requests',
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(!isEditing && { 'Idempotency-Key': submissionKeyRef.current }),
            ...(isEditing && { 'X-Request-Edit-Token': editSession.token }),
          },
          body: JSON.stringify(requestBody),
        },
      )
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.message || 'Impossible d’envoyer votre demande.')
      }

      if (!isEditing && !result.duplicate) {
        setEditSession({ id: result.id, token: result.editToken })
      }
      setIsDuplicateSubmission(Boolean(result.duplicate && !result.idempotentReplay))
      setIsSubmissionReplay(Boolean(result.idempotentReplay))
      setIsSent(true)
      setIsEditingSentRequest(false)
      setIsViewingRequest(false)
    } catch (requestError) {
      setError(requestError.message || 'Impossible de joindre le serveur. Veuillez réessayer.')
    } finally {
      submissionLockRef.current = false
      setIsSubmitting(false)
    }
  }

  const resetRequest = () => {
    setValues(initialValues)
    setAreas({})
    setMeasurementMode('')
    setRooms([{ id: `room-${Date.now()}`, type: 'chambre', name: 'Chambre 1', surfaceSqm: '' }])
    setRoomCounts({ chambre: '', salon: '', cuisine: '', 'salle-de-bain': '', autre: '', otherType: '' })
    setPreferredAvailability('')
    setCurrentStep(1)
    setError('')
    setAttemptedNext(false)
    setIsSent(false)
    setIsDuplicateSubmission(false)
    setIsSubmissionReplay(false)
    setIsViewingRequest(false)
    setIsEditingSentRequest(false)
    setEditSession(null)
    submissionKeyRef.current = createSubmissionKey()
  }

  const editStep = (step) => {
    setError('')
    setAttemptedNext(false)
    setIsViewingRequest(false)
    setIsEditingSentRequest(true)
    setCurrentStep(step)
  }

  const startEditingSentRequest = () => {
    setError('')
    setAttemptedNext(false)
    setIsViewingRequest(false)
    setIsEditingSentRequest(true)
    setCurrentStep(1)
  }

  const visibleSteps = steps
  const progressStep = currentStep

  return (
    <>
      <Navbar />
      <main className="relative isolate min-h-[70vh] overflow-hidden bg-[var(--bg)] px-4 py-8 text-[var(--text)] sm:px-6 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-36 -top-40 size-112 rounded-full bg-[var(--soft)]/40 blur-3xl"
        />
        <div className="relative mx-auto max-w-3xl">
          <Link
            to="/"
            className="inline-flex min-h-12 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-[var(--primary)] transition hover:bg-white hover:text-[var(--text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] motion-reduce:transition-none"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Retour à l’accueil
          </Link>

          <header className="mb-6 mt-5 sm:mb-8 sm:mt-6">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--primary)] sm:text-4xl">
              Demande de devis
            </h1>
            <p className="mt-2 text-sm leading-6 text-[var(--muted-text)]">
              Décrivez votre projet pour recevoir une estimation adaptée.
            </p>
          </header>

          {(!isSent || isEditingSentRequest) && (
            <ProgressSteps steps={visibleSteps} currentStep={progressStep} />
          )}

          {isSent && !isEditingSentRequest ? (
            isViewingRequest ? (
              <div className="space-y-6">
                <RequestSummary
                  values={values}
                  estimateLines={estimateLines}
                  estimatedTotalDA={estimatedTotalDA}
                  estimateNeedsQuote={estimateNeedsQuote}
                  measurementMode={measurementMode}
                  rooms={rooms}
                  roomCounts={roomCounts}
                  preferredAvailability={preferredAvailability}
                  onEdit={editStep}
                />
                <div className="flex flex-col gap-3 border-t border-[var(--surface-border)] pt-5 sm:flex-row sm:justify-between">
                  <button type="button" onClick={startEditingSentRequest} className={secondaryButtonClass}>
                    Modifier ma demande
                  </button>
                  <button type="button" onClick={resetRequest} className={primaryButtonClass}>
                    Nouvelle estimation
                  </button>
                </div>
              </div>
            ) : (
              <QuoteRequestSuccess
                duplicate={isDuplicateSubmission}
                previouslyReceived={isSubmissionReplay}
                onViewRequest={() => setIsViewingRequest(true)}
                onSendAnother={resetRequest}
              />
            )
          ) : (
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              onKeyDown={handleFormKeyDown}
              className="scroll-mt-6 rounded-2xl border border-[var(--soft)]/70 bg-white p-5 shadow-[0_16px_48px_-32px_rgba(36,50,59,0.22)] sm:rounded-3xl sm:p-8"
            >
              <div
                key={currentStep}
                aria-live="polite"
                className="animate-in fade-in duration-200 motion-reduce:animate-none"
              >
                {currentStep === 1 && (
                  <section aria-labelledby="contact-step-title">
                    <h2 id="contact-step-title" className="mb-5 text-lg font-bold text-[var(--primary)]">
                      Vos coordonnées
                    </h2>
                    <ContactDetails
                      values={values}
                      onChange={updateField}
                      errors={attemptedNext ? contactErrors : {}}
                    />
                  </section>
                )}

                {currentStep === 2 && (
                  <section aria-labelledby="project-step-title">
                    <h2 id="project-step-title" className="sr-only">Vos pièces</h2>
                    <RoomPlanning
                      values={values}
                      onChange={updateField}
                      measurementMode={measurementMode}
                      onMeasurementModeChange={setMeasurementMode}
                      rooms={rooms}
                      onRoomsChange={updateRooms}
                      roomCounts={roomCounts}
                      onRoomCountsChange={setRoomCounts}
                      preferredAvailability={preferredAvailability}
                      onAvailabilityChange={setPreferredAvailability}
                      projectDetails={values.projectDetails}
                      onProjectDetailsChange={(projectDetails) => setValues((current) => ({ ...current, projectDetails }))}
                      showErrors={attemptedNext}
                    />
                  </section>
                )}

                {currentStep === 3 && (
                  <section aria-labelledby="category-step-title">
                    <h2 id="category-step-title" className="sr-only">Zones à rénover</h2>
                    <ProjectDetails
                      values={values}
                      onChange={updateField}
                      areas={areas}
                      onToggleCategory={toggleCategory}
                      onUpdateArea={updateArea}
                      showSelectionError={attemptedNext}
                      errors={{ categories: categoriesError }}
                      mode="categories"
                    />
                  </section>
                )}

                {currentStep === 4 && (
                  <section aria-labelledby="finish-step-title">
                    <h2 id="finish-step-title" className="mb-5 text-lg font-bold text-[var(--primary)]">
                      Choisissez vos finitions
                    </h2>
                    <ProjectDetails
                      values={values}
                      onChange={updateField}
                      areas={areas}
                      onToggleCategory={toggleCategory}
                      onUpdateArea={updateArea}
                      showSelectionError={attemptedNext}
                      errors={{ finishes: finishErrors }}
                      mode="finishes"
                      showQuoteNotice={measurementMode !== 'known'}
                    />
                  </section>
                )}

                {currentStep === 5 && (
                  <RequestSummary
                    values={values}
                    estimateLines={estimateLines}
                    estimatedTotalDA={estimatedTotalDA}
                    estimateNeedsQuote={estimateNeedsQuote}
                      measurementMode={measurementMode}
                      rooms={rooms}
                      roomCounts={roomCounts}
                          preferredAvailability={preferredAvailability}
                      onEdit={editStep}
                  />
                )}
              </div>

              {error && (
                <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </p>
              )}

              <div className="mt-7 flex flex-col-reverse gap-3 border-t border-[var(--surface-border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
                {currentStep > 1 ? (
                  <button type="button" onClick={handleBack} className={secondaryButtonClass}>
                    <ArrowLeft size={17} aria-hidden="true" />
                    {currentStep === 5 ? 'Modifier ma demande' : 'Retour'}
                  </button>
                ) : <span />}

                {currentStep < 5 ? (
                  <button type="button" onClick={handleNext} className={primaryButtonClass}>
                    Suivant
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                ) : (
                  <button type="submit" disabled={isSubmitting} className={primaryButtonClass}>
                    {isSubmitting
                      ? (isEditingSentRequest ? 'Mise à jour en cours…' : 'Envoi en cours…')
                      : (isEditingSentRequest ? 'Enregistrer les modifications' : 'Oui, confirmer et envoyer')}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}

export default QuoteRequest