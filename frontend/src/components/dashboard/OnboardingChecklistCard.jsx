import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const ONBOARDING_STEPS = [
  {
    id: 'profile',
    title: 'Cập nhật địa chỉ & logo xưởng',
    desc: 'Hoàn thiện hồ sơ xưởng và gắn thương hiệu lên báo giá.',
    path: '/profile',
    cta: 'Thiết lập hồ sơ'
  },
  {
    id: 'team',
    title: 'Tạo tài khoản nhân viên',
    desc: 'Thêm Kỹ thuật viên trưởng hoặc Nhân viên tư vấn vào xưởng.',
    path: '/account?tab=team',
    cta: 'Quản lý nhân sự'
  },
  {
    id: 'build',
    title: 'Tạo bản độ 3D đầu tiên',
    desc: 'Thử phối màu sơn, mâm và cánh gió trong Studio 3D.',
    path: '/configurator',
    cta: 'Mở Studio 3D'
  },
  {
    id: 'quotation',
    title: 'Lập báo giá đầu tiên',
    desc: 'Tạo báo giá cho khách và theo dõi trạng thái duyệt.',
    path: '/quotation',
    cta: 'Tạo báo giá'
  }
]

export default function OnboardingChecklistCard({ garage, trialDaysRemaining, onDismiss }) {
  const navigate = useNavigate()
  const [completedIds, setCompletedIds] = useState([])

  const toggleStep = (id) => {
    setCompletedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  const percent = Math.round((completedIds.length / ONBOARDING_STEPS.length) * 100)

  return (
    <section
      className="rounded-2xl p-6 bg-white dark:bg-[#14151D] border border-[#0213B2]/25 dark:border-[#60A5FA]/30 shadow-sm space-y-4"
      data-preserve-white="true"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] dark:bg-[#1E293B] text-[#0213B2] dark:text-[#60A5FA] text-[11px] font-semibold">
              Checklist bắt đầu nhanh • Còn {trialDaysRemaining} ngày dùng thử
            </span>
            <span className="text-xs font-bold text-[#0213B2] dark:text-[#60A5FA]">{percent}% hoàn thành</span>
          </div>
          <h2 className="text-lg font-extrabold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
            Chào mừng {garage?.garageName || 'xưởng mới'} đến với VIRTUAL TUNE
          </h2>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white self-start sm:self-center cursor-pointer"
        >
          Đóng checklist
        </button>
      </div>

      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#282A3A] overflow-hidden">
        <div
          className="h-full rounded-full bg-[#0213B2] dark:bg-[#60A5FA] transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        {ONBOARDING_STEPS.map((step) => {
          const done = completedIds.includes(step.id)
          return (
            <div
              key={step.id}
              className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                done
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                  : 'bg-slate-50 dark:bg-[#1B1D28] border-slate-200 dark:border-[#282A3A]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleStep(step.id)}
                  aria-label={`Đánh dấu hoàn thành: ${step.title}`}
                  className="mt-0.5 text-[#0213B2] dark:text-[#60A5FA] cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-lg">
                    {done ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                </button>
                <div>
                  <h3 className={`text-xs font-bold ${done ? 'line-through text-slate-400' : 'text-[#111827] dark:text-[#F8FAFC]'}`}>
                    {step.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void navigate(step.path)}
                className="text-xs font-semibold text-[#0213B2] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
              >
                <span>{step.cta}</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
