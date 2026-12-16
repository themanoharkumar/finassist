import RoleLoginForm from '../components/auth/RoleLoginForm.jsx'

export default function ManagerLogin() {
  return <RoleLoginForm role="manager" title="Manager / Boss login" description="Use your company email to sign in to the manager portal." identifierLabel="Company email" identifierName="email" identifierType="email" placeholder="manager@company.com" />
}
