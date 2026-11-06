import { ArrowRight, ArrowLeft, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Form } from '@/components/ui/form'
import FormInput from '@/components/FormInput/FormInput'
import Logo from '../default/Logo.jsx'

/*
  Palette : #001B48 · #02457A · #018ABE · #97CADB · #D6E8EE
*/

const heroImage = '/assets/heroImg.jpg'

const inputClassName =
  'w-full rounded-2xl border-[#97CADB]/70 bg-[#D6E8EE]/30 px-4 text-sm text-[#001B48] placeholder:text-[#02457A]/50 transition-all hover:border-[#018ABE] focus:border-[#018ABE] focus:bg-white focus:ring-4 focus:ring-[#018ABE]/15'

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#018ABE]'

const LoginPage = ({
  form,
  error,
  isSubmitting,
  handleSubmit,
}) => (
  <main className="admin-font min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
    <section className="relative flex min-h-screen flex-col overflow-hidden bg-[#F4F9FB] px-4 py-5 sm:px-12 lg:px-16">
      {/* Décors en arrière-plan */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-[#97CADB]/40 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-24 size-80 rounded-full bg-[#018ABE]/20 blur-3xl" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(#97CADB_1px,transparent_1px)] [background-size:22px_22px]"
      />

      {/* En-tête : logo à gauche, retour à droite (même sur mobile) */}
      <header className="relative z-10 flex items-center justify-between gap-3">
        <Link to="/" className="min-w-0 shrink text-[#001B48]">
          <Logo />
        </Link>
        <Link
          to="/"
          className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#97CADB] bg-white/80 px-3.5 text-xs font-semibold text-[#02457A] shadow-sm backdrop-blur transition-all hover:border-[#018ABE] hover:bg-white hover:text-[#001B48] sm:px-4 sm:text-sm ${focusRing}`}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Retour au site
        </Link>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <div className="rounded-[2rem] border border-white bg-white/80 p-7 shadow-2xl shadow-[#001B48]/10 ring-1 ring-[#97CADB]/50 backdrop-blur-xl sm:p-10">
          <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-[#001B48] to-[#018ABE] text-white shadow-lg shadow-[#018ABE]/30">
            <ShieldCheck size={26} aria-hidden="true" />
          </span>

          <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-[#018ABE]">Accès administrateur</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#001B48] sm:text-4xl">Bon retour</h1>
          <p className="mt-2 text-sm leading-6 text-[#02457A]">Connectez-vous pour accéder à votre espace.</p>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-8 space-y-5">
              <FormInput
                form={form}
                name="username"
                label="Identifiant"
                placeholder="Votre identifiant"
                autoComplete="username"
                required
                className={inputClassName}
              />
              <FormInput
                form={form}
                name="password"
                label="Mot de passe"
                type="password"
                showPasswordToggle
                placeholder="Saisissez votre mot de passe"
                autoComplete="current-password"
                required
                className={inputClassName}
              />

              {error && (
                <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className={`group relative flex h-13 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-[#001B48] via-[#02457A] to-[#018ABE] px-5 py-3.5 text-base font-bold text-white shadow-lg shadow-[#02457A]/30 transition-all hover:shadow-xl hover:shadow-[#018ABE]/30 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
              >
                <span>{isSubmitting ? 'Connexion en cours...' : 'Se connecter'}</span>
                <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </button>
            </form>
          </Form>
        </div>

        <p className="mt-6 text-center text-xs leading-5 text-[#02457A]">
          Cet espace est réservé aux administrateurs autorisés.
        </p>
      </div>
    </section>

    <aside className="relative hidden min-h-screen overflow-hidden bg-[#001B48] lg:block">
      <img src={heroImage} alt="Peinture intérieure réalisée par ArslaneDecor" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#001B48] via-[#001B48]/50 to-[#018ABE]/20" />

      <div className="absolute bottom-0 left-0 right-0 p-10 xl:p-14">
        <div className="rounded-3xl border border-white/20 bg-white/10 p-7 text-white shadow-2xl backdrop-blur-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#D6E8EE]">
            <Sparkles size={14} aria-hidden="true" />
            ArslaneDeco Studio
          </span>
          <p className="mt-4 max-w-lg text-3xl font-semibold leading-tight xl:text-4xl">
            Des finitions soignées. Des espaces sublimés.
          </p>
          <span className="mt-5 block h-1 w-16 rounded-full bg-[#97CADB]" aria-hidden="true" />
        </div>
      </div>
    </aside>
  </main>
)

export default LoginPage