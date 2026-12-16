import RoleLoginForm from '../components/auth/RoleLoginForm.jsx'

export default function EmployeeLogin() {
  return <RoleLoginForm role="employee" title="Employee login" description="Use your employee ID or work email to sign in to the employee portal." identifierLabel="Employee ID or email" identifierName="identifier" placeholder="EMP-1042 or you@company.com" />
}
