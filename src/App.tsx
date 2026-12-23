import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { LanguageProvider } from './contexts/LanguageContext'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { SupabaseNotice } from './components/layout/SupabaseNotice'
import { AdminPage } from './pages/AdminPage'
import { AuthPage } from './pages/AuthPage'
import { CurrentAffairsPage } from './pages/CurrentAffairsPage'
import { DailyQuizPage } from './pages/DailyQuizPage'
import { DashboardPage } from './pages/DashboardPage'
import { ExamDetailPage } from './pages/ExamDetailPage'
import { HomePage } from './pages/HomePage'
import { MockTestPage } from './pages/MockTestPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PerformancePage } from './pages/PerformancePage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { StudyMaterialsPage } from './pages/StudyMaterialsPage'
import { SyllabusPage } from './pages/SyllabusPage'

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
            <SupabaseNotice />
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/exams/:slug" element={<ExamDetailPage />} />
                <Route path="/syllabus" element={<SyllabusPage />} />
                <Route path="/materials" element={<StudyMaterialsPage />} />
                <Route path="/daily-quiz" element={<DailyQuizPage />} />
                <Route path="/mock-tests" element={<MockTestPage />} />
                <Route path="/current-affairs" element={<CurrentAffairsPage />} />
                <Route path="/performance" element={<PerformancePage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  )
}

export default App
