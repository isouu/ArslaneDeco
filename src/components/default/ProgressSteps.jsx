const ProgressSteps = ({ steps, currentStep, locale = 'fr' }) => (
  <ol
    aria-label={locale === 'ar'
      ? `خطوات طلب عرض السعر، الخطوة ${currentStep} من ${steps.length}`
      : `Étapes de la demande de devis, étape ${currentStep} sur ${steps.length}`}
    aria-live="polite"
    className="mx-auto mb-5 flex w-full max-w-2xl items-center gap-1 py-2 sm:mb-6 sm:gap-3"
  >
    {steps.map((step, index) => {
      const number = index + 1
      const isCurrent = currentStep === number
      const isComplete = currentStep > number

      return (
        <li
          key={step.title}
          aria-label={locale === 'ar'
            ? `الخطوة ${number}: ${step.title}${isComplete ? '، مكتملة' : isCurrent ? '، جارية' : ''}`
            : `Étape ${number} : ${step.title}${isComplete ? ', terminée' : isCurrent ? ', en cours' : ''}`}
          aria-current={isCurrent ? 'step' : undefined}
          className="flex min-w-0 flex-1 flex-col"
        >
          <div className="flex w-full items-center">
            <span
              aria-hidden="true"
              className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors motion-reduce:transition-none sm:size-12 ${
                isCurrent
                  ? 'bg-[var(--soft)] text-[var(--primary)] ring-2 ring-gray-300'
                  : isComplete
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-[#E8ECE8] text-gray-600'
              }`}
            >
              {number}
            </span>
            {number < steps.length && (
              <span
                aria-hidden="true"
                className={`mx-2 h-1 min-w-2 flex-1 rounded-full sm:mx-3 ${
                  isComplete ? 'bg-[var(--primary)]' : 'bg-[#D8DFDA]'
                }`}
              />
            )}
          </div>
          <span className={`mt-1 max-w-full truncate text-[10px] font-semibold sm:text-xs ${
            isCurrent ? 'text-[var(--primary)]' : 'text-[var(--muted-text)]'
          }`}>
            {step.shortTitle || step.title}
          </span>
        </li>
      )
    })}
  </ol>
)

export default ProgressSteps
