import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import BookDetailPage from './pages/BookDetailPage';
import SavedBooksPage from './pages/SavedBooksPage';
import ChatPage from './pages/ChatPage';
import NotificationsPage from './pages/NotificationsPage';
import ComingSoonPage from './pages/ComingSoonPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import ProfilePage from './pages/ProfilePage';
import DonateBookPage from './pages/DonateBookPage';
import MyDonationsPage from './pages/MyDonationsPage';
import RequestsPage from './pages/RequestsPage';
import AdminPage from './pages/AdminPage';
import WantedBoardPage from './pages/WantedBoardPage';
import StaticInfoPage from './pages/StaticInfoPages';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/chat" element={<ChatPage />} />
      <Route path="/explore" element={<ExplorePage />} />
      <Route path="/wanted" element={<WantedBoardPage />} />
      <Route path="/about" element={<StaticInfoPage pageKey="about" />} />
      <Route path="/faq" element={<StaticInfoPage pageKey="faq" />} />
      <Route path="/contact" element={<StaticInfoPage pageKey="contact" />} />
      <Route path="/privacy" element={<StaticInfoPage pageKey="privacy" />} />
      <Route path="/terms" element={<StaticInfoPage pageKey="terms" />} />
      <Route path="/safety-tips" element={<StaticInfoPage pageKey="safety-tips" />} />
      <Route
        path="/wishlist"
        element={
          <ProtectedRoute>
            <SavedBooksPage kind="wishlist" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/favorites"
        element={
          <ProtectedRoute>
            <SavedBooksPage kind="favorite" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />
      <Route path="/books/:idOrSlug" element={<BookDetailPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/donate"
        element={
          <ProtectedRoute roles={['DONOR', 'BOTH', 'ADMIN']}>
            <DonateBookPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/donations/:id/edit"
        element={
          <ProtectedRoute roles={['DONOR', 'BOTH', 'ADMIN']}>
            <DonateBookPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-donations"
        element={
          <ProtectedRoute roles={['DONOR', 'BOTH', 'ADMIN']}>
            <MyDonationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/requests"
        element={
          <ProtectedRoute>
            <RequestsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
