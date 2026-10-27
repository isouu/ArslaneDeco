import { Navigate, Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage'
import Login from './pages/admin/Login'
import Dashboard from './pages/admin/Dashboard/Dashboard'
import ProtectedRoute from './components/admin/ProtectedRoute'
import AdminLayout from './components/layout/AdminLayout'
import QuoteRequest from './sections/Request/QuoteRequest'
import Requests from './pages/admin/DemandesDevis/Requests'
import Clients from './pages/admin/Clients'
import Invoices from './pages/admin/invoices/Invoices'
import InvoiceCreate from './pages/admin/invoices/InvoiceCreate'
import SmoothScroll from './components/SmoothScroll'

const adminSections = {
  services: 'Prestations',
}

const AdminSectionPlaceholder = ({ section }) => (
  <div className="mx-auto max-w-7xl">
    <h1 className="text-3xl font-bold text-[var(--text)]">{section}</h1>
    <p className="mt-2 text-sm text-[var(--muted-text)]">Cette section n’est pas encore disponible.</p>
  </div>
)

function App() {
  return (
    <>
      <SmoothScroll />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/demander-un-devis" element={<QuoteRequest />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="requests" element={<Requests />} />
          <Route path="clients" element={<Clients />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="invoices/new" element={<InvoiceCreate />} />
          {Object.entries(adminSections).map(([path, section]) => (
            <Route
              key={path}
              path={path}
              element={<AdminSectionPlaceholder section={section} />}
            />
          ))}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
