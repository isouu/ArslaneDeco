import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Form } from '@/components/ui/form'
import FormInput from '@/components/FormInput/FormInput'
import Logo from '../default/Logo.jsx'

const heroImage = '/assets/heroimg.jpg'

const LoginPage = ({
  form,
  error,
  isSubmitting,
  handleSubmit,
}) => (
  <main className="admin-font min-h-screen bg-white lg:grid lg:grid-cols-2">
    <section className="flex min-h-screen flex-col px-6 py-6 sm:px-12 lg:px-16">
      {/*Header*/}
      <header className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 text-[var(--text)]">
        {/*Logo */}
          <Logo />
        </Link>
        <Link to="/" className="text-sm font-medium text-black underline decoration-[var(--soft)] underline-offset-4 hover:text-[var(--moss)]">
          Retour au site
        </Link>
      </header>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-14">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--moss)]">Accès administrateur</p>
        <h1 className="text-3xl font-bold text-[var(--text)] sm:text-4xl">Bon retour</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted-text)]">Connectez-vous pour accéder à votre espace.</p>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-9 space-y-5">
            <FormInput
              form={form}
              name="username"
              label="Identifiant"
              placeholder="Votre identifiant"
              autoComplete="username"
              required
              className="w-full rounded-xl border-gray-600 bg-white px-3 text-sm text-[var(--text)] focus:border-[var(--moss)] focus:ring-[var(--cta)]/20"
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
              className="w-full rounded-xl border-gray-600 bg-white px-3 text-sm text-[var(--text)] focus:border-[var(--moss)] focus:ring-[var(--cta)]/20"
            />

            {error && <p role="alert" className="border-l-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-12 w-full items-center justify-between rounded-sm bg-[var(--cta)] px-4 text-xl font-semibold text-white transition hover:bg-[var(--cta-hover)] disabled:cursor-wait disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Connexion en cours...' : 'Se connecter'}</span>
              <ArrowRight size={20} />
            </button>
          </form>
        </Form>

        <p className="mt-8 text-xs leading-5 text-[var(--muted-text)]">Cet espace est réservé aux administrateurs autorisés.</p>
      </div>
    </section>

    <aside className="relative hidden min-h-screen overflow-hidden bg-[var(--primary)] lg:block">
      <img src={heroImage} alt="Peinture intérieure réalisée par ArslaneDecor" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-[var(--primary)]/45" />
      <div className="absolute bottom-0 left-0 right-0 p-12 text-white xl:p-16">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--soft)]">ArslaneDeco Studio</p>
        <p className="mt-3 max-w-lg text-3xl font-semibold leading-tight">Des finitions soignées. Des espaces sublimés.</p>
      </div>
    </aside>
  </main>
)

export default LoginPage
