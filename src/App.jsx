import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AuthLayout from './layouts/AuthLayout.jsx'
import RequireAuth from './components/auth/RequireAuth.jsx'
import WelcomePage from './pages/WelcomePage.jsx'

const AdministratorPortalLayout = lazy(() => import('./layouts/AdministratorPortalLayout.jsx'))
const EmployeePortalLayout = lazy(() => import('./layouts/EmployeePortalLayout.jsx'))
const ManagerPortalLayout = lazy(() => import('./layouts/ManagerPortalLayout.jsx'))

// Auth pages
const AdministratorLogin = lazy(() => import('./pages/AdministratorLogin.jsx'))
const EmployeeLogin = lazy(() => import('./pages/EmployeeLogin.jsx'))
const ManagerLogin = lazy(() => import('./pages/ManagerLogin.jsx'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))

// Live authenticated pages (100% wired to FastAPI + PostgreSQL)
const LiveDashboard = lazy(() => import('./pages/live/LiveDashboard.jsx'))
const LiveAssistant = lazy(() => import('./pages/live/LiveAssistant.jsx'))
const LiveEmployees = lazy(() => import('./pages/live/LiveEmployees.jsx'))
const LiveDepartments = lazy(() => import('./pages/live/LiveDepartments.jsx'))
const LivePayroll = lazy(() => import('./pages/live/LivePayroll.jsx'))
const LiveExpenses = lazy(() => import('./pages/live/LiveExpenses.jsx'))
const LiveAttendance = lazy(() => import('./pages/live/LiveAttendance.jsx'))
const LiveTasks = lazy(() => import('./pages/live/LiveTasks.jsx'))
const LiveProjects = lazy(() => import('./pages/live/LiveProjects.jsx'))
const LiveQueries = lazy(() => import('./pages/live/LiveQueries.jsx'))
const LiveDocuments = lazy(() => import('./pages/live/LiveDocuments.jsx'))
const LiveReports = lazy(() => import('./pages/live/LiveReports.jsx'))
const LiveSettings = lazy(() => import('./pages/live/LiveSettings.jsx'))

// Isolated sample preview pages (/demo/*)
const AdminAIChat = lazy(() => import('./pages/admin/AdminAIChat.jsx'))
const AdminWorkspace = lazy(() => import('./pages/admin/AdminWorkspace.jsx'))
const EmployeeAIChat = lazy(() => import('./pages/employee/EmployeeAIChat.jsx'))
const EmployeeDashboard = lazy(() => import('./pages/employee/EmployeeDashboard.jsx'))
const EmployeePayslips = lazy(() => import('./pages/employee/EmployeePayslips.jsx'))
const EmployeeTasks = lazy(() => import('./pages/employee/EmployeeTasks.jsx'))
const EmployeeExpenses = lazy(() => import('./pages/employee/EmployeeExpenses.jsx'))
const EmployeeFinancialDocuments = lazy(() => import('./pages/employee/EmployeeFinancialDocuments.jsx'))
const EmployeeAttendance = lazy(() => import('./pages/employee/EmployeeAttendance.jsx'))
const EmployeeProfileSettings = lazy(() => import('./pages/employee/EmployeeProfileSettings.jsx'))
const ManagerAIChat = lazy(() => import('./pages/manager/ManagerAIChat.jsx'))
const ManagerDashboard = lazy(() => import('./pages/manager/ManagerDashboard.jsx'))
const ManagerSalaryManagement = lazy(() => import('./pages/manager/ManagerSalaryManagement.jsx'))
const ManagerTasks = lazy(() => import('./pages/manager/ManagerTasks.jsx'))
const ManagerAttendance = lazy(() => import('./pages/manager/ManagerAttendance.jsx'))
const ManagerQueries = lazy(() => import('./pages/manager/ManagerQueries.jsx'))
const ManagerDocuments = lazy(() => import('./pages/manager/ManagerDocuments.jsx'))
const ManagerPersonalFinance = lazy(() => import('./pages/manager/ManagerPersonalFinance.jsx'))
const ManagerProfile = lazy(() => import('./pages/manager/ManagerProfile.jsx'))

function DemoQueriesNotice() {
  return (
    <section className="coral-sheet p-8 max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">Queries Preview</h1>
      <p className="mt-2 text-sm text-[var(--color-muted)] leading-6">
        This isolated sample preview does not connect to your organization database. Sign in to the live
        employee portal to submit queries to your manager or administrator and track replies.
      </p>
    </section>
  )
}

function RouteFallback() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-sm text-[var(--color-muted)]" role="status">
      Loading workspace…
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/login" element={<Navigate to="/" replace />} />

        <Route element={<AuthLayout />}>
          <Route path="/login/employee" element={<EmployeeLogin />} />
          <Route path="/login/manager" element={<ManagerLogin />} />
          <Route path="/login/administrator" element={<AdministratorLogin />} />
          <Route path="/forgot-password/:role" element={<ForgotPassword />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Authenticated Employee Portal — every route connected to PostgreSQL */}
        <Route element={<RequireAuth role="employee" />}>
          <Route element={<EmployeePortalLayout />}>
            <Route path="/employee/dashboard" element={<LiveDashboard role="employee" />} />
            <Route path="/employee/assistant" element={<LiveAssistant role="employee" />} />
            <Route path="/employee/payslips" element={<LivePayroll role="employee" personalOnly />} />
            <Route path="/employee/payments" element={<LivePayroll role="employee" personalOnly />} />
            <Route path="/employee/attendance" element={<LiveAttendance role="employee" />} />
            <Route path="/employee/tasks" element={<LiveTasks role="employee" />} />
            <Route path="/employee/expenses" element={<LiveExpenses role="employee" />} />
            <Route path="/employee/queries" element={<LiveQueries role="employee" />} />
            <Route path="/employee/documents" element={<LiveDocuments role="employee" />} />
            <Route path="/employee/profile" element={<LiveSettings role="employee" />} />
          </Route>
        </Route>

        {/* Authenticated Manager Portal — every route connected to PostgreSQL */}
        <Route element={<RequireAuth role="manager" />}>
          <Route element={<ManagerPortalLayout />}>
            <Route path="/manager/dashboard" element={<LiveDashboard role="manager" />} />
            <Route path="/manager/assistant" element={<LiveAssistant role="manager" />} />
            <Route path="/manager/employees" element={<LiveEmployees role="manager" />} />
            <Route path="/manager/payroll" element={<LivePayroll role="manager" />} />
            <Route path="/manager/attendance" element={<LiveAttendance role="manager" />} />
            <Route path="/manager/tasks" element={<LiveTasks role="manager" />} />
            <Route path="/manager/projects" element={<LiveProjects role="manager" />} />
            <Route path="/manager/queries" element={<LiveQueries role="manager" />} />
            <Route path="/manager/documents" element={<LiveDocuments role="manager" />} />
            <Route path="/manager/reports" element={<LiveReports />} />
            <Route path="/manager/analytics" element={<LiveReports />} />
            <Route path="/manager/personal-finance" element={<LivePayroll role="manager" personalOnly />} />
            <Route path="/manager/profile" element={<LiveSettings role="manager" />} />
          </Route>
        </Route>

        {/* Authenticated Administrator Portal — every route connected to PostgreSQL */}
        <Route element={<RequireAuth role="administrator" />}>
          <Route element={<AdministratorPortalLayout />}>
            <Route path="/administrator/dashboard" element={<LiveDashboard role="administrator" />} />
            <Route path="/administrator/assistant" element={<LiveAssistant role="administrator" />} />
            <Route path="/administrator/employees" element={<LiveEmployees role="administrator" />} />
            <Route path="/administrator/departments" element={<LiveDepartments />} />
            <Route path="/administrator/payroll" element={<LivePayroll role="administrator" />} />
            <Route path="/administrator/finance" element={<LiveExpenses role="administrator" />} />
            <Route path="/administrator/attendance" element={<LiveAttendance role="administrator" />} />
            <Route path="/administrator/tasks" element={<LiveTasks role="administrator" />} />
            <Route path="/administrator/projects" element={<LiveProjects role="administrator" />} />
            <Route path="/administrator/queries" element={<LiveQueries role="administrator" />} />
            <Route path="/administrator/documents" element={<LiveDocuments role="administrator" />} />
            <Route path="/administrator/reports" element={<LiveReports />} />
            <Route path="/administrator/settings" element={<LiveSettings role="administrator" />} />
          </Route>
        </Route>

        {/* Isolated Sample Previews (/demo/*) */}
        <Route element={<EmployeePortalLayout />}>
          <Route path="/demo/employee/dashboard" element={<EmployeeDashboard />} />
          <Route path="/demo/employee/assistant" element={<EmployeeAIChat />} />
          <Route path="/demo/employee/payslips" element={<EmployeePayslips />} />
          <Route path="/demo/employee/payments" element={<EmployeePayslips />} />
          <Route path="/demo/employee/attendance" element={<EmployeeAttendance />} />
          <Route path="/demo/employee/tasks" element={<EmployeeTasks />} />
          <Route path="/demo/employee/expenses" element={<EmployeeExpenses />} />
          <Route path="/demo/employee/queries" element={<DemoQueriesNotice />} />
          <Route path="/demo/employee/documents" element={<EmployeeFinancialDocuments />} />
          <Route path="/demo/employee/profile" element={<EmployeeProfileSettings />} />
        </Route>
        <Route element={<ManagerPortalLayout />}>
          <Route path="/demo/manager/dashboard" element={<ManagerDashboard />} />
          <Route path="/demo/manager/assistant" element={<ManagerAIChat />} />
          <Route path="/demo/manager/employees" element={<ManagerSalaryManagement />} />
          <Route path="/demo/manager/payroll" element={<ManagerSalaryManagement section="payroll" />} />
          <Route path="/demo/manager/tasks" element={<ManagerTasks />} />
          <Route path="/demo/manager/attendance" element={<ManagerAttendance />} />
          <Route path="/demo/manager/projects" element={<Navigate to="/demo/manager/dashboard" replace />} />
          <Route path="/demo/manager/queries" element={<ManagerQueries />} />
          <Route path="/demo/manager/documents" element={<ManagerDocuments />} />
          <Route path="/demo/manager/reports" element={<ManagerDocuments />} />
          <Route path="/demo/manager/analytics" element={<ManagerDashboard />} />
          <Route path="/demo/manager/personal-finance" element={<ManagerPersonalFinance />} />
          <Route path="/demo/manager/profile" element={<ManagerProfile />} />
        </Route>
        <Route element={<AdministratorPortalLayout />}>
          <Route path="/demo/administrator/dashboard" element={<AdminWorkspace section="dashboard" />} />
          <Route path="/demo/administrator/assistant" element={<AdminAIChat />} />
          <Route path="/demo/administrator/employees" element={<AdminWorkspace section="employees" />} />
          <Route path="/demo/administrator/departments" element={<AdminWorkspace section="departments" />} />
          <Route path="/demo/administrator/payroll" element={<AdminWorkspace section="finance" />} />
          <Route path="/demo/administrator/finance" element={<AdminWorkspace section="finance" />} />
          <Route path="/demo/administrator/attendance" element={<AdminWorkspace section="dashboard" />} />
          <Route path="/demo/administrator/tasks" element={<AdminWorkspace section="projects" />} />
          <Route path="/demo/administrator/projects" element={<AdminWorkspace section="projects" />} />
          <Route path="/demo/administrator/queries" element={<AdminWorkspace section="dashboard" />} />
          <Route path="/demo/administrator/documents" element={<AdminWorkspace section="reports" />} />
          <Route path="/demo/administrator/reports" element={<AdminWorkspace section="reports" />} />
          <Route path="/demo/administrator/settings" element={<AdminWorkspace section="settings" />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
