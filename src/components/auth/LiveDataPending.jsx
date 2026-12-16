import { ShieldAlert } from 'lucide-react'

export default function LiveDataPending() {
  return <section className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950" role="status">
    <h1 className="flex items-center gap-2 text-lg font-semibold"><ShieldAlert size={19}/>Live data connection required</h1>
    <p className="mt-2 text-sm leading-6">You are signed in and your role is verified. This page’s records and actions are still sample UI and are not connected to the backend, so they are hidden here. Use the <code>/demo/...</code> preview routes to view sample data.</p>
  </section>
}
