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
  estimateLimits,
  getEstimateLines,
  isValidEstimateMeasurement,
  propertyTypes,
} from '@/lib/estimatorCatalog'
import ContactDetails from './ContactDetails'
import ProjectDetails from './ProjectDetails'
import RequestSummary from './RequestSummary'
import RoomPlanning from './RoomPlanning'
import { createQuoteRequestPayload } from './quoteRequestPayload'

const steps = [
  { title: 'Vos coordonnées', shortTitle: 'Coordonnées' },
  { title: 'Zones et quantités', shortTitle: 'Zones' },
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
  const [rooms, setRooms] = useState([{ id: 'room-1', type: 'chambre', name: '', surfaceSqm: '', services: [] }])
  const [roomCounts, setRoomCounts] = useState({ chambre: '', salon: '', cuisine: '', 'salle-de-bain': '', autre: '', otherType: '' })
  const [requestedServices, setRequestedServices] = useState([])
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

  const projectErrors = useMemo(() => {
    const selectedCategories = estimatorCategories.filter(({ id }) => areas[id])
    const quantityErrors = {}

    selectedCategories.forEach((category) => {
      const area = areas[category.id]
      const hasSurface = area.surfaceSqm !== '' && area.surfaceSqm != null
      const hasRoomCount = area.roomCount !== '' && area.roomCount != null
      const surfaceValid = !hasSurface || isValidEstimateMeasurement('sqm', area.surfaceSqm)
      const roomCountValid = !hasRoomCount || isValidEstimateMeasurement('rooms', area.roomCount)
      if ((!hasSurface && !hasRoomCount) || !surfaceValid || !roomCountValid) {
        quantityErrors[category.id] = !surfaceValid
          ? `Indiquez une surface supérieure à 0 et inférieure ou égale à ${estimateLimits.surfaceSqmMax} m².`
          : !roomCountValid
            ? `Indiquez un nombre entier entre ${estimateLimits.roomCountMin} et ${estimateLimits.roomCountMax} pièces.`
            : 'Indiquez une surface en m², un nombre de pièces, ou les deux.'
      }
    })

    return {
      propertyType: propertyTypes.some((item) => item.value === values.propertyType)
        ? ''
        : 'Choisissez le type de bien.',
      categories: selectedCategories.length > 0
        ? ''
        : 'Sélectionnez au moins une zone à rénover.',
      quantities: quantityErrors,
    }
  }, [areas, values.propertyType])
  const knownRoomsValid = rooms.length > 0 && rooms.every((room) => (
    room.name.trim() &&
    (room.surfaceSqm === '' || room.surfaceSqm == null || isValidEstimateMeasurement('sqm', room.surfaceSqm)) &&
    room.services.length > 0
  ))
  const hasRoomCounts = Object.entries(roomCounts).some(([key, count]) => key !== 'otherType' && Number(count) > 0)
  const otherRoomTypeValid = Number(roomCounts.autre) <= 0 || Boolean(roomCounts.otherType?.trim())
  const unknownRoomsValid = hasRoomCounts && otherRoomTypeValid && requestedServices.length > 0
  const isEstimateValid = measurementMode === 'known'
    ? !projectErrors.propertyType && !projectErrors.categories && Object.keys(projectErrors.quantities).length === 0 && knownRoomsValid
    : Boolean(measurementMode) && propertyTypes.some((item) => item.value === values.propertyType) && (
      measurementMode === 'unknown' ? unknownRoomsValid
        : Boolean(values.address.trim() && preferredAvailability.trim() && requestedServices.length)
    )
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
          measurementType: 'sqm',
          surfaceSqm: '',
          roomCount: '',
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
    setRooms(nextRooms)
    const totals = { murs: 0, plafond: 0, sol: 0 }
    const counts = { murs: 0, plafond: 0, sol: 0 }
    const missingSurface = { murs: false, plafond: false, sol: false }
    nextRooms.forEach((room) => {
      room.services.forEach((service) => {
        if (room.surfaceSqm === '' || room.surfaceSqm == null) missingSurface[service] = true
        else if (isValidEstimateMeasurement('sqm', room.surfaceSqm)) totals[service] += Number(room.surfaceSqm)
        else missingSurface[service] = true
        counts[service] += 1
      })
    })
    const categories = { murs: 'interior-walls', plafond: 'ceilings', sol: 'floors' }
    setAreas((current) => {
      const next = { ...current }
      Object.entries(categories).forEach(([service, categoryId]) => {
        if (counts[service]) next[categoryId] = {
          ...(current[categoryId] || { finishIds: [] }),
          measurementType: 'sqm',
          surfaceSqm: missingSurface[service] ? '' : Math.round(totals[service] * 100) / 100,
          roomCount: counts[service],
        }
        else delete next[categoryId]
      })
      return next
    })
  }

  const updateRequestedServices = (nextServices) => {
    setRequestedServices(nextServices)
    const categories = { murs: 'interior-walls', plafond: 'ceilings', sol: 'floors' }
    setAreas((current) => {
      const next = { ...current }
      Object.entries(categories).forEach(([service, categoryId]) => {
        if (nextServices.includes(service)) next[categoryId] = {
          ...(current[categoryId] || {}),
          finishIds: current[categoryId]?.finishIds || [],
          measurementType: 'rooms',
          surfaceSqm: '',
          roomCount: '',
        }
        else delete next[categoryId]
      })
      return next
    })
  }

  const handleNext = () => {
    setAttemptedNext(true)
    if (currentStep === 1 && !isContactValid) return
    if (currentStep === 2 && !isEstimateValid) return
    if (currentStep === 3 && !areFinishesValid) return
    setError('')
    setAttemptedNext(false)
    setCurrentStep((step) => Math.min(4, step + 1))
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
    } else if (currentStep < 4) {
      handleNext()
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submissionLockRef.current) return
    if (currentStep < 4) {
      handleNext()
      return
    }

    if (!isContactValid) {
      setError('Vérifiez vos coordonnées avant l’envoi.')
      setAttemptedNext(true)
      setCurrentStep(1)
      return
    }
    if (!isEstimateValid || !areFinishesValid) {
      setError('Vérifiez le type de bien, les zones, les quantités et les finitions avant l’envoi.')
      setAttemptedNext(true)
      setCurrentStep(isEstimateValid ? 3 : 2)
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
        values, measurementMode, rooms, roomCounts, requestedServices, preferredAvailability,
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
    setRooms([{ id: `room-${Date.now()}`, type: 'chambre', name: '', surfaceSqm: '', services: [] }])
    setRoomCounts({ chambre: '', salon: '', cuisine: '', 'salle-de-bain': '', autre: '', otherType: '' })
    setRequestedServices([])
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
                  requestedServices={requestedServices}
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
                    <h2 id="project-step-title" className="sr-only">Zones et quantités</h2>
                    <RoomPlanning
                      values={values}
                      onChange={updateField}
                      measurementMode={measurementMode}
                      onMeasurementModeChange={setMeasurementMode}
                      rooms={rooms}
                      onRoomsChange={updateRooms}
                      roomCounts={roomCounts}
                      onRoomCountsChange={setRoomCounts}
                      requestedServices={requestedServices}
                      onRequestedServicesChange={updateRequestedServices}
                      preferredAvailability={preferredAvailability}
                      onAvailabilityChange={setPreferredAvailability}
                      projectDetails={values.projectDetails}
                      onProjectDetailsChange={(projectDetails) => setValues((current) => ({ ...current, projectDetails }))}
                      showErrors={attemptedNext}
                    />
                  </section>
                )}

                {currentStep === 3 && (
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

                {currentStep === 4 && (
                  <RequestSummary
                    values={values}
                    estimateLines={estimateLines}
                    estimatedTotalDA={estimatedTotalDA}
                    estimateNeedsQuote={estimateNeedsQuote}
                      measurementMode={measurementMode}
                      rooms={rooms}
                      roomCounts={roomCounts}
                      requestedServices={requestedServices}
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
                    {currentStep === 4 ? 'Modifier ma demande' : 'Retour'}
                  </button>
                ) : <span />}

                {currentStep < 4 ? (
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
