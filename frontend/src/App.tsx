import { lazy, Suspense } from 'react'
import type { ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Booking from './pages/Booking'
import Home from './pages/Home'
import Login from './pages/Login'
import Owner from './pages/Owner'
import AuthProvider from './auth/AuthProvider'
import RequireAuth, { ProfileRequired } from './auth/RequireAuth'
import Signup from './pages/Signup'
import Profile from './pages/Profile'
import AuthCallback from './pages/AuthCallback'
import ConfirmEmail from './pages/ConfirmEmail'
import Works from './pages/Works'
import Proposals from './pages/Proposals'
import Contact from './pages/Contact'
import Stories from './pages/Stories'
import StoryDetail from './pages/StoryDetail'
import Documents from './pages/Documents'
import MyStays from './pages/MyStays'
import PracticalStay from './pages/PracticalStay'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Activities from './pages/Activities'

const previewModules = import.meta.env.DEV
  ? import.meta.glob<{ default: ComponentType }>('./pages/ArchivePreview.local.tsx')
  : {}
const loadArchivePreview = previewModules['./pages/ArchivePreview.local.tsx']
const ArchivePreview = loadArchivePreview ? lazy(loadArchivePreview) : null

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/connexion" element={<Login />} />
            <Route path="/inscription" element={<Signup />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/confirmer-adresse" element={<ConfirmEmail />} />
            <Route path="/mot-de-passe-oublie" element={<ForgotPassword />} />
            <Route path="/nouveau-mot-de-passe" element={<ResetPassword />} />
            <Route path="/a-propos" element={<Navigate to="/" replace />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/activites" element={<Activities />} />
            <Route path="/histoires" element={<Stories />} />
            <Route path="/histoires/:slug" element={<StoryDetail />} />
            {import.meta.env.DEV && ArchivePreview && (
              <Route path="/apercu-archives" element={<Suspense fallback={<p>Chargement de l’aperçu…</p>}><ArchivePreview /></Suspense>} />
            )}
            <Route element={<RequireAuth />}>
              <Route path="/travaux" element={<Works />} />
              <Route path="/propositions" element={<Proposals />} />
              <Route path="/profil" element={<Profile />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/mes-sejours" element={<MyStays />} />
              <Route path="/sejour-pratique" element={<PracticalStay />} />
              <Route element={<ProfileRequired />}>
                <Route path="/reservation" element={<Booking />} />
              </Route>
              <Route element={<ProfileRequired allowOwner />}>
                <Route path="/gestion" element={<Owner />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
