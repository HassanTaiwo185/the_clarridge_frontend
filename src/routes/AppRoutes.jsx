import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from '../pages/Home';
import AdminRoute from './AdminRoute';

const Signup = lazy(() => import('../pages/Signup'));
const VerifyEmail = lazy(() => import('../pages/VerifyEmail'));
const Login = lazy(() => import('../pages/Login'));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword'));
const EmailVerifiedConfirmation = lazy(() => import('../pages/EmailVerifiedConfirmation'));
const Dashboard = lazy(() => import('../pages/Dashboard'));
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));
const DashboardOverview = lazy(() => import('../pages/admin/DashboardOverview'));
const ProgrammesManage = lazy(() => import('../pages/admin/ProgrammesManage'));
const ApplicationsManage = lazy(() => import('../pages/admin/ApplicationsManage'));
const CollegiumManage = lazy(() => import('../pages/admin/CollegiumManage'));
const TestimonialsManage = lazy(() => import('../pages/admin/TestimonialsManage'));
const ArticlesManage = lazy(() => import('../pages/admin/ArticlesManage'));
const UsersManage = lazy(() => import('../pages/admin/UsersManage'));
const SettingsPage = lazy(() => import('../pages/admin/SettingsPage'));
const OpportunitiesManage = lazy(() => import('../pages/admin/OpportunitiesManage'));
const CalendarManage = lazy(() => import('../pages/admin/CalendarManage'));
const Programmes = lazy(() => import('../pages/Programmes'));
const ObservatoryManage = lazy(() => import('../pages/admin/ObservatoryManage'));
const ObservatoryPostDetail = lazy(() => import('../pages/ObservatoryPostDetail'));
const Opportunities = lazy(() => import('../pages/Opportunities'));
const Apply = lazy(() => import('../pages/Apply'));
const ApplyConfirmation = lazy(() => import('../pages/ApplyConfirmation'));
const Articles = lazy(() => import('../pages/Articles'));
const ArticleDetail = lazy(() => import('../pages/ArticleDetail'));
const Calendar = lazy(() => import('../pages/Calendar'));
const Donate = lazy(() => import('../pages/Donate'));
const NotFound = lazy(() => import('../pages/NotFound'));
const TeamManage = lazy(() => import('../pages/admin/TeamManage'));
const ImpactManage = lazy(() => import('../pages/admin/ImpactManage'));
const ApplicationReports = lazy(() => import('../pages/admin/ApplicationReports'));









export default function AppRoutes() {
  return (
    <Suspense fallback={<div className="text-center py-5"><div className="spinner-border" role="status"><span className="visually-hidden">Loading...</span></div></div>}>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/programmes" element={<Programmes />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/verified" element={<EmailVerifiedConfirmation />} />
      <Route path="/observatory/:slug" element={<ObservatoryPostDetail />} />
      <Route path="/opportunities" element={<Opportunities />} />
      <Route path="/apply" element={<Apply />} />
      <Route path="/apply/confirmation" element={<ApplyConfirmation />} /> 
     <Route path="/articles" element={<Articles />} />
      <Route path="/articles/:slug" element={<ArticleDetail />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/donate" element={<Donate />} />
      <Route path="/calendar" element={<Calendar />} />

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<DashboardOverview />} />
        <Route path="programmes" element={<ProgrammesManage />} />
        <Route path="applications" element={<ApplicationsManage />} />
        <Route path="reports" element={<ApplicationReports />} />
        <Route path="collegium" element={<CollegiumManage />} />
        <Route path="testimonials" element={<TestimonialsManage />} />
        <Route path="articles" element={<ArticlesManage />} />
        <Route path="users" element={<UsersManage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="opportunities" element={<OpportunitiesManage />} />
        <Route path="calendar" element={<CalendarManage />} />
        <Route path="observatory" element={<ObservatoryManage />} />
        <Route path="team" element={<TeamManage />} />
<Route path="impact" element={<ImpactManage />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
}