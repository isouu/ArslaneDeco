const fieldClassName =
  'mt-2 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-white px-3.5 text-sm text-[var(--text)] shadow-sm shadow-[var(--primary)]/[0.02] outline-none transition placeholder:text-[#58625B] hover:border-[var(--moss)] focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--moss)]/20 motion-reduce:transition-none'

const ContactDetails = ({ values, onChange, errors = {}, t = { contact: {} } }) => (
  <div className="space-y-5">
    <div className="grid gap-5 sm:grid-cols-2">
      <ContactInput
        id="lastName"
        name="lastName"
        label={t.contact.lastName || 'Nom de famille'}
        placeholder={t.language === 'AR' ? 'اللقب' : 'Nom de famille'}
        autoComplete="family-name"
        maxLength={120}
        values={values}
        onChange={onChange}
        errors={errors}
      />
      <ContactInput
        id="firstName"
        name="firstName"
        label={t.contact.firstName || 'Prénom'}
        placeholder={t.language === 'AR' ? 'الاسم' : 'Prénom'}
        autoComplete="given-name"
        maxLength={120}
        values={values}
        onChange={onChange}
        errors={errors}
      />
    </div>

    <ContactInput
      id="phone"
      name="phone"
      label={t.contact.phone || 'Téléphone'}
      type="tel"
      dir="ltr"
      isArabic={t.language === 'AR'}
      placeholder={t.language === 'AR' ? 'مثال: 0550123456' : 'Ex. 0550123456'}
      autoComplete="tel"
      inputMode="tel"
      maxLength={10}
      values={values}
      onChange={onChange}
      errors={errors}
      pattern="[0-9]{10}"
    />

    <div className="grid gap-5 sm:grid-cols-2">
      <ContactInput
        id="wilaya"
        name="wilaya"
        label={t.contact.wilaya || 'Ville / Wilaya'}
        placeholder={t.language === 'AR' ? 'مثال: عنابة' : 'Ex. Annaba'}
        autoComplete="address-level1"
        maxLength={120}
        values={values}
        onChange={onChange}
        errors={errors}
      />
      <ContactInput
        id="address"
        name="address"
        label={t.contact.address || 'Adresse'}
        placeholder={t.language === 'AR' ? 'عنوانك' : 'Votre adresse'}
        autoComplete="street-address"
        maxLength={250}
        required={false}
        values={values}
        onChange={onChange}
        errors={errors}
      />
    </div>
  </div>
)

const ContactInput = ({
  id,
  name,
  label,
  type = 'text',
  dir,
  isArabic = false,
  placeholder,
  autoComplete,
  inputMode,
  maxLength,
  pattern,
  hint,
  required = true,
  values,
  onChange,
  errors,
}) => (
  <label className={`block text-sm font-semibold text-gray-900 ${isArabic ? 'text-right' : ''}`}>
    {label} {required && <span className="text-red-700">*</span>}
    <input
      id={id}
      name={name}
      value={values[name]}
      onChange={onChange}
      type={type}
      dir={dir}
      required={required}
      pattern={pattern}
      maxLength={maxLength}
      inputMode={inputMode}
      autoComplete={autoComplete}
      placeholder={placeholder}
      aria-invalid={Boolean(errors[name])}
      data-focus-invalid={errors[name] ? 'true' : undefined}
      aria-describedby={[hint && `${id}-hint`, errors[name] && `${id}-error`].filter(Boolean).join(' ') || undefined}
      className={`${fieldClassName} ${isArabic ? 'text-right' : ''} ${errors[name] ? 'border-red-400 focus:border-red-600 focus:ring-red-500/15' : ''}`}
    />
    {hint && <span id={`${id}-hint`} className="mt-1.5 block text-xs font-normal text-gray-600">{hint}</span>}
    {errors[name] && (
      <span id={`${id}-error`} role="alert" className="mt-1.5 block text-xs font-medium text-red-700">
        {errors[name]}
      </span>
    )}
  </label>
)

export default ContactDetails
