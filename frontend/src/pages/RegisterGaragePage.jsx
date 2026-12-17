import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

function isValidEmailAddress(email) {
  if (!email || email.includes(' ')) return false
  const atIdx = email.indexOf('@')
  if (atIdx <= 0 || atIdx !== email.lastIndexOf('@')) return false
  const domain = email.slice(atIdx + 1)
  const dotIdx = domain.lastIndexOf('.')
  return dotIdx > 0 && dotIdx < domain.length - 1
}

function isValidVnPhone(phone) {
  const normalized = phone.replaceAll(/[\s.-]/g, '')
  let digits = null
  if (normalized.startsWith('+84')) {
    digits = normalized.slice(3)
  } else if (normalized.startsWith('0')) {
    digits = normalized.slice(1)
  }
  if (!digits || digits.length < 8 || digits.length > 10) return false
  return [...digits].every(ch => ch >= '0' && ch <= '9')
}

const TRIAL_BENEFITS = [
  {
    icon: 'workspace_premium',
    title: 'Trong 14 ngày dùng thử (quyền lợi gói Pro)',
    desc: 'Tối đa 15 tài khoản nhân viên & 6 khoang thi công để vận hành trọn vẹn cả xưởng.'
  },
  {
    icon: 'view_in_ar',
    title: 'Tư vấn 3D trực quan ngay tại bàn',
    desc: 'Lưu tới 500 bản độ, gắn logo & màu thương hiệu riêng của xưởng lên báo giá.'
  },
  {
    icon: 'verified',
    title: 'Kiểm tra tương thích & xuất lệnh thi công',
    desc: 'Hạn chế lắp nhầm phụ tùng, lập báo giá minh bạch và theo dõi tiến độ từng khoang.'
  }
]

const PRICING_TIERS = [
  { name: 'Starter', price: '499.000đ', period: '/tháng' },
  { name: 'Pro', price: '899.000đ', period: '/tháng', highlight: true },
  { name: 'Business', price: '1.490.000đ', period: '/tháng' }
]

function evaluatePasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: '', barColor: 'bg-slate-600', textColor: 'text-slate-400' }
  let score = 0
  if (pwd.length >= 8) score += 1
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1
  if (/\d/.test(pwd)) score += 1
  if (/[^A-Za-z0-9]/.test(pwd) || pwd.length >= 12) score += 1

  if (score <= 1) return { score: 1, label: 'Yếu', barColor: 'bg-red-500', textColor: 'text-red-400' }
  if (score === 2) return { score: 2, label: 'Trung bình', barColor: 'bg-amber-500', textColor: 'text-amber-400' }
  if (score === 3) return { score: 3, label: 'Mạnh', barColor: 'bg-emerald-500', textColor: 'text-emerald-400' }
  return { score: 4, label: 'Rất mạnh', barColor: 'bg-[#60A5FA]', textColor: 'text-[#93C5FD]' }
}

function validateSingleField(field, value) {
  const trimmed = (value || '').trim()
  switch (field) {
    case 'garageName':
      return !trimmed ? 'Vui lòng nhập tên xưởng.' : null
    case 'ownerFullName':
      return !trimmed ? 'Vui lòng nhập tên chủ xưởng.' : null
    case 'email':
      if (!trimmed) return 'Vui lòng nhập địa chỉ email.'
      return isValidEmailAddress(trimmed) ? null : 'Địa chỉ email không đúng định dạng.'
    case 'phone':
      if (!trimmed) return 'Vui lòng nhập số điện thoại.'
      return isValidVnPhone(trimmed)
        ? null
        : 'Số điện thoại không hợp lệ (VD: 0901234567).'
    case 'password':
      if (!value) return 'Vui lòng nhập mật khẩu.'
      return value.length >= 8 ? null : 'Mật khẩu phải có ít nhất 8 ký tự.'
    default:
      return null
  }
}

function buildFormValidationErrors(form, agreedTerms, existingEmailError) {
  const nextErrors = {
    garageName: validateSingleField('garageName', form.garageName),
    ownerFullName: validateSingleField('ownerFullName', form.ownerFullName),
    email: validateSingleField('email', form.email),
    phone: validateSingleField('phone', form.phone),
    password: validateSingleField('password', form.password),
    terms: agreedTerms ? null : 'Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.'
  }
  if (existingEmailError && !nextErrors.email) {
    nextErrors.email = existingEmailError
  }
  return nextErrors
}

function PolicyConsentModal({ onClose, onAgree }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Điều khoản sử dụng và Chính sách bảo mật"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Đóng cửa sổ điều khoản"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm cursor-default"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-[#12141E] border border-white/15 p-6 text-slate-200 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="text-base font-bold font-['Montserrat'] text-white">
            Điều khoản sử dụng &amp; Bảo vệ dữ liệu cá nhân
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Đóng"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>
        <div className="text-xs leading-relaxed space-y-2.5 text-slate-300 max-h-72 overflow-y-auto pr-1">
          <p>
            Tuân thủ <strong className="text-white">Nghị định 13/2023/NĐ-CP</strong> về Bảo vệ dữ liệu cá nhân của Chính phủ Việt Nam:
          </p>
          <p>
            <strong className="text-white">1. Mục đích xử lý dữ liệu:</strong> VIRTUAL TUNE thu thập họ tên, email, số điện thoại và thông tin xưởng của bạn để khởi tạo tài khoản, xác thực đăng nhập, khôi phục mật khẩu và cung cấp dịch vụ dùng thử/thuê bao.
          </p>
          <p>
            <strong className="text-white">2. Lưu trữ &amp; bảo mật:</strong> Mật khẩu được mã hóa một chiều (BCrypt); dữ liệu từng xưởng được cô lập ở tầng dịch vụ và không chia sẻ cho bên thứ ba ngoài phạm vi vận hành nền tảng.
          </p>
          <p>
            <strong className="text-white">3. Quyền của chủ thể dữ liệu:</strong> Bạn có quyền truy cập, chỉnh sửa thông tin cá nhân, yêu cầu ngừng xử lý hoặc xóa tài khoản bất cứ lúc nào trong phần Quản lý tài khoản hoặc liên hệ bộ phận hỗ trợ.
          </p>
        </div>
        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onAgree}
            className="px-4 py-2 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold cursor-pointer"
          >
            Đồng ý &amp; Đóng
          </button>
        </div>
      </div>
    </div>
  )
}

export default function RegisterGaragePage() {
  const navigate = useNavigate()
  const { registerGarage, openLoginModal } = useAuth()

  const [form, setForm] = useState({
    garageName: '',
    ownerFullName: '',
    email: '',
    phone: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [agreedTerms, setAgreedTerms] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [checkingEmail, setCheckingEmail] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [policyModalOpen, setPolicyModalOpen] = useState(false)

  const strength = evaluatePasswordStrength(form.password)

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (fieldErrors[field]) {
      setFieldErrors(prev => ({ ...prev, [field]: null }))
    }
    if (submitError) setSubmitError(null)
  }

  const handleBlur = async (field) => {
    const basicErr = validateSingleField(field, form[field])
    setFieldErrors(prev => ({ ...prev, [field]: basicErr }))

    if (field === 'email' && !basicErr) {
      setCheckingEmail(true)
      try {
        const res = await authApi.checkEmail(form.email.trim())
        if (res?.exists) {
          setFieldErrors(prev => ({
            ...prev,
            email: 'Email này đã được đăng ký. Bạn có thể đăng nhập hoặc dùng email khác.'
          }))
        }
      } catch {
        // Ignore transient network check errors on blur; submit will validate server-side
      } finally {
        setCheckingEmail(false)
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError(null)

    const nextErrors = buildFormValidationErrors(form, agreedTerms, fieldErrors.email)
    setFieldErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) {
      return
    }

    setSubmitting(true)
    const res = await registerGarage({
      garageName: form.garageName.trim(),
      ownerFullName: form.ownerFullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password
    })
    setSubmitting(false)

    if (!res.success) {
      setSubmitError(res.message)
      return
    }

    void navigate('/dashboard?onboarding=1')
  }

  const handleOpenSignIn = () => {
    void navigate('/')
    openLoginModal()
  }

  const inputClass = (hasError) =>
    `w-full px-3.5 py-2.5 rounded-[12px] bg-[#1B1E2E] text-sm font-sans text-white placeholder-slate-400 border transition-all focus:outline-none ${
      hasError
        ? 'border-red-500 focus:border-red-400 focus:ring-2 focus:ring-red-500/30'
        : 'border-white/15 focus:border-[#60A5FA] focus:ring-2 focus:ring-[#60A5FA]/30'
    }`

  return (
    <div
      data-preserve-bg="true"
      className="min-h-[calc(100vh-64px)] py-8 px-4 sm:px-6 lg:px-8 bg-[#0B0C10] text-white flex items-center justify-center font-sans"
    >
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-white/10 bg-[#12141E] shadow-2xl">
        {/* Panel trái: ẩn trên màn hình hẹp (< lg), nền tối kết hợp ảnh xe mờ, không khung viền thẻ */}
        <div className="hidden lg:flex lg:col-span-5 relative p-8 flex-col justify-between bg-[#0E111B] border-r border-white/10 overflow-hidden">
          <img
            src="/images/cars/ferrari-458.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none select-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0E111B]/85 via-[#0E111B]/90 to-[#0B0C10]/95 pointer-events-none" />

          <div className="relative z-10 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0213B2]/35 border border-[#60A5FA]/40 text-xs font-semibold text-[#93C5FD]">
                <span className="material-symbols-outlined text-sm">schedule</span>
                <span>Dùng thử miễn phí 14 ngày</span>
              </span>

              <h1 className="text-2xl font-extrabold font-['Montserrat'] mt-4 leading-snug text-white">
                Đăng ký xưởng độ trên{' '}
                <span className="whitespace-nowrap text-[#93C5FD]">VIRTUAL TUNE</span>
              </h1>
              <p className="text-sm text-slate-200 mt-2 leading-relaxed">
                Mô phỏng 3D ngay tại bàn tư vấn, kiểm tra tương thích phụ tùng và quản trị xưởng gọn trên một nền tảng.
              </p>
            </div>

            {/* 3 lợi ích gọn: bỏ khung viền thẻ, chỉ giữ icon + 2 dòng chữ */}
            <div className="space-y-5 pt-2">
              {TRIAL_BENEFITS.map((item) => (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0213B2]/30 border border-[#60A5FA]/25 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-lg text-[#93C5FD]">{item.icon}</span>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white leading-snug">{item.title}</h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3 ô giá rõ ràng ở chân panel */}
          <div className="relative z-10 pt-6 mt-8 border-t border-white/10 space-y-2.5">
            <p className="text-xs font-semibold text-slate-300">
              Bảng giá sau thời gian dùng thử:
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {PRICING_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={`p-2.5 rounded-xl border ${
                    tier.highlight
                      ? 'bg-[#0213B2]/25 border-[#60A5FA]/50'
                      : 'bg-white/[0.03] border-white/10'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-200">{tier.name}</div>
                  <div className="text-sm font-bold text-white mt-0.5">{tier.price}</div>
                  <div className="text-[11px] text-slate-300">{tier.period}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Panel phải: Form 5 trường, căn giữa theo chiều dọc */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="max-w-lg w-full mx-auto space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold font-['Montserrat'] text-white">
                Tạo tài khoản chủ xưởng
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Bạn sẽ là Chủ xưởng và có toàn quyền quản lý xưởng của mình.
              </p>
            </div>

            {submitError && (
              <div className="p-3.5 rounded-[12px] text-xs font-medium bg-red-500/15 border border-red-500/40 text-red-300 flex items-center gap-2">
                <span className="material-symbols-outlined text-base shrink-0">error</span>
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Tên xưởng */}
                <div>
                  <label htmlFor="reg-garage-name" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Tên xưởng <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="reg-garage-name"
                    type="text"
                    value={form.garageName}
                    onChange={(e) => handleChange('garageName', e.target.value)}
                    onBlur={() => handleBlur('garageName')}
                    placeholder="VD: Hanoi AutoTune Workshop"
                    className={inputClass(Boolean(fieldErrors.garageName))}
                  />
                  {fieldErrors.garageName && (
                    <p className="mt-1.5 text-xs text-red-400">{fieldErrors.garageName}</p>
                  )}
                </div>

                {/* 2. Chủ xưởng */}
                <div>
                  <label htmlFor="reg-owner-name" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Tên chủ xưởng <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="reg-owner-name"
                    type="text"
                    value={form.ownerFullName}
                    onChange={(e) => handleChange('ownerFullName', e.target.value)}
                    onBlur={() => handleBlur('ownerFullName')}
                    placeholder="VD: Nguyễn Văn Hùng"
                    className={inputClass(Boolean(fieldErrors.ownerFullName))}
                  />
                  {fieldErrors.ownerFullName && (
                    <p className="mt-1.5 text-xs text-red-400">{fieldErrors.ownerFullName}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 3. Email */}
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Email <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="reg-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      onBlur={() => void handleBlur('email')}
                      placeholder="owner@xuongdoxe.vn"
                      className={inputClass(Boolean(fieldErrors.email))}
                    />
                    {checkingEmail && (
                      <span className="absolute right-3 top-3 w-4 h-4 border-2 border-[#60A5FA] border-t-transparent rounded-full animate-spin" />
                    )}
                  </div>
                  {fieldErrors.email && (
                    <p className="mt-1.5 text-xs text-red-400">{fieldErrors.email}</p>
                  )}
                </div>

                {/* 4. Số điện thoại */}
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Số điện thoại <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    onBlur={() => handleBlur('phone')}
                    placeholder="0901234567"
                    className={inputClass(Boolean(fieldErrors.phone))}
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1.5 text-xs text-red-400">{fieldErrors.phone}</p>
                  )}
                </div>
              </div>

              {/* 5. Mật khẩu (tối thiểu 8 ký tự + thanh độ mạnh + icon mắt) */}
              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Mật khẩu <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    onBlur={() => handleBlur('password')}
                    placeholder="Tối thiểu 8 ký tự"
                    className={`${inputClass(Boolean(fieldErrors.password))} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-2.5 top-2 p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>

                {/* Thanh đo độ mạnh mật khẩu */}
                {form.password && (
                  <div className="mt-2 space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 rounded-full transition-colors ${
                            strength.score >= level ? strength.barColor : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">Độ mạnh mật khẩu:</span>
                      <span className={`font-semibold ${strength.textColor}`}>{strength.label}</span>
                    </div>
                  </div>
                )}

                <p className="mt-1.5 text-xs text-slate-300">
                  Tối thiểu 8 ký tự, nên gồm chữ hoa, chữ thường và số.
                </p>

                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-400">{fieldErrors.password}</p>
                )}
              </div>

              {/* Điều khoản & Chính sách bảo vệ dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP) */}
              <div className="pt-1">
                <label htmlFor="reg-terms" className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer leading-relaxed">
                  <input
                    id="reg-terms"
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => {
                      setAgreedTerms(e.target.checked)
                      if (fieldErrors.terms) {
                        setFieldErrors(prev => ({ ...prev, terms: null }))
                      }
                    }}
                    className="mt-0.5 w-4 h-4 rounded border-white/25 bg-[#1B1E2E] text-[#0213B2] focus:ring-[#60A5FA] cursor-pointer shrink-0"
                  />
                  <span>
                    Tôi đồng ý với{' '}
                    <button
                      type="button"
                      onClick={() => setPolicyModalOpen(true)}
                      className="font-semibold text-[#93C5FD] hover:underline cursor-pointer"
                    >
                      Điều khoản sử dụng và Chính sách bảo mật
                    </button>{' '}
                    (xử lý dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP).
                  </span>
                </label>
                {fieldErrors.terms && (
                  <p className="mt-1.5 text-xs text-red-400">{fieldErrors.terms}</p>
                )}
              </div>

              {/* Nút chính */}
              <div className="pt-2 space-y-2.5">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] active:bg-[#06169B] text-white text-sm font-['Montserrat'] font-bold shadow-lg shadow-[#0213B2]/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Đang khởi tạo xưởng...</span>
                    </>
                  ) : (
                    <span>Bắt đầu dùng thử 14 ngày</span>
                  )}
                </button>
                <p className="text-center text-xs text-slate-300">
                  Không cần thẻ thanh toán. Hủy bất cứ lúc nào.
                </p>
              </div>
            </form>

            {/* Chân form đồng nhất với LoginModal */}
            <div className="pt-4 border-t border-white/10 text-center text-xs text-slate-300">
              Đã có tài khoản?{' '}
              <button
                type="button"
                onClick={handleOpenSignIn}
                className="font-bold text-[#93C5FD] hover:underline cursor-pointer"
              >
                Đăng nhập ngay
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Điều khoản & Bảo vệ dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP */}
      {policyModalOpen && (
        <PolicyConsentModal
          onClose={() => setPolicyModalOpen(false)}
          onAgree={() => {
            setAgreedTerms(true)
            setFieldErrors(prev => ({ ...prev, terms: null }))
            setPolicyModalOpen(false)
          }}
        />
      )}
    </div>
  )
}
