import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { adminApi, authApi } from '../services/api'
import { getEnglishApiError } from '../utils/authErrorMessages'

export default function AdminOverviewPage() {
  const [garages, setGarages] = useState([])
  const [owners, setOwners] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const [gList, uList] = await Promise.all([
        adminApi.listGarages(),
        authApi.getAllUsers()
      ])
      setGarages(Array.isArray(gList) ? gList : [])
      setOwners(
        (Array.isArray(uList) ? uList : []).filter((u) => u.role === 'GARAGE_OWNER')
      )
    } catch {
      setGarages([])
      setOwners([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const handleManualVerify = async (ownerId) => {
    try {
      const updated = await adminApi.verifyUserEmailManually(ownerId)
      setOwners((prev) => prev.map((o) => (o.id === ownerId ? updated : o)))
      setToast(`Manually verified ${updated.fullName} and activated 14-day Pro trial!`)
      setTimeout(() => setToast(null), 4000)
    } catch (err) {
      setToast(getEnglishApiError(err, 'Manual verification failed.'))
      setTimeout(() => setToast(null), 4000)
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] py-8 px-4 sm:px-6 lg:px-8 bg-[#F3F5FA] dark:bg-[#0B0C10] text-[#111827] dark:text-[#F8FAFC]">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[#0213B2] text-white text-xs font-bold shadow-xl">
          {toast}
        </div>
      )}

      <div className="max-w-6xl mx-auto space-y-6">
        <div className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold font-['Montserrat']">
              VIRTUAL TUNE Platform Admin
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Registered garages overview, manual email verification for demos (ADM-09), and cross-garage staff directory.
            </p>
          </div>
          <Link
            to="/account?tab=team"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold shrink-0"
          >
            <span className="material-symbols-outlined text-base">group</span>
            <span>Browse Staff by Garage</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl p-5 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A]">
            <div className="text-xs text-slate-500 dark:text-slate-300">Total Registered Garages</div>
            <div className="text-2xl font-extrabold mt-1">{garages.length}</div>
          </div>
          <div className="rounded-2xl p-5 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A]">
            <div className="text-xs text-slate-500 dark:text-slate-300">Unverified Garage Owners</div>
            <div className="text-2xl font-extrabold text-amber-600 mt-1">
              {owners.filter((o) => !o.emailVerified).length}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-[#282A3A]">
            <h2 className="text-base font-bold font-['Montserrat']">
              Garage Owners &amp; Email Verification Status (ADM-09)
            </h2>
          </div>
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-500">Loading garages...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#1B1D28] border-b border-slate-200 dark:border-[#282A3A] uppercase text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Garage Owner</th>
                    <th className="py-3 px-4">Garage</th>
                    <th className="py-3 px-4">Email Verification</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#282A3A]">
                  {owners.map((owner) => (
                    <tr key={owner.id}>
                      <td className="py-3.5 px-4">
                        <div className="font-bold">{owner.fullName}</div>
                        <div className="text-slate-500 dark:text-slate-300">{owner.email}</div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold">{owner.garageName || '—'}</td>
                      <td className="py-3.5 px-4">
                        {owner.emailVerified ? (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
                            Verified
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold">
                            Unverified
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {!owner.emailVerified && (
                          <button
                            type="button"
                            onClick={() => void handleManualVerify(owner.id)}
                            className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                          >
                            Verify Manually
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
