import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Languages } from 'lucide-react'
import Footer from '@/components/Footer/Footer'
import Navbar from '@/components/Navbar/navbar'
import ProgressSteps from '@/components/default/ProgressSteps'
import QuoteRequestSuccess from '@/components/default/QuoteRequestSuccess'
import { apiFetch } from '@/lib/api'
import {
  estimatorCategories,
  getDefaultIncludedFinishIds,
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
import { getTranslations } from '@/lib/translations'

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
  const [serviceType, setServiceType] = useState('supply-and-installation')
  const [locale, setLocale] = useState('fr')
  const [rooms, setRooms] = useState([{ id: 'room-1', type: 'chambre', name: locale === 'ar' ? 'غرفة 1' : 'Chambre 1', surfaceSqm: '' }])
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
  const [validationFocusKey, setValidationFocusKey] = useState(0)
  const formRef = useRef(null)
  const requestSummaryRef = useRef(null)
  const text = useMemo(() => getTranslations(locale), [locale])
  const previousStepRef = useRef(currentStep)
  const submissionLockRef = useRef(false)
  const submissionKeyRef = useRef(createSubmissionKey())

  const contactErrors = useMemo(() => ({
    lastName: values.lastName.trim() ? '' : (locale === 'ar' ? 'هذا الحقل إجباري.' : 'Ce champ est obligatoire.'),
    firstName: values.firstName.trim() ? '' : (locale === 'ar' ? 'هذا الحقل إجباري.' : 'Ce champ est obligatoire.'),
    phone: /^\d{10}$/.test(values.phone.replace(/\s/g, ''))
      ? ''
      : (locale === 'ar' ? 'أدخل رقم هاتف مكونًا من 10 أرقام.' : 'Saisissez un numéro de 10 chiffres.'),
    wilaya: values.wilaya.trim() ? '' : (locale === 'ar' ? 'هذا الحقل إجباري.' : 'Ce champ est obligatoire.'),
  }), [values, locale])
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
  const roomCountsValid = Object.entries(roomCounts)
    .filter(([key]) => key !== 'otherType')
    .every(([, count]) => {
      if (count === '' || count == null) return true
      const parsed = Number(count)
      return Number.isInteger(parsed) && parsed >= 0 && parsed <= 100
    })
  const otherRoomTypeValid = Number(roomCounts.autre) <= 0 || Boolean(roomCounts.otherType?.trim())
  const unknownRoomsValid = hasRoomCounts && roomCountsValid && otherRoomTypeValid
  const isPropertyTypeValid = propertyTypes.some((item) => item.value === values.propertyType)
  const isEstimateValid = Boolean(measurementMode) && isPropertyTypeValid && (
    measurementMode === 'known' ? knownRoomsValid
      : measurementMode === 'unknown' ? unknownRoomsValid
        : Boolean(values.address.trim() && preferredAvailability.trim())
  )
  const selectedCategoryCount = estimatorCategories.filter(({ id }) => areas[id]).length
  const categoriesError = selectedCategoryCount > 0 ? '' : (locale === 'ar' ? 'اختر منطقة واحدة على الأقل لإعادة التجديد.' : 'Sélectionnez au moins une zone à rénover.')
  const areCategoriesValid = !categoriesError
  const finishErrors = estimatorCategories.reduce((errors, category) => {
    if (!areas[category.id]) return errors
    const selectedFinishIds = areas[category.id].finishIds || []
    const allFinishesExist = selectedFinishIds.length > 0 &&
      selectedFinishIds.every((finishId) => category.finishes.some((finish) => finish.serviceId === finishId))
    if (!allFinishesExist) {
      errors[category.id] = {
        type: 'finish',
        message: locale === 'ar'
          ? 'اختر تشطيبًا واحدًا على الأقل لهذه الفئة.'
          : 'Choisissez au moins une finition pour cette catégorie.',
      }
    } else if (measurementMode === 'known') {
      const finishId = selectedFinishIds.find((id) => (
        !(areas[category.id].finishRoomIds?.[id] || []).some((roomId) => rooms.some((room) => room.id === roomId))
      ))
      if (finishId) errors[category.id] = { type: 'room', finishId, message: text.validation.finishRoom }
    }
    return errors
  }, {})
  const areFinishesValid = Object.keys(finishErrors).length === 0

  const estimateLines = getEstimateLines(areas, rooms)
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
    if (!attemptedNext || !validationFocusKey) return
    const invalidField = formRef.current?.querySelector(
      '[data-focus-invalid="true"], input[aria-invalid="true"], button[aria-invalid="true"]',
    )
    if (!invalidField) return
    invalidField.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'center',
    })
    invalidField.focus({ preventScroll: true })
  }, [attemptedNext, currentStep, validationFocusKey])

  useEffect(() => {
    if (!isViewingRequest) return
    const summary = requestSummaryRef.current
    if (!summary) return

    summary.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    })
    summary.focus({ preventScroll: true })
  }, [isViewingRequest])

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
          finishIds: [...new Set(getDefaultIncludedFinishIds(categoryId))],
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
    const updatedRooms = withAutoNames(nextRooms)
    const roomIds = new Set(updatedRooms.map((room) => room.id))
    setRooms(updatedRooms)
    setAreas((current) => Object.fromEntries(Object.entries(current).map(([categoryId, area]) => [
      categoryId,
      {
        ...area,
        finishRoomIds: Object.fromEntries(Object.entries(area.finishRoomIds || {}).map(([finishId, selectedRoomIds]) => [
          finishId,
          selectedRoomIds.filter((roomId) => roomIds.has(roomId)),
        ])),
      },
    ])))
  }

  const handleNext = () => {
    setAttemptedNext(true)
    const isCurrentStepValid = {
      1: isContactValid,
      2: isEstimateValid,
      3: areCategoriesValid,
      4: areFinishesValid,
    }[currentStep] ?? true
    if (!isCurrentStepValid) {
      setValidationFocusKey((key) => key + 1)
      return
    }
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

    const invalidStep = !isContactValid ? 1
      : !isEstimateValid ? 2
        : !areCategoriesValid ? 3
          : !areFinishesValid ? 4
            : null
    if (invalidStep) {
      setError('')
      setAttemptedNext(true)
      setCurrentStep(invalidStep)
      setValidationFocusKey((key) => key + 1)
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
        values, measurementMode, serviceType, rooms, roomCounts, preferredAvailability,
        photos: [], estimateLines, estimatedTotalDA, estimateNeedsQuote,
        locale,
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
        throw new Error(result.message || (locale === 'ar' ? 'تعذر إرسال الطلب.' : 'Impossible d’envoyer votre demande.'))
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
    setServiceType('supply-and-installation')
    setRooms([{ id: `room-${Date.now()}`, type: 'chambre', name: locale === 'ar' ? 'غرفة 1' : 'Chambre 1', surfaceSqm: '' }])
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

  const visibleSteps = text.steps
  const progressStep = currentStep

  return (
    <>
      <Navbar />
      <main dir={locale === 'ar' ? 'rtl' : 'ltr'} className="admin-font relative isolate min-h-[70vh] overflow-hidden bg-[var(--bg)] px-4 pb-8 pt-3 text-[var(--text)] sm:px-6 sm:pb-12 sm:pt-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-36 -top-40 size-112 rounded-full bg-[var(--soft)]/40 blur-3xl"
        />
        <div className="relative mx-auto max-w-3xl">
          <div className="mb-2 flex justify-end">
            <div className="inline-flex items-center gap-1 rounded-full border border-[var(--surface-border)] bg-white p-1 shadow-sm">
              <Languages size={18} className="mx-2 text-[var(--primary)]" aria-hidden="true" />
              {['fr', 'ar'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  aria-pressed={locale === code}
                  aria-label={code === 'fr' ? 'Afficher le formulaire en français' : 'عرض النموذج باللغة العربية'}
                  className={`min-h-10 rounded-full px-3 text-sm font-semibold transition-colors ${locale === code ? 'bg-[var(--primary)] text-white' : 'text-[var(--text)] hover:bg-[var(--bg)]'}`}
                >
                  {code === 'fr' ? 'Français' : 'العربية'}
                </button>
              ))}
            </div>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-12 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-[var(--primary)] transition hover:bg-white hover:text-[var(--text)]
 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] motion-reduce:transition-none"          >
            <ArrowLeft size={16} aria-hidden="true" />
            {text.buttons.home}
          </Link>

          <header className="mb-6 mt-2 sm:mb-8 sm:mt-3">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--primary)] sm:text-4xl">
              {locale === 'ar' ? 'طلب عرض سعر' : 'Demande de devis'}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[var(--muted-text)]">
              {text.contact.helper}
            </p>
          </header>

          {(!isSent || isEditingSentRequest) && (
            <ProgressSteps steps={visibleSteps} currentStep={progressStep} locale={locale} />
          )}

          {isSent && !isEditingSentRequest ? (
            isViewingRequest ? (
              <div ref={requestSummaryRef} tabIndex={-1} className="scroll-mt-6 space-y-6 focus:outline-none">
                <RequestSummary
                  values={values}
                  estimateLines={estimateLines}
                  estimatedTotalDA={estimatedTotalDA}
                  estimateNeedsQuote={estimateNeedsQuote}
                  measurementMode={measurementMode}
                  serviceType={serviceType}
                  rooms={rooms}
                  roomCounts={roomCounts}
                  preferredAvailability={preferredAvailability}
                  t={text}
                  onEdit={editStep}
                />
                <div className="flex flex-col gap-3 border-t border-[var(--surface-border)] pt-5 sm:flex-row sm:justify-between">
                  <button type="button" onClick={startEditingSentRequest} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#52b6d7] bg-[#001B48] px-5 py-3 font-bold text-white shadow-sm transition hover:border-[#018ABE] hover:bg-[#144887] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#018ABE] focus-visible:ring-offset-2">
                    {locale === 'ar' ? 'تعديل طلبي' : 'Modifier ma demande'}
                  </button>
                  <button type="button" onClick={resetRequest} className={primaryButtonClass}>
                    {text.success.newEstimate}
                  </button>
                </div>
              </div>
            ) : (
              <QuoteRequestSuccess
                duplicate={isDuplicateSubmission}
                previouslyReceived={isSubmissionReplay}
                t={text}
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
                      {text.contact.title}
                    </h2>
                    <ContactDetails
                      values={values}
                      onChange={updateField}
                      errors={attemptedNext ? contactErrors : {}}
                      t={text}
                    />
                  </section>
                )}

                {currentStep === 2 && (
                  <section aria-labelledby="project-step-title">
                    <h2 id="project-step-title" className="sr-only">{text.project.measurementPrompt}</h2>
                    <RoomPlanning
                      values={values}
                      onChange={updateField}
                      measurementMode={measurementMode}
                      serviceType={serviceType}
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
                      t={text}
                    />
                    <fieldset className="mt-6 rounded-xl border border-[var(--surface-border)] bg-[var(--bg)]/50 p-4 sm:p-5">
                      <legend className="px-1 text-base font-bold text-[var(--primary)]">{text.project.serviceTypeTitle}</legend>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {[
                          ['supply-and-installation', text.project.serviceTypeOptions.supplyAndInstallation, text.project.serviceTypeOptions.supplyAndInstallationDescription],
                          ['installation-only', text.project.serviceTypeOptions.installationOnly, text.project.serviceTypeOptions.installationOnlyDescription],
                        ].map(([value, title, description]) => (
                          <label key={value} className={`flex min-h-20 cursor-pointer items-start gap-3 rounded-xl border-2 p-3 transition ${serviceType === value ? 'border-[#947A4A] bg-[#F7F2E9] shadow-[0_0_0_2px_rgba(148,122,74,0.12)]' : 'border-[var(--surface-border)] bg-white hover:border-[#947A4A]'}`}>
                            <input
                              type="radio"
                              name="serviceType"
                              value={value}
                              checked={serviceType === value}
                              onChange={() => setServiceType(value)}
                              className="mt-1 size-5 shrink-0 accent-[#947A4A]"
                            />
                            <span className="min-w-0">
                              <span className="block text-sm font-bold text-[#725B35]">{title}</span>
                              <span className="mt-1 block text-xs leading-5 text-[var(--muted-text)]">{description}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </section>
                )}

                {currentStep === 3 && (
                  <section aria-labelledby="category-step-title">
                    <h2 id="category-step-title" className="sr-only">{locale === 'ar' ? 'المناطق' : 'Zones à rénover'}</h2>
                    <ProjectDetails
                      values={values}
                      onChange={updateField}
                      areas={areas}
                      onToggleCategory={toggleCategory}
                      onUpdateArea={updateArea}
                      showSelectionError={attemptedNext}
                      errors={{ categories: categoriesError }}
                      mode="categories"
                      t={text}
                    />
                  </section>
                )}

                {currentStep === 4 && (
                  <section aria-labelledby="finish-step-title">
                    <h2 id="finish-step-title" className="mb-5 text-lg font-bold text-[var(--primary)]">
                      {text.project.finishTitle}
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
                      rooms={rooms}
                      measurementMode={measurementMode}
                      showQuoteNotice={measurementMode !== 'known'}
                      t={text}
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
                    serviceType={serviceType}
                    rooms={rooms}
                    roomCounts={roomCounts}
                    preferredAvailability={preferredAvailability}
                    onEdit={editStep}
                    t={text}
                  />
                )}
              </div>

              {error && (
                <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </p>
              )}


              <div
                className={`mt-7 flex flex-col-reverse gap-3 border-t border-[var(--surface-border)] pt-5 sm:flex-row sm:items-center sm:justify-between ${
                  locale === 'ar' ? 'sm:flex-row-reverse' : ''
                }`}
              >
                {/* Previous button */}
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    className={`${secondaryButtonClass} w-full sm:w-auto`}
                  >
                    {locale === 'ar' ? (
                      <>
                        {currentStep === 5 ? text.buttons.edit : text.buttons.back}
                        <ArrowRight size={19} aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        <ArrowLeft size={19} aria-hidden="true" />
                        {currentStep === 5 ? text.buttons.edit : text.buttons.back}
                      </>
                    )}
                  </button>
                ) : (
                  <span />
                )}

                {/* Next / Submit button */}
                {currentStep < 5 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className={`${primaryButtonClass} w-full sm:w-auto sm:min-w-[190px] sm:justify-center sm:px-8 sm:py-4`}
                  >
                    {locale === 'ar' ? (
                      <>
                        <ArrowLeft size={19} aria-hidden="true" />
                        {text.buttons.next}
                      </>
                    ) : (
                      <>
                        {text.buttons.next}
                        <ArrowRight size={19} aria-hidden="true" />
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`${primaryButtonClass} w-full sm:w-auto sm:min-w-[190px] sm:justify-center sm:px-8 sm:py-4`}
                  >
                    {isSubmitting
                      ? isEditingSentRequest
                        ? text.ui.updateInProgress
                        : text.buttons.sending
                      : isEditingSentRequest
                        ? text.buttons.save
                        : text.buttons.confirm}

                    {locale === 'ar' ? (
                      <ArrowLeft size={19} aria-hidden="true" />
                    ) : (
                      <ArrowRight size={19} aria-hidden="true" />
                    )}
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