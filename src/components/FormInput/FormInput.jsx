import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Eye, EyeOff } from "lucide-react"
import { useState } from "react"

const FormInput = ({
  form,
  name,
  label,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  maxLength,
  rules,
  showPasswordToggle = false,
  required = false,
  rows,
  className = "",
}) => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const inputClassName = `w-full rounded-xl border border-gray-200 bg-gray-50 px-4 text-gray-900 placeholder:text-gray-400 focus:border-[var(--moss)] focus:ring-2 focus:ring-[var(--moss)]/20 ${
    type === "textarea" ? "min-h-[120px] py-3" : "h-12"
  } ${showPasswordToggle ? "pr-11" : ""} ${className}`

  return (
    <FormField
      control={form.control}
      name={name}
      rules={rules}
      render={({ field }) => (
        <FormItem className="space-y-2">
          <FormLabel className="text-sm font-medium text-gray-700">
            {label}
            {required && <span className="ml-1 text-var(--moss)">*</span>}
          </FormLabel>

          {type === "textarea" ? (
            <FormControl>
              <textarea
                {...field}
                rows={rows || 4}
                placeholder={placeholder || label}
                inputMode={inputMode}
                maxLength={maxLength}
                className={inputClassName}
              />
            </FormControl>
          ) : showPasswordToggle && type === "password" ? (
              <div className="relative">
                <FormControl>
                  <Input
                    {...field}
                    type={isPasswordVisible ? "text" : "password"}
                    placeholder={placeholder || label}
                    autoComplete={autoComplete}
                    inputMode={inputMode}
                    maxLength={maxLength}
                    required={required}
                    className={inputClassName}
                  />
                </FormControl>
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  aria-label={isPasswordVisible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  aria-pressed={isPasswordVisible}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center text-gray-500 transition hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-var(--moss)"
                >
                  {isPasswordVisible ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
          ) : (
            <FormControl>
              <Input
                {...field}
                type={type}
                placeholder={placeholder || label}
                autoComplete={autoComplete}
                inputMode={inputMode}
                maxLength={maxLength}
                required={required}
                className={inputClassName}
              />
            </FormControl>
          )}

          <FormMessage />
        </FormItem>
      )}
    />
  )
}

export default FormInput
