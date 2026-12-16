import { useAuth } from '../../context/AuthContext.jsx'
import EmployeeDemoBadge from '../../components/employee/EmployeeDemoBadge.jsx'
import { employeeProfileDemo } from '../../data/employeeDemoData.js'

export default function EmployeeProfileSettings() {
  const { user } = useAuth()
  const fields = [['Employee name', user?.name || employeeProfileDemo.name], ['Employee ID', employeeProfileDemo.employeeId], ['Department', employeeProfileDemo.department], ['Designation', employeeProfileDemo.designation], ['Email', user?.email || 'Not connected in demo']]
  return <div className="mx-auto max-w-3xl space-y-5"><header><h1 className="text-2xl font-bold">Profile settings</h1><p className="mt-1 text-sm text-slate-500">Profile details for this employee portal demonstration.</p></header><EmployeeDemoBadge /><section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"><div className="mb-5 grid size-16 place-items-center rounded-full bg-gradient-to-br from-sky-300 to-violet-400 text-xl font-bold text-slate-900">{(user?.name || employeeProfileDemo.name).split(/\s+/).map((part) => part[0]).slice(0,2).join('')}</div><div className="grid gap-4 sm:grid-cols-2">{fields.map(([label,value])=><label key={label} className="text-xs font-medium text-slate-500">{label}<input readOnly value={value} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800" /></label>)}</div><p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Demonstration profile is read-only. Production profile changes require authenticated backend endpoints.</p></section></div>
}
