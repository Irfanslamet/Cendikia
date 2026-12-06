import { lazy, Suspense, useState, useEffect, type FormEvent } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  GraduationCap,
  Heart,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Play,
  Rocket,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Users,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react'
import logo from '../logo/image.png'
import { supabase } from './lib/supabase'
import Team01, { type TeamMember } from '@/components/ui/team-01'

const AdminDashboard = lazy(() => import('./admin/AdminDashboard'))

type PackageCategory = 'reguler' | 'utbk' | 'private'
type RegistrationData = {
  studentEmail: string
  studentPassword: string
  studentName: string
  schoolName: string
  gradeLevel: string
  studentWhatsapp: string
  parentWhatsapp: string
  packageId: string
  branch: string
  session: string
  paymentMethod: 'transfer' | 'qris' | 'cash'
}

type StudentRegistration = {
  id: string
  student_name: string
  grade_level: string
  status: string
  package_id: string | null
  admin_notes: string | null
}

type StudentResource = {
  id: string
  package_id: string
  title: string
  description: string | null
  resource_type: string
  resource_url: string
}

type PublicPackage = {
  id: string
  name: string
  category: PackageCategory
  price_monthly: number
  price_semester: number
  features: string[]
  is_popular: boolean
}

type PublicPackageFeatureLink = {
  learning_features: { name: string } | { name: string }[] | null
}

type PublicTutor = {
  id: string
  full_name: string
  university: string
  subject: string
  level_category: string
  photo_url: string | null
}

type PublicTryout = {
  id: string
  title: string
  event_date: string
  location: string
  fee: number
  result_url: string | null
  status: 'open' | 'closing_soon' | 'closed'
}

const packagePresentation: Record<PackageCategory, { description: string; icon: LucideIcon; color: string }> = {
  reguler: { description: 'Perkuat pemahaman pelajaran sekolah dengan bimbingan tutor yang terarah.', icon: BookOpen, color: 'yellow' },
  utbk: { description: 'Persiapan seleksi masuk perguruan tinggi melalui latihan dan evaluasi berkala.', icon: Rocket, color: 'blue' },
  private: { description: 'Sesi pendampingan personal yang disesuaikan dengan kebutuhan belajarmu.', icon: Target, color: 'purple' },
}

const tutorShapes: TeamMember['shape'][] = ['petal', 'arch', 'oval', 'scallop']

const testimonials = [
  {
    quote: 'Cara mengajar tutor di Ruang Cendekia runtut dan sabar. Materi UTBK yang awalnya terasa sulit jadi jauh lebih mudah dipahami.',
    name: 'Rizky Ananda',
    role: '12 SMA · Intensif UTBK',
    initials: 'RA',
    tone: 'blue',
  },
  {
    quote: 'Tryout rutin dan pembahasannya bantu aku tahu kelemahan di tiap bab. Nilai matematika di sekolah naik signifikan semester ini.',
    name: 'Diana Putri',
    role: '9 SMP · Kelas Reguler',
    initials: 'DP',
    tone: 'amber',
  },
  {
    quote: 'Jadwalnya fleksibel dan tutornya responsif saat ditanya di luar jam kelas. Belajar jadi terasa lebih tenang dan terarah.',
    name: 'Farhan Alamsyah',
    role: '11 SMA · Private 1-on-1',
    initials: 'FA',
    tone: 'mint',
  },
  {
    quote: 'Sebagai orang tua, laporan perkembangan belajar yang jelas membuat kami tenang memantau progres anak setiap bulan.',
    name: 'Ibu Nadia Kusuma',
    role: 'Orang Tua Siswa · 6 SD',
    initials: 'NK',
    tone: 'indigo',
  },
]

const tips = [
  { number: '01', category: 'Manajemen Waktu', title: 'Teknik Pomodoro untuk belajar fokus', read: '5 menit baca', icon: Clock3, color: 'bg-blue-100' },
  { number: '02', category: 'Metode Belajar', title: 'Active Recall: cara efektif mengingat', read: '7 menit baca', icon: BookOpen, color: 'bg-green-100' },
  { number: '03', category: 'Kesehatan Mental', title: 'Mengelola kecemasan sebelum ujian', read: '6 menit baca', icon: Heart, color: 'bg-pink-100' },
  { number: '04', category: 'Persiapan UTBK', title: 'Strategi mengerjakan soal TPS & TKA', read: '8 menit baca', icon: Target, color: 'bg-purple-100' },
]

const money = (amount: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount)

const imageUrl = (photo: string, width = 720) =>
  `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=${width}&q=85`

function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <a className={`brand ${inverse ? 'brand-inverse' : ''}`} href="#home" aria-label="Ruang Cendekia, kembali ke beranda">
      <span className="brand-mark">
        <img src={logo} alt="" />
      </span>
      <span className="brand-wordmark">ruang<span>cendekia</span></span>
    </a>
  )
}

function SectionLabel({ children, icon: Icon = Sparkles }: { children: string; icon?: LucideIcon }) {
  return (
    <span className="section-label">
      <Icon size={15} strokeWidth={2.2} />
      {children}
    </span>
  )
}

type TryoutRegistrationFormProps = {
  tryout: PublicTryout
  onSuccess: () => void
  onCancel: () => void
}

function TryoutRegistrationForm({ tryout, onSuccess, onCancel }: TryoutRegistrationFormProps) {
  const [studentName, setStudentName] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [gradeLevel, setGradeLevel] = useState('')
  const [studentWhatsapp, setStudentWhatsapp] = useState('')
  const [parentWhatsapp, setParentWhatsapp] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'transfer' | 'qris' | 'cash'>('transfer')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) {
      setMessage('Formulir belum terhubung. Admin perlu mengisi konfigurasi Supabase di file .env.')
      return
    }
    if (proofFile && (proofFile.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png'].includes(proofFile.type))) {
      setMessage('Bukti pembayaran harus berupa JPG atau PNG dengan ukuran maksimal 5 MB.')
      return
    }
    if (paymentMethod !== 'cash' && !proofFile) {
      setMessage('Unggah bukti pembayaran terlebih dahulu, atau pilih pembayaran tunai.')
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      let paymentProofUrl: string | null = null
      if (paymentMethod !== 'cash' && proofFile) {
        const extension = proofFile.name.split('.').pop()?.toLowerCase() || 'jpg'
        const storagePath = `${crypto.randomUUID()}.${extension}`
        const { data: uploaded, error: uploadError } = await supabase.storage
          .from('payment-proofs')
          .upload(storagePath, proofFile, { contentType: proofFile.type, upsert: false })
        if (uploadError) throw uploadError
        paymentProofUrl = uploaded.path
      }

      const { error } = await supabase.from('tryout_registrations').insert({
        tryout_id: tryout.id,
        student_name: studentName.trim(),
        school_name: schoolName.trim(),
        grade_level: gradeLevel,
        student_whatsapp: studentWhatsapp.trim(),
        parent_whatsapp: parentWhatsapp.trim(),
        payment_method: paymentMethod,
        payment_proof_url: paymentProofUrl,
        status: 'pending',
      })
      if (error) throw error
      setSuccess(true)
    } catch (error) {
      console.error('Tryout registration failed:', error)
      setMessage(error instanceof Error ? `Pendaftaran gagal: ${error.message}` : 'Pendaftaran gagal. Silakan coba kembali.')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="success-state">
        <span><CheckCircle2 size={32} /></span>
        <h3>Pendaftaran tryout terkirim!</h3>
        <p>Terima kasih, {studentName}. Admin kami akan mengonfirmasi keikutsertaanmu pada tryout {tryout.title}.</p>
        <button className="button button-primary" onClick={onSuccess}>Selesai <ArrowRight size={15} /></button>
      </div>
    )
  }

  return (
    <form onSubmit={submit}>
      <div className="form-fields">
        <label>Nama lengkap siswa<input value={studentName} onChange={(event) => setStudentName(event.target.value)} placeholder="Contoh: Naya Putri" autoComplete="name" required /></label>
        <div className="form-row"><label>Asal sekolah<input value={schoolName} onChange={(event) => setSchoolName(event.target.value)} placeholder="Nama sekolah" required /></label><label>Kelas<select value={gradeLevel} onChange={(event) => setGradeLevel(event.target.value)} required><option value="">Pilih kelas</option>{['4 SD', '5 SD', '6 SD', '7 SMP', '8 SMP', '9 SMP', '10 SMA', '11 SMA', '12 SMA', 'Alumni / UTBK'].map((grade) => <option key={grade}>{grade}</option>)}</select></label></div>
        <div className="form-row"><label>WhatsApp siswa<input value={studentWhatsapp} onChange={(event) => setStudentWhatsapp(event.target.value)} placeholder="08xx xxxx xxxx" type="tel" required /></label><label>WhatsApp orang tua<input value={parentWhatsapp} onChange={(event) => setParentWhatsapp(event.target.value)} placeholder="08xx xxxx xxxx" type="tel" required /></label></div>
        <div className="form-choice-group"><span>Metode pembayaran</span><div className="payment-options">{([{ key: 'transfer', title: 'Transfer bank', note: 'Bukti pembayaran diperlukan' }, { key: 'qris', title: 'QRIS', note: 'Bukti pembayaran diperlukan' }, { key: 'cash', title: 'Tunai', note: 'Bayar di sekretariat' }] as const).map((option) => <button type="button" className={paymentMethod === option.key ? 'payment-selected' : ''} onClick={() => setPaymentMethod(option.key)} key={option.key}><span className="payment-radio" /><span><b>{option.title}</b><small>{option.note}</small></span></button>)}</div></div>
        {paymentMethod !== 'cash' && <label className="upload-field">Bukti pembayaran<input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={(event) => setProofFile(event.target.files?.[0] ?? null)} /><span><BookOpen size={17} />{proofFile ? proofFile.name : 'Pilih file JPG / PNG, maksimal 5 MB'}</span></label>}
        <div className="form-navigation"><button className="button button-outline" type="button" onClick={onCancel}><ArrowLeft size={15} /> Batal</button><button className="button button-primary" disabled={submitting}>{submitting ? 'Mengirim...' : 'Kirim pendaftaran'} <ArrowRight size={15} /></button></div>
        {message && <p className="form-message" role="status">{message}</p>}
      </div>
    </form>
  )
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [studentEmail, setStudentEmail] = useState('')
  const [studentPassword, setStudentPassword] = useState('')
  const [newStudentPassword, setNewStudentPassword] = useState('')
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState<'login' | 'request' | 'update'>('login')
  const [passwordRecoveryMessage, setPasswordRecoveryMessage] = useState('')
  const [studentAuthError, setStudentAuthError] = useState('')
  const [studentAuthBusy, setStudentAuthBusy] = useState(false)
  const [studentSession, setStudentSession] = useState<{ email: string } | null>(null)
  const [studentAuthChecked, setStudentAuthChecked] = useState(false)
  const [portalRows, setPortalRows] = useState<Array<StudentRegistration & { package_name: string; resources: StudentResource[] }>>([])
  const [portalError, setPortalError] = useState('')
  const [portalLoading, setPortalLoading] = useState(false)
  const [semesterPrice, setSemesterPrice] = useState(false)
  const [publicPackages, setPublicPackages] = useState<PublicPackage[]>([])
  const [publicTutors, setPublicTutors] = useState<PublicTutor[]>([])
  const [publicTryouts, setPublicTryouts] = useState<PublicTryout[]>([])
  const [publicContentLoading, setPublicContentLoading] = useState(false)
  const [publicContentErrors, setPublicContentErrors] = useState({ packages: '', tutors: '', tryouts: '' })
  const [reviewIndex, setReviewIndex] = useState(0)
  const [step, setStep] = useState(1)
  const [formMessage, setFormMessage] = useState('')
  const [contactMessage, setContactMessage] = useState('')
  const [registrationWhatsAppUrl, setRegistrationWhatsAppUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [registration, setRegistration] = useState<RegistrationData>({
    studentEmail: '',
    studentPassword: '',
    studentName: '',
    schoolName: '',
    gradeLevel: '',
    studentWhatsapp: '',
    parentWhatsapp: '',
    packageId: '',
    branch: 'Cimahi',
    session: 'Sore',
    paymentMethod: 'transfer',
  })
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [tryoutRegistrationOpen, setTryoutRegistrationOpen] = useState<PublicTryout | null>(null)

  const shownReviews = [0, 1, 2].map((offset) => testimonials[(reviewIndex + offset) % testimonials.length])
  const selectedPackage = publicPackages.find((item) => item.id === registration.packageId) ?? publicPackages[0] ?? null
  const adminWhatsApp = import.meta.env.VITE_WHATSAPP_ADMIN?.replace(/\D/g, '') ?? ''

  useEffect(() => {
    const path = window.location.pathname
    if (path.startsWith('/siswa') || path.startsWith('/admin')) return
    if (!supabase) {
      setPublicContentErrors({
        packages: 'Supabase belum dikonfigurasi untuk menampilkan paket.',
        tutors: 'Supabase belum dikonfigurasi untuk menampilkan tutor.',
        tryouts: 'Supabase belum dikonfigurasi untuk menampilkan agenda.',
      })
      return
    }

    let active = true
    const client = supabase
    const loadPublicContent = async () => {
      setPublicContentLoading(true)
      setPublicContentErrors({ packages: '', tutors: '', tryouts: '' })
      const [packageResult, tutorResult, tryoutResult] = await Promise.all([
        client.from('packages').select('id, name, category, price_monthly, price_semester, is_popular, package_features(learning_features(name))').order('created_at', { ascending: true }),
        client.from('tutors').select('id, full_name, university, subject, level_category, photo_url').order('created_at', { ascending: true }),
        client.from('tryouts').select('id, title, event_date, location, fee, result_url, status').gte('event_date', new Date().toISOString()).in('status', ['open', 'closing_soon']).order('event_date', { ascending: true }).limit(3),
      ])
      if (!active) return

      const errors = { packages: '', tutors: '', tryouts: '' }
      if (packageResult.error) {
        errors.packages = /learning_features|package_features|schema cache|PGRST/i.test(packageResult.error.message)
          ? `Skema fasilitas paket belum tersedia. Terapkan migration supabase/migrations/20261206000500_package_feature_catalog.sql. Detail: ${packageResult.error.message}`
          : packageResult.error.message
      }
      else {
        const validPackages = (packageResult.data ?? []).filter((item) => Object.prototype.hasOwnProperty.call(packagePresentation, item.category))
        if (validPackages.length !== (packageResult.data ?? []).length) {
          errors.packages = 'Ada paket dengan kategori yang tidak didukung. Periksa kategori paket di dashboard admin.'
        }
        setPublicPackages(validPackages.map((item) => ({
          ...item,
          category: item.category as PackageCategory,
          price_monthly: Number(item.price_monthly),
          price_semester: Number(item.price_semester),
          features: ((item.package_features ?? []) as PublicPackageFeatureLink[]).flatMap((link) => {
            const relation = link.learning_features
            return Array.isArray(relation) ? relation.map((feature) => feature.name) : relation?.name ? [relation.name] : []
          }),
          is_popular: Boolean(item.is_popular),
        })))
      }

      if (tutorResult.error) errors.tutors = tutorResult.error.message
      else setPublicTutors(tutorResult.data ?? [])

      if (tryoutResult.error) errors.tryouts = tryoutResult.error.message
      else setPublicTryouts((tryoutResult.data ?? []) as PublicTryout[])

      setPublicContentErrors(errors)
      setPublicContentLoading(false)
    }
    void loadPublicContent().catch((error: unknown) => {
      if (!active) return
      const message = error instanceof Error ? error.message : 'Data publik gagal dimuat.'
      setPublicContentErrors({ packages: message, tutors: message, tryouts: message })
      setPublicContentLoading(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!supabase || !window.location.pathname.startsWith('/siswa')) return
    const client = supabase
    const recoveryLink = new URLSearchParams(window.location.search).has('reset-password')
      || new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery'
    if (recoveryLink) setPasswordRecoveryMode('update')
    client.auth.getSession().then(({ data }) => {
      setStudentSession(data.session?.user ? { email: data.session.user.email ?? '' } : null)
      setStudentAuthChecked(true)
    }).catch(() => setStudentAuthChecked(true))
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      setStudentSession(session?.user ? { email: session.user.email ?? '' } : null)
      if (event === 'PASSWORD_RECOVERY') setPasswordRecoveryMode('update')
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase || !studentSession) return
    let active = true
    const client = supabase
    const loadStudentMaterials = async () => {
      setPortalLoading(true)
      setPortalError('')
      try {
        const { data: { user } } = await client.auth.getUser()
        if (!user) return
        const { data, error } = await client.from('registrations')
          .select('id, student_name, grade_level, status, package_id, admin_notes')
          .eq('student_user_id', user.id)
          .order('created_at', { ascending: false })
        if (!active) return
        if (error) throw error
        const registrations = (data ?? []) as StudentRegistration[]
        const packageIds = [...new Set(registrations.flatMap((row) => row.package_id ? [row.package_id] : []))]
        if (!packageIds.length) {
          setPortalRows(registrations.map((row) => ({ ...row, package_name: 'Program belajar', resources: [] })))
          return
        }

        const [packageResult, resourceResult] = await Promise.all([
          client.from('packages').select('id, name').in('id', packageIds),
          client.from('learning_resources')
            .select('id, package_id, title, description, resource_type, resource_url')
            .in('package_id', packageIds)
            .eq('is_published', true),
        ])
        if (!active) return
        if (packageResult.error) throw packageResult.error
        if (resourceResult.error) throw resourceResult.error
        const packageNames = new Map((packageResult.data ?? []).map((item) => [item.id, item.name]))
        const resources = (resourceResult.data ?? []) as StudentResource[]
        setPortalRows(registrations.map((row) => ({
          ...row,
          package_name: row.package_id ? packageNames.get(row.package_id) ?? 'Program belajar' : 'Program belajar',
          resources: row.status === 'verified' ? resources.filter((resource) => resource.package_id === row.package_id) : [],
        })))
      } catch (error) {
        if (active) setPortalError(`Data belajar belum dapat dimuat: ${error instanceof Error ? error.message : 'Terjadi kesalahan.'}`)
      } finally {
        if (active) setPortalLoading(false)
      }
    }
    void loadStudentMaterials()
    return () => { active = false }
  }, [studentSession])

  const handleStudentSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setStudentAuthBusy(true)
    setStudentAuthError('')
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: studentEmail.trim(), password: studentPassword })
      if (error) throw error
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login gagal. Coba kembali.'
      setStudentAuthError(message.toLowerCase().includes('email not confirmed')
        ? 'Email belum dikonfirmasi. Buka email dari Supabase dan klik “Confirm email address”. Jika tautannya mengarah ke localhost:3000, cek Site URL dan Redirect URLs di Supabase Auth URL Configuration.'
        : message)
    } finally {
      setStudentAuthBusy(false)
    }
  }

  const sendStudentPasswordRecovery = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setStudentAuthBusy(true)
    setStudentAuthError('')
    setPasswordRecoveryMessage('')
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(studentEmail.trim(), {
        redirectTo: `${window.location.origin}/siswa?reset-password=1`,
      })
      if (error) throw error
      setPasswordRecoveryMode('login')
      setPasswordRecoveryMessage('Jika email terdaftar, tautan untuk mengatur ulang kata sandi akan dikirim. Periksa kotak masuk dan folder spam.')
    } catch (error) {
      setStudentAuthError(error instanceof Error ? error.message : 'Email pemulihan gagal dikirim. Coba kembali.')
    } finally {
      setStudentAuthBusy(false)
    }
  }

  const updateStudentPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    if (newStudentPassword.length < 8) {
      setStudentAuthError('Kata sandi baru minimal 8 karakter.')
      return
    }
    setStudentAuthBusy(true)
    setStudentAuthError('')
    try {
      const { error } = await supabase.auth.updateUser({ password: newStudentPassword })
      if (error) throw error
      setPasswordRecoveryMode('login')
      setPasswordRecoveryMessage('Kata sandi berhasil diubah.')
      setNewStudentPassword('')
    } catch (error) {
      setStudentAuthError(error instanceof Error ? error.message : 'Kata sandi gagal diubah. Minta tautan pemulihan baru.')
    } finally {
      setStudentAuthBusy(false)
    }
  }

  const updateRegistration = <Key extends keyof RegistrationData>(key: Key, value: RegistrationData[Key]) => {
    setRegistration((current) => ({ ...current, [key]: value }))
    setFormMessage('')
  }

  const goToRegistration = (selection?: string) => {
    const targetPackage = selection
      ? publicPackages.find((item) => item.id === selection)
        ?? publicPackages.find((item) => item.category === selection)
      : selectedPackage
    if (targetPackage) updateRegistration('packageId', targetPackage.id)
    setStep(1)
    setFormMessage('')
    document.getElementById('registration')?.scrollIntoView({ behavior: 'smooth' })
  }

    const openTryoutRegistration = (tryout: PublicTryout) => {
      setTryoutRegistrationOpen(tryout)
    }

    const closeTryoutRegistration = () => {
      setTryoutRegistrationOpen(null)
    }

  const nextStep = () => {
    if (step === 1 && (!registration.studentEmail.trim() || !registration.studentName.trim() || !registration.schoolName.trim() || !registration.gradeLevel || !registration.studentWhatsapp.trim() || !registration.parentWhatsapp.trim())) {
          setFormMessage('Lengkapi email, informasi siswa, dan data orang tua untuk melanjutkan.')
      return
    }
    setFormMessage('')
    setStep((current) => Math.min(current + 1, 3))
  }

  const submitRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) {
      setFormMessage('Formulir belum terhubung. Admin perlu mengisi konfigurasi Supabase di file .env.')
      return
    }
    if (registration.studentPassword.length < 8) {
      setFormMessage('Kata sandi akun siswa minimal 8 karakter.')
      return
    }
    if (proofFile && (proofFile.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png'].includes(proofFile.type))) {
      setFormMessage('Bukti pembayaran harus berupa JPG atau PNG dengan ukuran maksimal 5 MB.')
      return
    }
    if (registration.paymentMethod !== 'cash' && !proofFile) {
      setFormMessage('Unggah bukti pembayaran terlebih dahulu, atau pilih pembayaran tunai.')
      return
    }

    setSubmitting(true)
    setFormMessage('')
    try {
      if (!selectedPackage) {
        throw new Error('Belum ada paket belajar aktif. Hubungi admin untuk bantuan.')
      }
      const { data: selectedPackageRecord, error: packageError } = await supabase
        .from('packages')
        .select('id')
        .eq('id', selectedPackage.id)
        .maybeSingle()
      if (packageError) throw packageError
      if (!selectedPackageRecord) {
        throw new Error('Paket ini belum tersedia di data Supabase. Hubungi admin untuk bantuan.')
      }

      let paymentProofUrl: string | null = null
      if (registration.paymentMethod !== 'cash' && proofFile) {
        const extension = proofFile.name.split('.').pop()?.toLowerCase() || 'jpg'
        const storagePath = `${crypto.randomUUID()}.${extension}`
        const { data: uploaded, error: uploadError } = await supabase.storage
          .from('payment-proofs')
          .upload(storagePath, proofFile, { contentType: proofFile.type, upsert: false })
        if (uploadError) throw uploadError
        paymentProofUrl = uploaded.path
      }

      const { data: accountData, error: accountError } = await supabase.auth.signUp({
        email: registration.studentEmail.trim(),
        password: registration.studentPassword,
        options: { emailRedirectTo: `${window.location.origin}/siswa` },
      })
      if (accountError) throw accountError
      if (!accountData.user) throw new Error('Akun siswa belum berhasil dibuat.')

      const { error } = await supabase.from('registrations').insert({
        student_user_id: accountData.user.id,
        student_name: registration.studentName.trim(),
        school_name: registration.schoolName.trim(),
        grade_level: registration.gradeLevel,
        student_whatsapp: registration.studentWhatsapp.trim(),
        parent_whatsapp: registration.parentWhatsapp.trim(),
        package_id: selectedPackageRecord.id,
        branch_location: registration.branch,
        preferred_session: registration.session,
        payment_method: registration.paymentMethod,
        payment_proof_url: paymentProofUrl,
        status: 'pending',
      })
      if (error) throw error

      const message = encodeURIComponent(`Halo Admin Ruang Cendekia, saya ${registration.studentName} sudah mengirim pendaftaran program ${selectedPackage.name}. Mohon konfirmasi selanjutnya.`)
      if (adminWhatsApp) setRegistrationWhatsAppUrl(`https://wa.me/${adminWhatsApp}?text=${message}`)
      setStep(4)
    } catch (error) {
      console.error('Registration submission failed:', error)
      setFormMessage(error instanceof Error ? `Pendaftaran gagal: ${error.message}` : 'Pendaftaran gagal. Silakan coba kembali.')
    } finally {
      setSubmitting(false)
    }
  }

  const submitContact = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '')
    const phone = String(formData.get('phone') ?? '')
    const subject = String(formData.get('subject') ?? 'Informasi bimbingan belajar')
    const message = String(formData.get('message') ?? '')
    if (!adminWhatsApp) {
      setContactMessage('Kontak WhatsApp belum disiapkan. Admin perlu mengisi VITE_WHATSAPP_ADMIN di .env.local.')
      return
    }
    const text = encodeURIComponent(`Halo Ruang Cendekia, saya ${name}${phone ? ` (${phone})` : ''}. ${subject}. ${message}`)
    window.open(`https://wa.me/${adminWhatsApp}?text=${text}`, '_blank', 'noopener,noreferrer')
    setContactMessage('Pesan siap dikirim melalui WhatsApp.')
  }

  if (window.location.pathname.startsWith('/siswa')) {
    const activeClasses = portalRows.filter((row) => row.status === 'verified').length
    const availableResources = portalRows.reduce((total, row) => total + row.resources.length, 0)
    const studentFirstName = portalRows[0]?.student_name.split(' ')[0] ?? studentSession?.email.split('@')[0] ?? 'Siswa'
    const portalStatusLabel = portalRows.some((row) => row.status === 'verified')
      ? 'Akun aktif'
      : portalRows.some((row) => row.status === 'pending')
        ? 'Menunggu verifikasi'
        : 'Belum ada kelas'
    const authForm = !studentAuthChecked ? <div className="student-auth-card student-auth-loading"><span className="student-loading-mark"><GraduationCap size={23} /></span><h1>Menyiapkan ruang belajarmu</h1><p>Memeriksa sesi akun...</p></div>
      : passwordRecoveryMode === 'update' ? <form className="student-auth-card" onSubmit={updateStudentPassword}>
        <span className="student-auth-icon"><ShieldCheck size={23} /></span><span className="student-eyebrow">PEMULIHAN AKUN</span><h1>Buat kata sandi baru</h1><p>Atur kata sandi baru untuk mengamankan akun belajarmu.</p>
        <label>Kata sandi baru<input type="password" autoComplete="new-password" value={newStudentPassword} onChange={(event) => setNewStudentPassword(event.target.value)} minLength={8} required /></label>
        {studentAuthError && <p className="student-auth-message is-error" role="alert">{studentAuthError}</p>}
        <button className="student-auth-submit" disabled={studentAuthBusy}>{studentAuthBusy ? 'Menyimpan...' : 'Simpan kata sandi'} <ArrowRight size={16} /></button>
      </form>
      : !studentSession && passwordRecoveryMode === 'request' ? <form className="student-auth-card" onSubmit={sendStudentPasswordRecovery}>
        <span className="student-auth-icon"><ShieldCheck size={23} /></span><span className="student-eyebrow">PEMULIHAN AKUN</span><h1>Lupa kata sandi?</h1><p>Masukkan email yang digunakan saat mendaftar. Kami akan mengirim tautan pemulihan.</p>
        <label>Email akun<input type="email" autoComplete="email" value={studentEmail} onChange={(event) => setStudentEmail(event.target.value)} required /></label>
        {studentAuthError && <p className="student-auth-message is-error" role="alert">{studentAuthError}</p>}
        <button className="student-auth-submit" disabled={studentAuthBusy}>{studentAuthBusy ? 'Mengirim...' : 'Kirim tautan pemulihan'} <ArrowRight size={16} /></button>
        <button className="student-auth-back" type="button" onClick={() => { setPasswordRecoveryMode('login'); setStudentAuthError('') }}>Kembali ke login</button>
      </form>
      : !studentSession ? <form className="student-auth-card" onSubmit={handleStudentSignIn}>
        <span className="student-auth-icon"><GraduationCap size={23} /></span><span className="student-eyebrow">PORTAL BELAJAR SISWA</span><h1>Selamat datang kembali.</h1><p>Masuk untuk melihat kelas, materi, dan perkembangan belajarmu.</p>
        {passwordRecoveryMessage && <p className="student-auth-message" role="status">{passwordRecoveryMessage}</p>}
        <label>Email akun<input type="email" autoComplete="username" value={studentEmail} onChange={(event) => setStudentEmail(event.target.value)} placeholder="nama@email.com" required /></label>
        <label>Kata sandi<input type="password" autoComplete="current-password" value={studentPassword} onChange={(event) => setStudentPassword(event.target.value)} placeholder="Masukkan kata sandi" required /></label>
        {studentAuthError && <p className="student-auth-message is-error" role="alert">{studentAuthError}</p>}
        <button className="student-auth-submit" disabled={studentAuthBusy}>{studentAuthBusy ? 'Memeriksa...' : 'Masuk ke portal'} <ArrowRight size={16} /></button>
        <button className="student-auth-back" type="button" onClick={() => { setPasswordRecoveryMode('request'); setStudentAuthError(''); setPasswordRecoveryMessage('') }}>Lupa kata sandi?</button>
        <div className="student-auth-secure"><ShieldCheck size={15} /> Materi hanya tersedia untuk siswa terdaftar</div>
      </form> : null

    return <main className={`student-portal ${studentSession && passwordRecoveryMode !== 'update' ? 'is-dashboard' : 'is-auth'}`}>
      {studentSession && passwordRecoveryMode !== 'update' ? <>
        <header className="student-topbar">
          <a className="student-brand" href="/" aria-label="Ruang Cendekia, kembali ke halaman utama"><span className="student-brand-mark"><img src={logo} alt="" /></span><span>ruang<span>cendekia</span><small>PORTAL SISWA</small></span></a>
          <div className="student-topbar-actions"><span className="student-user-pill"><span className="student-user-avatar">{studentFirstName.charAt(0).toUpperCase()}</span><span><b>{studentFirstName}</b><small>{studentSession.email}</small></span></span><button className="student-logout" onClick={() => void supabase?.auth.signOut()}><LogOut size={16} /><span>Keluar</span></button></div>
        </header>
        <section className="student-dashboard">
          <div className="student-welcome">
            <div className="student-welcome-copy"><span className="student-eyebrow"><Sparkles size={14} /> RUANG BELAJAR PRIBADI</span><h1>Hai, {studentFirstName}<span>.</span></h1><p>Terus bertumbuh, satu pelajaran dalam satu waktu. Semua kebutuhan belajarmu ada di sini.</p></div>
            <div className="student-welcome-art" aria-hidden="true"><div className="student-art-orbit" /><div className="student-art-book"><BookOpen size={42} /></div><span className="student-art-star star-one">✦</span><span className="student-art-star star-two">✳</span><span className="student-art-dot" /></div>
          </div>
          <div className="student-summary-grid">
            <article className="student-summary-card"><span className="student-summary-icon icon-blue"><GraduationCap size={19} /></span><span><small>Kelas aktif</small><b>{activeClasses}</b></span><span className="student-summary-note">program</span></article>
            <article className="student-summary-card"><span className="student-summary-icon icon-violet"><BookOpen size={19} /></span><span><small>Materi tersedia</small><b>{availableResources}</b></span><span className="student-summary-note">materi</span></article>
            <article className="student-summary-card"><span className="student-summary-icon icon-green"><CheckCircle2 size={19} /></span><span><small>Status akun</small><b className="student-summary-status">{portalStatusLabel}</b></span><span className="student-status-dot" /></article>
          </div>
          <div className="student-section-heading"><div><span className="student-eyebrow">PROGRAM SAYA</span><h2>Kelas & materi belajar</h2><p>Pantau status pendaftaran dan buka materi khusus programmu.</p></div><span className="student-section-count">{portalRows.length} {portalRows.length === 1 ? 'program' : 'program'}</span></div>
          {portalError && <p className="student-dashboard-alert" role="alert"><ShieldCheck size={17} />{portalError}</p>}
          {portalLoading ? <div className="student-dashboard-loading"><span className="student-spinner" /> Memuat kelas dan materi...</div>
            : !portalRows.length && !portalError ? <article className="student-empty-state"><span className="student-empty-icon"><BookOpen size={24} /></span><h3>Belum ada kelas yang tertaut</h3><p>Jika kamu baru mendaftar, pastikan pendaftaran dikirim dengan email akun ini. Admin akan menautkan kelas setelah pendaftaran masuk.</p><a href="/#registration">Lihat informasi pendaftaran <ArrowUpRight size={15} /></a></article>
            : <div className="student-class-list">{portalRows.map((row) => {
              const verified = row.status === 'verified'
              const pending = row.status === 'pending'
              return <article className="student-class-card" key={row.id}>
                <div className="student-class-top"><span className={`student-class-icon ${verified ? 'is-verified' : ''}`}><GraduationCap size={21} /></span><span className={`student-class-badge ${verified ? 'is-verified' : pending ? 'is-pending' : 'is-rejected'}`}>{verified ? <CheckCircle2 size={13} /> : <Clock3 size={13} />}{verified ? 'Terverifikasi' : pending ? 'Menunggu verifikasi' : 'Perlu tindak lanjut'}</span></div>
                <div className="student-class-info"><span className="student-class-kicker">{row.grade_level}</span><h3>{row.package_name}</h3><p>Terdaftar atas nama <b>{row.student_name}</b></p></div>
                {!verified ? <div className="student-class-notice"><Clock3 size={16} /><span>{row.admin_notes || (pending ? 'Admin sedang memeriksa pendaftaran dan pembayaranmu. Materi akan terbuka setelah verifikasi.' : 'Silakan hubungi admin untuk informasi mengenai pendaftaranmu.')}</span></div>
                  : <div className="student-materials"><div className="student-materials-heading"><span><BookOpen size={16} /> Materi program</span><small>{row.resources.length} tersedia</small></div>
                    {row.resources.length ? <div className="student-resource-grid">{row.resources.map((resource) => <a className="student-resource-card" href={resource.resource_url} target="_blank" rel="noreferrer" key={resource.id}><span className={`student-resource-icon resource-${resource.resource_type}`}>{resource.resource_type === 'video' ? <Video size={18} /> : resource.resource_type === 'result' ? <CheckCircle2 size={18} /> : <BookOpen size={18} />}</span><span className="student-resource-copy"><small>{resource.resource_type === 'video' ? 'VIDEO PEMBELAJARAN' : resource.resource_type === 'result' ? 'HASIL BELAJAR' : resource.resource_type === 'module' ? 'MODUL BELAJAR' : 'TAUTAN BELAJAR'}</small><b>{resource.title}</b>{resource.description && <span>{resource.description}</span>}</span><ExternalLink className="student-resource-external" size={16} /></a>)}</div>
                      : <div className="student-no-materials"><span><CheckCircle2 size={17} /></span><div><b>Kelasmu sudah aktif</b><p>Materi untuk program ini belum dibagikan. Cek kembali nanti atau hubungi admin.</p></div></div>}
                  </div>}
              </article>
            })}</div>}
          <footer className="student-dashboard-footer"><span>© 2026 Ruang Cendekia</span><span><ShieldCheck size={14} /> Ruang belajar aman dan personal</span></footer>
        </section>
      </> : <div className="student-auth-shell">
        <a className="student-brand student-auth-brand" href="/" aria-label="Ruang Cendekia, kembali ke halaman utama"><span className="student-brand-mark"><img src={logo} alt="" /></span><span>ruang<span>cendekia</span><small>PORTAL SISWA</small></span></a>
        <div className="student-auth-grid">
          <section className="student-auth-intro"><span className="student-eyebrow"><Sparkles size={14} /> RUANG UNTUK BERTUMBUH</span><h2>Belajar lebih terarah,<br />langkah makin <span>percaya diri.</span></h2><p>Masuk ke ruang belajar pribadi untuk mengakses materi, video pembelajaran, dan hasil evaluasi kelasmu.</p><div className="student-auth-benefits"><span><CheckCircle2 size={17} /> Materi sesuai programmu</span><span><ShieldCheck size={17} /> Akses aman dan personal</span></div><div className="student-auth-art" aria-hidden="true"><div className="auth-art-circle" /><div className="auth-art-card"><BookOpen size={30} /><span><b>Belajar hari ini</b><small>Satu langkah lebih maju</small></span><CheckCircle2 size={18} /></div><span className="auth-art-star">✦</span></div></section>
          {authForm}
        </div>
        <div className="student-auth-footer"><a href="/">← Kembali ke Ruang Cendekia</a><span>© 2026 Ruang Cendekia</span></div>
      </div>}
    </main>
  }

  if (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/')) {
    return (
      <Suspense fallback={<div className="admin-route-loading">Membuka dashboard admin...</div>}>
        <AdminDashboard />
      </Suspense>
    )
  }

  return (
    <>
      <header className="site-header">
        <div className="container nav-wrap">
          <Brand />
          <button className="mobile-menu-toggle" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'} onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Navigasi utama">
            <a className="active" href="#home" onClick={() => setMenuOpen(false)}>Beranda</a>
            <a href="#program" onClick={() => setMenuOpen(false)}>Program</a>
            <a href="#tutor" onClick={() => setMenuOpen(false)}>Tutor</a>
            <a href="#tryout" onClick={() => setMenuOpen(false)}>Tryout</a>
            <a href="#tentang" onClick={() => setMenuOpen(false)}>Tentang kami</a>
            <a href="#kontak" className="nav-cta" onClick={() => setMenuOpen(false)}>Hubungi kami <ArrowUpRight size={16} /></a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero-section" id="home">
                <div className="hero-bg-pattern" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="hero-eyebrow"><span className="live-dot" /> BIMBINGAN BELAJAR · CIMAHI & BANDUNG</div>
              <h1>Belajar lebih terarah,<br />masa depan <span>lebih cerah.</span></h1>
              <p className="hero-description">Teman belajar yang bikin materi sekolah lebih mudah dipahami dan langkah menuju kampus impian terasa lebih dekat.</p>
              <div className="hero-actions">
                <button className="button button-primary" onClick={() => goToRegistration()}>Daftar sekarang <ArrowRight size={17} /></button>
                <a className="button button-quiet" href="#tryout"><span className="play-icon"><Play size={13} fill="currentColor" /></span> Lihat jadwal tryout</a>
              </div>
              <div className="hero-proof">
                <div className="avatar-stack level-stack">{['SD', 'SMP', 'SMA'].map((level) => <span key={level}>{level}</span>)}</div>
                <div><strong>Untuk setiap jenjang belajar</strong><small>Cimahi · Bandung · Online</small></div>
              </div>
            </div>
            <div className="hero-visual">
                    <div className="hero-orbit orbit-main" />
                    <div className="hero-photo-wrap">
                      <img className="hero-photo" src="/student-hero.png" alt="Siswa belajar dengan tekun di meja belajar" />
              </div>
                    <div className="floating-card live-class-card">
                      <div className="float-icon float-icon-purple"><Video size={19} /></div>
                      <div className="float-content">
                        <strong>Live Class</strong>
                        <span>Kelas interaktif real-time</span>
                        <div className="card-avatars">
                          <span>AN</span><span>BS</span><span>CD</span><span>+3</span>
                        </div>
                        <div className="progress-row">
                          <div className="progress-track"><i style={{width: '75%'}} /></div>
                          <span>Berlangsung</span>
                        </div>
                      </div>
                    </div>
                    <div className="floating-card level-card">
                      <div className="float-icon float-icon-orange"><Target size={18} /></div>
                      <div className="float-content">
                        <strong>Beginner to Advanced</strong>
                        <span>Kurikulum bertingkat</span>
                        <div className="progress-track"><i style={{width: '60%'}} /></div>
                      </div>
                      <div className="level-badge">Level 3</div>
              </div>
                    <div className="hero-sparkle sparkle-a">✦</div>
                    <div className="hero-sparkle sparkle-b">✳</div>
                    <div className="hero-sparkle sparkle-c">✦</div>
                    <div className="hero-sparkle sparkle-d">✳</div>
                    <div className="hero-dots" aria-hidden="true">···<br />···<br />···</div>
            </div>
          </div>
          <div className="container hero-bottom">
                  <div className="hero-promise"><span className="promise-icon"><Users size={17} /></span><span><b>Live Classes</b><small>Interaktif & real-time</small></span></div>
                  <div className="hero-promise"><span className="promise-icon promise-purple"><GraduationCap size={17} /></span><span><b>Expert Mentors</b><small>Tutor berpengalaman</small></span></div>
                  <div className="hero-promise"><span className="promise-icon promise-orange"><Target size={17} /></span><span><b>Practical Projects</b><small>Belajar sambil praktek</small></span></div>
            <a className="scroll-hint" href="#program">Jelajahi program <ArrowDown size={15} /></a>
          </div>
        </section>

        <section className="stats-strip">
          <div className="container stats-inner">
            <div><span className="stat-number">SD–SMA</span><span className="stat-label">Jenjang belajar</span></div>
            <div><span className="stat-number">{publicContentLoading ? '—' : publicPackages.length}<span> program</span></span><span className="stat-label">Pilihan pendampingan</span></div>
            <div><span className="stat-number">2<span> kota</span></span><span className="stat-label">Cimahi & Bandung</span></div>
            <div className="stats-note"><span className="stat-heart"><Heart size={20} fill="currentColor" /></span><span><b>Ruang nyaman untuk bertumbuh.</b><small>Belajar bukan cuma soal nilai.</small></span></div>
          </div>
        </section>

        <section className="section section-program" id="program">
          <div className="container">
            <div className="section-heading centered">
              <SectionLabel icon={GraduationCap}>PROGRAM BELAJAR</SectionLabel>
              <h2>Pilih langkah belajar<br />yang <span>pas untukmu.</span></h2>
              <p>Mulai dari memperkuat pelajaran sekolah sampai menyiapkan diri menghadapi UTBK.</p>
              <div className="price-toggle" role="group" aria-label="Periode harga">
                <button className={!semesterPrice ? 'selected' : ''} onClick={() => setSemesterPrice(false)}>Bulanan</button>
                <button className={semesterPrice ? 'selected' : ''} onClick={() => setSemesterPrice(true)}>Semesteran <span>Lebih hemat</span></button>
              </div>
              <p className="pricing-disclaimer">Harga dan fitur mengikuti informasi paket terbaru dari Ruang Cendekia.</p>
            </div>
            {publicContentLoading ? <div className="public-content-state">Memuat paket belajar...</div>
              : publicContentErrors.packages ? <div className="public-content-state is-error" role="alert">Paket belum dapat dimuat: {publicContentErrors.packages}</div>
              : !publicPackages.length ? <div className="public-content-state">Belum ada paket aktif. Silakan hubungi admin untuk informasi program.</div>
              : <div className="program-grid">
              {publicPackages.map((item, index) => {
                const presentation = packagePresentation[item.category]
                const Icon = presentation.icon
                return (
                  <article className={`program-card card-${index + 1} ${item.is_popular ? 'is-featured' : ''}`} key={item.id}>
                    {item.is_popular && <span className="popular-tag"><Sparkles size={13} /> Pilihan populer</span>}
                    <div className={`program-icon icon-${index + 1}`}><Icon size={23} strokeWidth={1.8} /></div>
                    <span className="program-index">0{index + 1} / KELAS</span>
                    <h3>{item.name}</h3>
                    <p>{presentation.description}</p>
                    <div className="program-price"><strong>{money(semesterPrice ? item.price_semester : item.price_monthly)}</strong><span>/{semesterPrice ? 'semester' : 'bulan'}</span></div>
                    <ul>{item.features.length ? item.features.map((feature) => <li key={feature}><span><Check size={12} /></span>{feature}</li>) : <li>Informasi fitur dapat ditanyakan kepada admin.</li>}</ul>
                    <button className={`button ${item.is_popular ? 'button-primary' : 'button-outline'}`} onClick={() => goToRegistration(item.id)}>Pilih kelas <ArrowRight size={16} /></button>
                  </article>
                )
              })}
            </div>}
            <div className="find-class-banner" style={{ background: 'linear-gradient(135deg, #FFDE59 0%, #FF914D 100%)', borderRadius: '1.5rem', padding: '2rem 2.5rem', marginTop: '3rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '2rem', boxShadow: '0 10px 30px rgba(255, 145, 77, 0.2)' }}>
              <div style={{ maxWidth: '600px' }}>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1B263B', marginBottom: '0.5rem' }}>Bingung mencari kelas yang paling cocok untuk buah hati Anda?</h3>
                <p style={{ color: '#2C3E50', fontSize: '1rem', lineHeight: 1.5, margin: 0 }}>Konsultasikan kebutuhan belajar anak bersama tim ahli kami secara gratis sekarang juga.</p>
              </div>
              <a href="#kontak" className="button" style={{ background: '#1B263B', color: '#fff', padding: '0.85rem 1.75rem', borderRadius: '50px', fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', whiteSpace: 'nowrap' }}>
                Find My Class <ArrowRight size={18} />
              </a>
            </div>
            <div className="program-footnote"><ShieldCheck size={15} /><span>Biaya transparan, tanpa biaya tersembunyi.</span><a href="#kontak">Tanya admin <ArrowUpRight size={13} /></a></div>
          </div>
        </section>

        <section className="section section-about" id="tentang">
          <div className="container">
            <div className="about-grid">
              <div className="about-copy">
                <SectionLabel icon={Heart}>CERITA RUANG CENDEKIA</SectionLabel>
                <h2>
                  Bukan cuma tempat belajar, tapi{' '}
                  <span className="about-highlight">
                    teman bertumbuh.
                    <svg viewBox="0 0 220 14" fill="none" aria-hidden="true">
                      <path d="M3 10.5C58 3.2 146 2.2 217 8.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span className="about-title-spark" aria-hidden="true">✦</span>
                </h2>
                <p className="about-lead">
                  Setiap anak punya cara belajar dan mimpi yang berbeda. Kami hadir untuk mendampingi prosesnya, satu langkah kecil setiap hari.
                </p>
                <div className="about-points">
                  <div>
                    <span className="point-icon"><Users size={18} /></span>
                    <span>
                      <b>Perhatian yang lebih personal</b>
                      <small>Kelas kecil membuat setiap siswa lebih didengar.</small>
                    </span>
                  </div>
                  <div>
                    <span className="point-icon point-gold"><BadgeCheck size={18} /></span>
                    <span>
                      <b>Tutor yang peduli proses</b>
                      <small>Menjelaskan dengan sabar, menguatkan percaya diri.</small>
                    </span>
                  </div>
                  <div>
                    <span className="point-icon point-mint"><Target size={18} /></span>
                    <span>
                      <b>Tujuan belajar yang jelas</b>
                      <small>Evaluasi berkala membantu tahu langkah berikutnya.</small>
                    </span>
                  </div>
                </div>
                <div className="about-copy-footer">
                  <a className="text-link" href="#tutor">Kenali tutor kami <ArrowRight size={16} /></a>
                  <svg className="about-loop-arrow" viewBox="0 0 48 34" fill="none" aria-hidden="true">
                    <path d="M5 24C14 31 28 28 30 16C31 8 22 6 19 13C16 20 27 28 42 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    <path d="M37 15.5L43 17.5L40.5 23.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              <div className="about-visual">
                <div className="about-visual-card">
                  <span className="about-dots" aria-hidden="true">
                    · · · ·<br />· · · ·<br />· · · ·
                  </span>
                  <span className="about-visual-spark" aria-hidden="true">✦</span>
                  <div className="about-visual-circle" aria-hidden="true" />
                  <div className="about-photo-frame">
                    <img
                      src={imageUrl('photo-1509062522246-3755977927d7', 1000)}
                      alt="Tutor membantu siswa belajar di kelas kecil Ruang Cendekia"
                    />
                  </div>
                </div>

                <div className="about-float-card is-top">
                  <span className="about-float-icon is-brand"><GraduationCap size={18} /></span>
                  <div>
                    <b>Tutor Berpengalaman</b>
                    <small>Belajar langsung bersama pengajar pilihan yang sabar dan komunikatif.</small>
                  </div>
                </div>

                <div className="about-float-card is-bottom">
                  <span className="about-float-icon is-gold"><Users size={18} /></span>
                  <div>
                    <b>Komunitas Suportif</b>
                    <small>Suasana kelas kecil yang nyaman untuk membangun kepercayaan diri.</small>
                  </div>
                </div>
              </div>
            </div>

            <div className="about-stats-strip">
              <div className="about-stat-item">
                <span className="about-stat-icon is-brand"><Users size={18} /></span>
                <div>
                  <strong className="is-brand">1.200+</strong>
                  <b>Siswa Aktif</b>
                  <small>Komunitas bertumbuh</small>
                </div>
              </div>
              <div className="about-stat-item">
                <span className="about-stat-icon is-gold"><BookOpen size={18} /></span>
                <div>
                  <strong className="is-gold">350+</strong>
                  <b>Materi &amp; Modul</b>
                  <small>Kurikulum terstruktur</small>
                </div>
              </div>
              <div className="about-stat-item">
                <span className="about-stat-icon is-brand"><GraduationCap size={18} /></span>
                <div>
                  <strong className="is-brand">40+</strong>
                  <b>Tutor Pilihan</b>
                  <small>Lulusan PTN ternama</small>
                </div>
              </div>
              <div className="about-stat-item">
                <span className="about-stat-icon is-coral"><BadgeCheck size={18} /></span>
                <div>
                  <strong className="is-coral">95%</strong>
                  <b>Kepuasan Ortu</b>
                  <small>Evaluasi belajar rutin</small>
                </div>
              </div>
              <div className="about-stat-item">
                <span className="about-stat-icon is-mint"><Rocket size={18} /></span>
                <div>
                  <strong className="is-mint">12+</strong>
                  <b>Program Belajar</b>
                  <small>SD, SMP, SMA &amp; UTBK</small>
                </div>
              </div>
            </div>

            <div className="about-trusted">
              <div className="about-trusted-head">
                <span aria-hidden="true" />
                <p><Sparkles size={13} /> Dipercaya siswa &amp; alumni menuju sekolah dan kampus impian <Sparkles size={13} /></p>
                <span aria-hidden="true" />
              </div>
              <div className="about-trusted-pills">
                {['ITB', 'UI', 'UGM', 'UNPAD', 'UPI', 'ITS', 'SNBT', 'Kedinasan'].map((target) => (
                  <span key={target} className="about-trusted-pill">{target}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <Team01
          tutors={publicTutors.map((tutor, index) => ({
            id: tutor.id,
            name: tutor.full_name,
            university: tutor.university,
            subject: tutor.subject,
            levels: tutor.level_category.toUpperCase() === 'ALL'
              ? ['SD', 'SMP', 'SMA']
              : [tutor.level_category.toUpperCase()].filter((level): level is TeamMember['levels'][number] => ['SD', 'SMP', 'SMA'].includes(level)),
            image: tutor.photo_url || logo,
            shape: tutorShapes[index % tutorShapes.length],
          }))}
          loading={publicContentLoading}
          error={publicContentErrors.tutors}
        />

        <section className="section section-tryout" id="tryout">
          <div className="container tryout-panel">
            <div className="tryout-intro">
              <SectionLabel icon={Target}>AGENDA TERDEKAT</SectionLabel>
              <h2>Siap uji kemampuan<br />dan <span>naik level?</span></h2>
              <p>Tryout rutin bantu kamu makin siap menghadapi ujian. Kerjakan soal, lihat progres, lalu susun strategi berikutnya.</p>
              <a href="#kontak" className="button button-primary">Tanyakan agenda <ArrowRight size={16} /></a>
              <div className="tryout-decoration"><span>✦</span><span>✳</span><span>✧</span></div>
            </div>
            <div className="agenda-list">
              {publicContentLoading ? <div className="public-content-state">Memuat agenda tryout...</div>
                : publicContentErrors.tryouts ? <div className="public-content-state is-error" role="alert">Agenda belum dapat dimuat: {publicContentErrors.tryouts}</div>
                : !publicTryouts.length ? <div className="public-content-state">Belum ada jadwal tryout terdekat. Hubungi admin untuk informasi terbaru.</div>
                : publicTryouts.map((agenda, index) => {
                  const date = new Date(agenda.event_date)
                  const dateIsValid = !Number.isNaN(date.getTime())
                  const day = dateIsValid ? new Intl.DateTimeFormat('id-ID', { day: '2-digit' }).format(date) : '--'
                  const month = dateIsValid ? new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date).toUpperCase() : 'INFO'
                  const statusLabel = agenda.status === 'closing_soon' ? 'Pendaftaran segera ditutup' : 'Pendaftaran dibuka'
                  const tone = ['amber', 'green', 'blue'][index % 3]
                  return <article className="agenda-card" key={agenda.id}>
                    <div className="agenda-date"><b>{day}</b><span>{month}</span></div>
                    <div className="agenda-main"><h3>{agenda.title}</h3><p><MapPin size={13} /> {agenda.location}</p><div className={`agenda-status ${tone}`}><span />{statusLabel}</div></div>
                            <div className="agenda-action"><small>{Number(agenda.fee) > 0 ? money(Number(agenda.fee)) : 'Gratis'}</small><button className="button button-outline" onClick={() => openTryoutRegistration(agenda)}>Daftar <ArrowRight size={14} /></button></div>
                  </article>
                })}
              <div className="agenda-help"><span className="help-dot"><MessageCircle size={17} /></span><span><b>Butuh info lebih dulu?</b><small>Admin kami siap bantu pilih agenda.</small></span><a href="#kontak"><ArrowRight size={16} /></a></div>
            </div>
          </div>
        </section>

        <section className="section section-testimonials" id="cerita">
          <div className="container">
            <div className="testimonial-top">
              <div className="testimonial-intro">
                <SectionLabel icon={GraduationCap}>CERITA SISWA</SectionLabel>
                <h2>
                  Dipercaya Siswa,<br />
                  Disukai{' '}
                  <span className="testimonial-highlight">
                    Orang Tua
                    <svg className="testimonial-underline" viewBox="0 0 180 14" fill="none" aria-hidden="true">
                      <path d="M3 10.5C45 3.5 118 2 177 8.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span className="testimonial-spark" aria-hidden="true">✦</span>
                </h2>
                <p>Kisah nyata dari siswa dan orang tua yang belajar, berproses, dan bertumbuh bersama Ruang Cendekia.</p>
                <div className="rating-pill" aria-label="Rating rata-rata 4.9 dari 5 bintang">
                  <div className="rating-stars" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((star) => <Star key={star} size={15} fill="currentColor" strokeWidth={0} />)}
                  </div>
                  <strong className="rating-score">4.9</strong>
                  <span className="rating-count">(1.2K+ <b>Ulasan</b>)</span>
                </div>
              </div>

              <div className="testimonial-collage" aria-hidden="true">
                <span className="collage-backdrop" />
                <span className="collage-dots is-top" />
                <span className="collage-dots is-bottom" />
                <figure className="collage-photo is-one">
                  <img src="/tutors/tutor-01.jpg" alt="" />
                </figure>
                <figure className="collage-photo is-two">
                  <img src="/student-hero.png" alt="" />
                </figure>
                <figure className="collage-photo is-three">
                  <img src="/tutors/tutor-02.jpg" alt="" />
                </figure>
                <span className="collage-quote-badge">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
                    <path d="M10 7H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h3v2a2 2 0 0 1-2 2H5v2h1a4 4 0 0 0 4-4V7Zm11 0h-5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h3v2a2 2 0 0 1-2 2h-1v2h1a4 4 0 0 0 4-4V7Z" />
                  </svg>
                </span>
              </div>
            </div>

            <div className="testimonial-carousel-wrap">
              <button
                className="testimonial-nav is-prev"
                aria-label="Cerita sebelumnya"
                onClick={() => setReviewIndex((index) => (index + testimonials.length - 1) % testimonials.length)}
              >
                <ArrowLeft size={16} />
              </button>

              <div className="testimonial-grid">
                {shownReviews.map((review) => (
                  <article className="testimonial-card" key={review.name}>
                    <span className="quote-mark" aria-hidden="true">“</span>
                    <p>{review.quote}</p>
                    <div className="review-person">
                      <span className={`review-avatar tone-${review.tone}`}>{review.initials}</span>
                      <span className="review-author">
                        <b>{review.name}</b>
                        <small>{review.role}</small>
                      </span>
                      <span className="review-stars" aria-label="5 bintang">
                        {[0, 1, 2, 3, 4].map((star) => <Star key={star} size={12} fill="currentColor" strokeWidth={0} />)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              <button
                className="testimonial-nav is-next"
                aria-label="Cerita selanjutnya"
                onClick={() => setReviewIndex((index) => (index + 1) % testimonials.length)}
              >
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="testimonial-controls">
              <div className="review-dots">
                {testimonials.map((item, index) => (
                  <button
                    className={index === reviewIndex ? 'selected' : ''}
                    key={item.name}
                    aria-label={`Tampilkan cerita ${index + 1}`}
                    onClick={() => setReviewIndex(index)}
                  />
                ))}
              </div>
            </div>

            <div className="review-stats">
              <div>
                <span className="review-stat-icon"><ShieldCheck size={20} /></span>
                <span>
                  <b>98%</b>
                  <strong>Tingkat Kepuasan</strong>
                  <small>Siswa nyaman belajar di kelas</small>
                </span>
              </div>
              <div>
                <span className="review-stat-icon icon-gold"><GraduationCap size={20} /></span>
                <span>
                  <b>2K+</b>
                  <strong>Siswa Terbantu</strong>
                  <small>Mencapai target akademik</small>
                </span>
              </div>
              <div>
                <span className="review-stat-icon icon-blue"><Rocket size={20} /></span>
                <span>
                  <b>4.9/5</b>
                  <strong>Rating Rata-rata</strong>
                  <small>Dari ulasan siswa &amp; orang tua</small>
                </span>
              </div>
              <div>
                <span className="review-stat-icon icon-mint"><Heart size={20} /></span>
                <span>
                  <b>100%</b>
                  <strong>Pendampingan Aktif</strong>
                  <small>Siap bantu sepanjang belajar</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="section section-tips" id="tips">
          <div className="container">
            <div className="tips-heading">
              <div><SectionLabel icon={BookOpen}>CATATAN BELAJAR</SectionLabel><h2>Bekal kecil untuk<br /><span>perjalanan besar.</span></h2><p>Ide dan tips sederhana untuk menemani proses belajar di rumah.</p><a className="button button-outline" href="#kontak">Tanya tutor kami <ArrowRight size={16} /></a></div>
              <div className="tips-grid">{tips.map((tip) => { const Icon = tip.icon; return <article className="tip-card" key={tip.number}><div className={`tip-art ${tip.color}`}><span>{tip.number}</span><Icon size={38} strokeWidth={1.45} /></div><span className="tip-category">{tip.category}</span><h3>{tip.title}</h3><div className="tip-meta"><span><Clock3 size={13} /> {tip.read}</span><a href="#kontak" aria-label={`Baca ${tip.title}`}><ArrowUpRight size={16} /></a></div></article> })}</div>
            </div>
            <div className="newsletter-band"><div className="newsletter-mark"><BookOpen size={24} /></div><div className="newsletter-copy"><h3>Masih memilih program belajar?</h3><p>Ceritakan kebutuhanmu, kami bantu menemukan pilihan yang sesuai.</p></div><a className="button button-primary" href="#kontak">Tanya program <ArrowRight size={15} /></a></div>
          </div>
        </section>

        <section className="section section-registration" id="registration">
          <div className="container registration-grid">
            <div className="registration-copy">
              <SectionLabel icon={Sparkles}>MULAI DARI SINI</SectionLabel>
              <h2>Satu langkah kecil<br />untuk <span>mimpi besar.</span></h2>
              <p>Ceritakan sedikit tentang kebutuhan belajarmu. Tim kami akan bantu menemukan program yang paling pas.</p>
              <div className="registration-steps">
                <div className={step >= 1 ? 'current' : ''}><span>01</span><b>Data siswa</b></div><i />
                <div className={step >= 2 ? 'current' : ''}><span>02</span><b>Pilih program</b></div><i />
                <div className={step >= 3 ? 'current' : ''}><span>03</span><b>Konfirmasi</b></div>
              </div>
              <div className="registration-trust"><ShieldCheck size={17} /><span>Data kamu hanya digunakan untuk proses pendaftaran.</span></div>
            </div>
            <div className="registration-card">
              {step === 4 ? (
                <div className="success-state"><span><CheckCircle2 size={32} /></span><h3>Pendaftaran terkirim!</h3><p>Terima kasih, {registration.studentName}. Admin kami akan membantu proses selanjutnya.</p>{registrationWhatsAppUrl ? <a className="button button-primary" href={registrationWhatsAppUrl} target="_blank" rel="noreferrer">Lanjut konfirmasi WhatsApp <ArrowRight size={15} /></a> : <p className="contact-config-note">Nomor WhatsApp admin belum dikonfigurasi.</p>}<button className="button button-outline" onClick={() => { setStep(1); setRegistrationWhatsAppUrl(''); setRegistration({ studentEmail: '', studentPassword: '', studentName: '', schoolName: '', gradeLevel: '', studentWhatsapp: '', parentWhatsapp: '', packageId: '', branch: 'Cimahi', session: 'Sore', paymentMethod: 'transfer' }); setProofFile(null) }}>Daftarkan siswa lain <ArrowRight size={15} /></button></div>
              ) : (
                <form onSubmit={submitRegistration}>
                  <div className="form-topline"><span>LANGKAH 0{step} / 03</span><span>{step === 1 ? 'Informasi siswa' : step === 2 ? 'Program & lokasi' : 'Pembayaran'}</span></div>
                  {step === 1 && <div className="form-fields">
                    <label>Email untuk akun belajar<input type="email" value={registration.studentEmail} onChange={(event) => updateRegistration('studentEmail', event.target.value)} placeholder="nama@email.com" autoComplete="email" required /></label>
                    <label>Kata sandi akun belajar<input type="password" value={registration.studentPassword} onChange={(event) => updateRegistration('studentPassword', event.target.value)} placeholder="Minimal 8 karakter" autoComplete="new-password" minLength={8} required /></label>
                    <label>Nama lengkap siswa<input value={registration.studentName} onChange={(event) => updateRegistration('studentName', event.target.value)} placeholder="Contoh: Naya Putri" autoComplete="name" required /></label>
                    <div className="form-row"><label>Asal sekolah<input value={registration.schoolName} onChange={(event) => updateRegistration('schoolName', event.target.value)} placeholder="Nama sekolah" required /></label><label>Kelas<select value={registration.gradeLevel} onChange={(event) => updateRegistration('gradeLevel', event.target.value)} required><option value="">Pilih kelas</option>{['4 SD', '5 SD', '6 SD', '7 SMP', '8 SMP', '9 SMP', '10 SMA', '11 SMA', '12 SMA', 'Alumni / UTBK'].map((grade) => <option key={grade}>{grade}</option>)}</select></label></div>
                    <div className="form-row"><label>WhatsApp siswa<input value={registration.studentWhatsapp} onChange={(event) => updateRegistration('studentWhatsapp', event.target.value)} placeholder="08xx xxxx xxxx" type="tel" required /></label><label>WhatsApp orang tua<input value={registration.parentWhatsapp} onChange={(event) => updateRegistration('parentWhatsapp', event.target.value)} placeholder="08xx xxxx xxxx" type="tel" required /></label></div>
                    <button className="button button-primary form-next" type="button" onClick={nextStep}>Lanjutkan <ArrowRight size={16} /></button>
                  </div>}
                  {step === 2 && <div className="form-fields">
                    <label>Pilih program<select value={selectedPackage?.id ?? ''} onChange={(event) => updateRegistration('packageId', event.target.value)} required><option value="" disabled>{publicPackages.length ? 'Pilih program' : 'Paket belum tersedia'}</option>{publicPackages.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
                    <div className="form-choice-group"><span>Cabang belajar</span><div className="choice-row">{['Cimahi', 'Bandung', 'Online'].map((branch) => <button type="button" className={registration.branch === branch ? 'choice-selected' : ''} onClick={() => updateRegistration('branch', branch)} key={branch}>{branch}</button>)}</div></div>
                    <div className="form-choice-group"><span>Waktu belajar pilihan</span><div className="choice-row">{['Pagi', 'Sore', 'Malam'].map((session) => <button type="button" className={registration.session === session ? 'choice-selected' : ''} onClick={() => updateRegistration('session', session)} key={session}>{session}</button>)}</div></div>
                    <div className="form-navigation"><button className="button button-outline" type="button" onClick={() => setStep(1)}><ArrowLeft size={15} /> Kembali</button><button className="button button-primary" type="button" onClick={() => { setStep(3); setFormMessage('') }} disabled={!selectedPackage}>Lanjutkan <ArrowRight size={15} /></button></div>
                  </div>}
                  {step === 3 && <div className="form-fields">
                    {selectedPackage ? <div className="invoice-row"><span><b>{selectedPackage.name}</b><small>{registration.branch} · Sesi {registration.session}</small></span><strong>{money(selectedPackage.price_monthly)}<small>/bulan</small></strong></div> : <p className="form-message" role="alert">Paket belum tersedia. Silakan hubungi admin.</p>}
                    <div className="form-choice-group"><span>Metode pembayaran</span><div className="payment-options">{([{ key: 'transfer', title: 'Transfer bank', note: 'Bukti pembayaran diperlukan' }, { key: 'qris', title: 'QRIS', note: 'Bukti pembayaran diperlukan' }, { key: 'cash', title: 'Tunai', note: 'Bayar di sekretariat' }] as const).map((option) => <button type="button" className={registration.paymentMethod === option.key ? 'payment-selected' : ''} onClick={() => updateRegistration('paymentMethod', option.key)} key={option.key}><span className="payment-radio" /><span><b>{option.title}</b><small>{option.note}</small></span></button>)}</div></div>
                    {registration.paymentMethod !== 'cash' && <label className="upload-field">Bukti pembayaran<input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={(event) => setProofFile(event.target.files?.[0] ?? null)} /><span><BookOpen size={17} />{proofFile ? proofFile.name : 'Pilih file JPG / PNG, maksimal 5 MB'}</span></label>}
                    <div className="form-navigation"><button className="button button-outline" type="button" onClick={() => setStep(2)}><ArrowLeft size={15} /> Kembali</button><button className="button button-primary" disabled={submitting}>{submitting ? 'Mengirim...' : 'Kirim pendaftaran'} <ArrowRight size={15} /></button></div>
                  </div>}
                  {formMessage && <p className={`form-message ${step === 4 ? 'success-message' : ''}`} role="status">{formMessage}</p>}
                </form>
              )}
            </div>
          </div>
        </section>

        <section className="section section-contact" id="kontak">
          <div className="container contact-grid">
            <div className="contact-copy"><SectionLabel icon={MessageCircle}>ADA YANG INGIN DITANYAKAN?</SectionLabel><h2>Yuk, ngobrol dulu<br />dengan <span>kami.</span></h2><p>Masih bingung memilih program? Ceritakan kebutuhan belajarmu, kami siap bantu.</p>
              <div className="contact-methods">{adminWhatsApp ? <a href={`https://wa.me/${adminWhatsApp}`} target="_blank" rel="noreferrer"><span><Phone size={17} /></span><span><b>WhatsApp admin</b><small>Hubungi kami langsung</small></span><ArrowUpRight size={15} /></a> : <div><span><Phone size={17} /></span><span><b>WhatsApp admin</b><small>Nomor kontak belum dikonfigurasi</small></span></div>}<div><span className="contact-mail"><MessageCircle size={17} /></span><span><b>Konsultasi program</b><small>Kirim pesan melalui formulir ini</small></span></div><div><span className="contact-location"><MapPin size={17} /></span><span><b>Cimahi & Bandung</b><small>Jawa Barat, Indonesia</small></span></div></div>
            </div>
            <div className="contact-form-card"><div className="contact-form-heading"><span className="contact-head-icon"><MessageCircle size={19} /></span><span><h3>Kirim pesan singkat</h3><p>Biasanya kami membalas dalam beberapa menit.</p></span></div>
              <form onSubmit={submitContact}><div className="form-row"><label>Nama kamu<input name="name" placeholder="Nama lengkap" required /></label><label>Nomor WhatsApp<input name="phone" type="tel" placeholder="08xx xxxx xxxx" /></label></div><label>Topik yang ingin dibahas<select name="subject"><option>Informasi program belajar</option><option>Jadwal tryout</option><option>Biaya dan pendaftaran</option><option>Lainnya</option></select></label><label>Pesan<textarea name="message" rows={3} placeholder="Ceritakan kebutuhan belajar kamu..." required /></label><button className="button button-primary" type="submit">Kirim lewat WhatsApp <ArrowRight size={16} /></button><p className="privacy-note"><ShieldCheck size={14} /> Informasi kamu kami jaga dengan baik.</p>{contactMessage && <p className="form-message" role="status">{contactMessage}</p>}</form>
            </div>
          </div>
          <div className="container support-strip"><span className="support-icon"><Sparkles size={17} /></span><span><b>Punya pertanyaan sebelum mendaftar?</b><small>Tim kami siap membantu menemukan pilihan belajar yang tepat.</small></span>{adminWhatsApp ? <a href={`https://wa.me/${adminWhatsApp}`} target="_blank" rel="noreferrer">Chat admin <ArrowRight size={15} /></a> : <span className="contact-config-note">Nomor admin belum dikonfigurasi.</span>}</div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand-col"><Brand inverse /><p>Ruang belajar yang mendampingi setiap langkah kecil menuju masa depan yang lebih cerah.</p>{adminWhatsApp && <div className="social-links"><a href={`https://wa.me/${adminWhatsApp}`} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Phone size={16} /></a></div>}</div>
          <div className="footer-links"><h4>Jelajahi</h4><a href="#program">Program belajar</a><a href="#tutor">Tutor kami</a><a href="#tryout">Jadwal tryout</a><a href="#cerita">Cerita siswa</a></div>
          <div className="footer-links"><h4>Ruang Cendekia</h4><a href="#tentang">Tentang kami</a><a href="#kontak">Hubungi kami</a><a href="#registration">Pendaftaran</a><a href="#tips">Catatan belajar</a><a href="/siswa">Portal siswa</a><a href="/admin">Login admin</a></div>
          <div className="footer-news"><h4>Kabar baik untuk perjalanan belajarmu.</h4><p>Info program, agenda, dan tips belajar terbaru.</p><a className="footer-contact-link" href="#kontak">Hubungi Ruang Cendekia <ArrowUpRight size={14} /></a></div>
        </div>
        <div className="container footer-bottom"><span>© 2026 Ruang Cendekia. Tumbuh bersama, belajar bermakna.</span><span>Made with <Heart size={13} fill="currentColor" /> in Bandung</span></div>
      </footer>
      {adminWhatsApp && <a className="floating-whatsapp" href={`https://wa.me/${adminWhatsApp}`} target="_blank" rel="noreferrer" aria-label="Hubungi admin melalui WhatsApp"><MessageCircle size={20} /></a>}

      {tryoutRegistrationOpen && (
        <div className="tryout-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeTryoutRegistration() }}>
          <section className="tryout-modal" role="dialog" aria-modal="true">
            <div className="tryout-modal-heading">
              <div>
                <span className="admin-eyebrow">PENDAFTARAN TRYOUT</span>
                <h2>{tryoutRegistrationOpen.title}</h2>
              </div>
              <button className="tryout-modal-close" aria-label="Tutup dialog" onClick={closeTryoutRegistration}><X size={18} /></button>
            </div>
            <TryoutRegistrationForm
              tryout={tryoutRegistrationOpen}
              onSuccess={closeTryoutRegistration}
              onCancel={closeTryoutRegistration}
            />
          </section>
        </div>
      )}
    </>
  )
}

export default App
