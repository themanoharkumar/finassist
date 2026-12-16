import RoleLoginForm from '../components/auth/RoleLoginForm.jsx'

export default function AdministratorLogin() {
  return <RoleLoginForm role="administrator" title="Administrator login" description="Use your administrator email to sign in to the system portal." identifierLabel="Administrator email" identifierName="email" identifierType="email" placeholder="admin@company.com" />
}
