import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  ClipboardList,
  Clock3,
  CreditCard,
  ExternalLink,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Video,
  ShieldCheck,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import './AdminDashboard.css'

type View = 'overview' | 'registrations' | 'tryoutRegistrations' | 'tutors' | 'tryouts' | 'packages' | 'resources'
type RegistrationStatus = 'pending' | 'verified' | 'rejected'
type TryoutStatus = 'open' | 'closing_soon' | 'closed'

type Registration = {
  id: string
  student_name: string
  school_name: string
  grade_level: string
  student_whatsapp: string
  parent_whatsapp: string
  package_id: string | null
  package_name?: string
  branch_location: string
  preferred_session?: string | null
  payment_method: string
  payment_proof_url: string | null
  status: RegistrationStatus
  admin_notes?: string | null
  created_at: string
}

type Tutor = {
  id: string
  full_name: string
  university: string
  subject: string
  level_category: string
  photo_url: string | null
}

type Tryout = {
  id: string
  title: string
  event_date: string
  location: string
  fee: number
  result_url: string | null
  status: TryoutStatus
}

type LearningResource = {
  id: string
  package_id: string
  title: string
  description: string | null
  resource_type: 'video' | 'module' | 'result' | 'link'
  resource_url: string
  is_published: boolean
}

type LearningPackage = {
  id: string
  name: string
  category: string
  price_monthly: number
  price_semester: number
  features: string[]
  feature_ids: string[]
  tutor_ids: string[]
  is_popular: boolean
}

type LearningFeature = {
  id: string
  name: string
  description: string | null
}

type PackageFeatureLink = {
  feature_id: string
  learning_features: LearningFeature | LearningFeature[] | null
}

type TryoutRegistration = {
  id: string
  tryout_id: string
  student_name: string
  school_name: string
  grade_level: string
  student_whatsapp: string
  parent_whatsapp: string
  payment_method: string
  payment_proof_url: string | null
  status: 'pending' | 'verified' | 'rejected'
  admin_notes?: string | null
  created_at: string
  tryout_title?: string
}

type Metrics = {
  registrations: number
  pending: number
  verified: number
  rejected: number
  activeTryouts: number
}

type ModalState =
  | { kind: 'tutor'; record?: Tutor }
  | { kind: 'tryout'; record?: Tryout }
  | { kind: 'package'; record?: LearningPackage }
  | { kind: 'resource'; record?: LearningResource; packageId?: string }
  | { kind: 'tryoutRegistration'; record?: TryoutRegistration }

const initialMetrics: Metrics = {
  registrations: 0,
  pending: 0,
  verified: 0,
  rejected: 0,
  activeTryouts: 0,
}

const navigation: Array<{ id: View; label: string; icon: LucideIcon }> = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'registrations', label: 'Pendaftaran Kelas', icon: Users },
  { id: 'tryoutRegistrations', label: 'Pendaftaran Tryout', icon: ClipboardList },
  { id: 'tutors', label: 'Tutor', icon: GraduationCap },
  { id: 'tryouts', label: 'Jadwal Tryout', icon: CalendarDays },
  { id: 'packages', label: 'Paket Belajar', icon: BookOpen },
  { id: 'resources', label: 'Materi Belajar', icon: Video },
]

const pageTitles: Record<View, string> = {
  overview: 'Ringkasan',
  registrations: 'Pendaftaran Kelas',
  tryoutRegistrations: 'Pendaftaran Tryout',
  tutors: 'Data Tutor',
  tryouts: 'Jadwal Tryout',
  packages: 'Paket Belajar',
  resources: 'Materi Belajar',
}

const money = (amount: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)

const formatDate = (value: string, options?: Intl.DateTimeFormatOptions) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Tanggal tidak tersedia'
    : new Intl.DateTimeFormat('id-ID', options ?? { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

const dateTimeInputValue = (value?: string) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 16)
}

const whatsappHref = (phone: string, studentName: string) => {
  let number = phone.replace(/\D/g, '')
  if (number.startsWith('0')) number = `62${number.slice(1)}`
  if (!number) return ''
  const message = encodeURIComponent(`Halo, saya admin Ruang Cendekia. Saya ingin mengonfirmasi pendaftaran ${studentName}.`)
  return `https://wa.me/${number}?text=${message}`
}

const photoStoragePath = (photoUrl: string | null) => {
  if (!photoUrl) return null
  const marker = '/storage/v1/object/public/tutor-photos/'
  const markerIndex = photoUrl.indexOf(marker)
  if (markerIndex < 0) return null
  try {
    return decodeURIComponent(photoUrl.slice(markerIndex + marker.length).split('?')[0])
  } catch {
    return null
  }
}

function packageFeatureErrorMessage(error: unknown, fallback: string) {
  const message = error instanceof Error
    ? error.message
    : typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
      ? error.message
      : fallback
  return /learning_features|package_features|save_package_with_features|schema cache|PGRST202/i.test(message)
    ? `Skema fasilitas paket belum tersedia. Terapkan supabase/migrations/20261206000500_package_feature_catalog.sql di Supabase, lalu coba lagi. Detail: ${message}`
    : message
}

function StatusBadge({ status }: { status: RegistrationStatus | TryoutStatus }) {
  const label: Record<RegistrationStatus | TryoutStatus, string> = {
    pending: 'Menunggu',
    verified: 'Terverifikasi',
    rejected: 'Ditolak',
    open: 'Terbuka',
    closing_soon: 'Hampir penuh',
    closed: 'Ditutup',
  }
  return <span className={`admin-status status-${status}`}>{label[status]}</span>
}

function AdminDashboard() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [view, setView] = useState<View>('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [dataError, setDataError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [metrics, setMetrics] = useState<Metrics>(initialMetrics)
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [tutors, setTutors] = useState<Tutor[]>([])
  const [tryouts, setTryouts] = useState<Tryout[]>([])
  const [packages, setPackages] = useState<LearningPackage[]>([])
  const [learningFeatures, setLearningFeatures] = useState<LearningFeature[]>([])
  const [resources, setResources] = useState<LearningResource[]>([])
    const [tryoutRegistrations, setTryoutRegistrations] = useState<TryoutRegistration[]>([])
  const [adminRoleReady, setAdminRoleReady] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | RegistrationStatus>('all')
  const [modal, setModal] = useState<ModalState | null>(null)
  const [modalError, setModalError] = useState('')
  const [saving, setSaving] = useState(false)
  const [proofUrl, setProofUrl] = useState('')
  const [proofDownloadName, setProofDownloadName] = useState('bukti-pembayaran.jpg')
  const [proofError, setProofError] = useState('')
  const [proofDownloading, setProofDownloading] = useState(false)
  const [proofZoomed, setProofZoomed] = useState(false)
  const [proofLoadingId, setProofLoadingId] = useState('')

  const configured = Boolean(supabase)

  const loadData = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    setDataError('')
    try {
      const currentTime = new Date().toISOString()
      const results = await Promise.all([
        supabase.from('registrations').select('*').order('created_at', { ascending: false }).limit(300),
        supabase.from('tutors').select('*').order('created_at', { ascending: false }),
        supabase.from('tryouts').select('*').order('event_date', { ascending: true }),
        supabase.from('packages').select('*, package_features(feature_id, learning_features(id, name, description))').order('created_at', { ascending: false }),
        supabase.from('learning_resources').select('*').order('created_at', { ascending: false }),
          supabase.from('tryout_registrations').select('*, tryouts(title)').order('created_at', { ascending: false }).limit(300),
          supabase.from('package_tutors').select('*, tutors(*)').order('created_at', { ascending: false }),
        supabase.from('registrations').select('id', { count: 'exact', head: true }),
        supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('status', 'verified'),
        supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('status', 'rejected'),
        supabase.from('tryouts').select('id', { count: 'exact', head: true }).gte('event_date', currentTime).in('status', ['open', 'closing_soon']),
        supabase.from('learning_features').select('id, name, description').order('name', { ascending: true }),
      ])
      const failedResult = results.find((result) => result.error)
      if (failedResult?.error) throw failedResult.error

        const [registrationResult, tutorResult, tryoutResult, packageResult, resourceResult, tryoutRegResult, packageTutorResult, , , , , , featureResult] = results
      const packageNames = new Map(
        (packageResult.data ?? []).map((item) => [item.id, item.name]),
      )
      setRegistrations(
        (registrationResult.data ?? []).map((item) => ({
          ...item,
          package_name: item.package_id ? packageNames.get(item.package_id) : undefined,
        })),
      )
      setTutors(tutorResult.data ?? [])
      setTryouts(tryoutResult.data ?? [])
      setResources(resourceResult.data ?? [])
      setPackages(
              (packageResult.data ?? []).map((item) => {
                const tutorLinks = (packageTutorResult.data ?? []).filter((pt) => pt.package_id === item.id)
                return {
                  ...item,
                  features: ((item.package_features ?? []) as PackageFeatureLink[]).flatMap((link) => {
                    const relation = link.learning_features
                    return Array.isArray(relation) ? relation.map((feature) => feature.name) : relation?.name ? [relation.name] : []
                  }),
                  feature_ids: ((item.package_features ?? []) as PackageFeatureLink[]).map((link) => link.feature_id),
                  tutor_ids: tutorLinks.map((pt) => pt.tutor_id),
                }
              }),
      )
      setLearningFeatures(featureResult.data ?? [])
            setTryoutRegistrations(
              (tryoutRegResult.data ?? []).map((item) => ({
                ...item,
                tryout_title: item.tryouts?.title,
              })),
            )
      setMetrics({
        registrations: results[7].count ?? 0,
        pending: results[8].count ?? 0,
        verified: results[9].count ?? 0,
        rejected: results[10].count ?? 0,
        activeTryouts: results[11].count ?? 0,
      })
    } catch (error) {
      console.error('Admin dashboard data load failed:', error)
      setDataError(packageFeatureErrorMessage(error, 'Data dashboard tidak dapat dimuat.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true)
      setAdminRoleReady(true)
      return
    }
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession)
    })
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) setAuthError(`Sesi admin tidak dapat diperiksa: ${error.message}`)
      setSession(data.session)
      setAuthReady(true)
    }).catch((error: unknown) => {
      if (!active) return
      setAuthError(error instanceof Error ? error.message : 'Sesi admin tidak dapat diperiksa.')
      setAuthReady(true)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session || !supabase) { setAdminRoleReady(true); return }
    let active = true
    const client = supabase
    client.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle().then(async ({ data, error }) => {
      if (!active) return
      if (error) { setDataError(`Hak admin belum dapat diverifikasi: ${error.message}`); await client.auth.signOut() }
      else if (!data) { setDataError('Akun ini belum diberi hak admin.'); await client.auth.signOut() }
      else void loadData()
      setAdminRoleReady(true)
    })
    return () => { active = false }
  }, [session, loadData])

  useEffect(() => {
    setModalError('')
  }, [modal])

  const filteredRegistrations = useMemo(() => {
    const query = search.trim().toLowerCase()
    return registrations.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter
      const matchesSearch = !query || [
        item.student_name,
        item.school_name,
        item.grade_level,
        item.parent_whatsapp,
        item.student_whatsapp,
        item.package_name,
      ].some((value) => value?.toLowerCase().includes(query))
      return matchesStatus && matchesSearch
    })
  }, [registrations, search, statusFilter])

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setAuthBusy(true)
    setAuthError('')
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) throw error
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Login gagal. Periksa kembali email dan kata sandi.')
    } finally {
      setAuthBusy(false)
    }
  }

  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) setDataError(`Tidak dapat keluar: ${error.message}`)
  }

  const saveResource = async (draft: Omit<LearningResource, 'id'>) => {
    if (!supabase) return
    setSaving(true)
    setDataError('')
    const record = modal?.kind === 'resource' ? modal.record : undefined
    const result = record
      ? await supabase.from('learning_resources').update(draft).eq('id', record.id)
      : await supabase.from('learning_resources').insert(draft)
    setSaving(false)
    if (result.error) { setModalError(result.error.message); return }
    setNotice(record ? 'Materi berhasil diperbarui.' : 'Materi berhasil dibagikan ke siswa terverifikasi.')
    setModal(null)
    await loadData()
  }

  const deleteResource = async (resource: LearningResource) => {
    if (!supabase || !window.confirm(`Hapus materi "${resource.title}"?`)) return
    const { error } = await supabase.from('learning_resources').delete().eq('id', resource.id)
    if (error) { setDataError(`Materi gagal dihapus: ${error.message}`); return }
    setNotice('Materi berhasil dihapus.')
    await loadData()
  }

  const changeRegistrationStatus = async (id: string, status: RegistrationStatus) => {
    if (!supabase) return
    setDataError('')
    setNotice('')
    const { error } = await supabase.from('registrations').update({ status }).eq('id', id)
    if (error) {
      setDataError(`Status pendaftaran gagal diperbarui: ${error.message}`)
      return
    }
    setNotice('Status pendaftaran berhasil diperbarui.')
    await loadData()
  }

  const openPaymentProof = async (registration: Registration) => {
    if (!supabase || !registration.payment_proof_url) return
    setProofLoadingId(registration.id)
    setDataError('')
    try {
      const { data, error } = await supabase.storage
        .from('payment-proofs')
        .createSignedUrl(registration.payment_proof_url, 600)
      if (error) throw error
      setProofZoomed(false)
      setProofError('')
      setProofUrl(data.signedUrl)
      const extension = registration.payment_proof_url.split('.').pop()?.toLowerCase().split('?')[0]
      const safeExtension = extension && ['jpg', 'jpeg', 'png'].includes(extension) ? extension : 'jpg'
      const safeStudentName = registration.student_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'siswa'
      setProofDownloadName(`bukti-pembayaran-${safeStudentName}.${safeExtension}`)
    } catch (error) {
      setDataError(error instanceof Error ? `Bukti pembayaran gagal dibuka: ${error.message}` : 'Bukti pembayaran gagal dibuka.')
    } finally {
      setProofLoadingId('')
    }
  }

  const downloadPaymentProof = async () => {
    if (!proofUrl) return
    setProofDownloading(true)
    setProofError('')
    try {
      const response = await fetch(proofUrl)
      if (!response.ok) throw new Error(`Unduhan gagal dengan status ${response.status}.`)
      const objectUrl = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = proofDownloadName
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (error) {
      setProofError(error instanceof Error ? error.message : 'Bukti pembayaran gagal diunduh.')
    } finally {
      setProofDownloading(false)
    }
  }

  const saveTutor = async (draft: Omit<Tutor, 'id'>, photoFile: File | null) => {
    if (!supabase) return
    setSaving(true)
    setDataError('')
    setNotice('')
    let uploadedPath = ''
    let cleanupWarning = ''
    try {
      let photoUrl = draft.photo_url
      if (photoFile) {
        if (photoFile.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(photoFile.type)) {
          throw new Error('Foto harus JPG, PNG, atau WebP dengan ukuran maksimal 5 MB.')
        }
        const extension = photoFile.type === 'image/png' ? 'png' : photoFile.type === 'image/webp' ? 'webp' : 'jpg'
        uploadedPath = `tutors/${crypto.randomUUID()}.${extension}`
        const { error: uploadError } = await supabase.storage.from('tutor-photos').upload(uploadedPath, photoFile, {
          contentType: photoFile.type,
          upsert: false,
        })
        if (uploadError) throw uploadError
        photoUrl = supabase.storage.from('tutor-photos').getPublicUrl(uploadedPath).data.publicUrl
      }

      const record = modal?.kind === 'tutor' ? modal.record : undefined
      const result = record
        ? await supabase.from('tutors').update({ ...draft, photo_url: photoUrl }).eq('id', record.id)
        : await supabase.from('tutors').insert({ ...draft, photo_url: photoUrl })
      if (result.error) {
        if (uploadedPath) {
          const { error: cleanupError } = await supabase.storage.from('tutor-photos').remove([uploadedPath])
          if (cleanupError) throw new Error(`${result.error.message}. File foto sementara juga gagal dibersihkan: ${cleanupError.message}`)
        }
        throw result.error
      }

      if (record?.photo_url && photoFile) {
        const oldPath = photoStoragePath(record.photo_url)
        if (oldPath) {
          const { error: cleanupError } = await supabase.storage.from('tutor-photos').remove([oldPath])
          if (cleanupError) cleanupWarning = `Data tutor tersimpan, tetapi foto lama belum dapat dihapus: ${cleanupError.message}`
        }
      }
      setNotice(cleanupWarning || (record ? 'Data tutor berhasil diperbarui.' : 'Tutor baru berhasil ditambahkan.'))
      setModal(null)
      await loadData()
    } catch (error) {
      console.error('Tutor save failed:', error)
      setModalError(error instanceof Error ? error.message : 'Data tutor gagal disimpan.')
    } finally {
      setSaving(false)
    }
  }

  const deleteTutor = async (tutor: Tutor) => {
    if (!supabase || !window.confirm(`Hapus profil ${tutor.full_name}?`)) return
    setDataError('')
    setNotice('')
    const { error } = await supabase.from('tutors').delete().eq('id', tutor.id)
    if (error) {
      setDataError(`Tutor gagal dihapus: ${error.message}`)
      return
    }
    const photoPath = photoStoragePath(tutor.photo_url)
    if (photoPath) {
      const { error: photoError } = await supabase.storage.from('tutor-photos').remove([photoPath])
      if (photoError) setNotice(`Tutor dihapus, tetapi fotonya belum dapat dihapus: ${photoError.message}`)
      else setNotice('Tutor berhasil dihapus.')
    } else if (tutor.photo_url) {
      setNotice('Tutor dihapus. Foto dari URL eksternal tidak dikelola di penyimpanan dashboard.')
    } else {
      setNotice('Tutor berhasil dihapus.')
    }
    await loadData()
  }

  const saveTryout = async (draft: Omit<Tryout, 'id'>) => {
    if (!supabase) return
    setSaving(true)
    setDataError('')
    try {
      const record = modal?.kind === 'tryout' ? modal.record : undefined
      const values = { ...draft, fee: Number(draft.fee) }
      const result = record
        ? await supabase.from('tryouts').update(values).eq('id', record.id)
        : await supabase.from('tryouts').insert(values)
      if (result.error) throw result.error
      setNotice(record ? 'Jadwal tryout berhasil diperbarui.' : 'Jadwal tryout berhasil ditambahkan.')
      setModal(null)
      await loadData()
    } catch (error) {
      setModalError(error instanceof Error ? error.message : 'Jadwal tryout gagal disimpan.')
    } finally {
      setSaving(false)
    }
  }

  const deleteTryout = async (tryout: Tryout) => {
    if (!supabase || !window.confirm(`Hapus jadwal "${tryout.title}"?`)) return
    const { error } = await supabase.from('tryouts').delete().eq('id', tryout.id)
    if (error) {
      setDataError(`Jadwal tryout gagal dihapus: ${error.message}`)
      return
    }
    setNotice('Jadwal tryout berhasil dihapus.')
    await loadData()
  }

    const deleteTryoutRegistration = async (registration: TryoutRegistration) => {
      if (!supabase || !window.confirm(`Hapus pendaftaran tryout "${registration.student_name}"?`)) return
      const { error } = await supabase.from('tryout_registrations').delete().eq('id', registration.id)
      if (error) {
        setDataError(`Pendaftaran tryout gagal dihapus: ${error.message}`)
        return
      }
      setNotice('Pendaftaran tryout berhasil dihapus.')
      await loadData()
    }

    const saveTryoutRegistration = async (draft: Omit<TryoutRegistration, 'id' | 'created_at' | 'tryout_title'>) => {
      if (!supabase) return
      setSaving(true)
      setDataError('')
      try {
        const record = modal?.kind === 'tryoutRegistration' ? modal.record : undefined
        const values = { ...draft }
        const result = record
          ? await supabase.from('tryout_registrations').update(values).eq('id', record.id)
          : await supabase.from('tryout_registrations').insert(values)
        if (result.error) throw result.error
        setNotice(record ? 'Pendaftaran tryout berhasil diperbarui.' : 'Pendaftaran tryout berhasil ditambahkan.')
        setModal(null)
        await loadData()
      } catch (error) {
        setModalError(error instanceof Error ? error.message : 'Pendaftaran tryout gagal disimpan.')
      } finally {
        setSaving(false)
      }
    }

  const savePackage = async (draft: Omit<LearningPackage, 'id'> & { tutor_ids?: string[] }) => {
    if (!supabase) return
    setSaving(true)
    setDataError('')
    try {
      const record = modal?.kind === 'package' ? modal.record : undefined
      const { error } = await supabase.rpc('save_package_with_features', {
        p_package_id: record?.id ?? null,
        p_name: draft.name,
        p_category: draft.category,
        p_price_monthly: Number(draft.price_monthly),
        p_price_semester: Number(draft.price_semester),
        p_is_popular: draft.is_popular,
        p_feature_ids: draft.feature_ids,
        p_tutor_ids: draft.tutor_ids ?? [],
      })
      if (error) throw error

      setNotice(record ? 'Paket belajar berhasil diperbarui.' : 'Paket belajar berhasil ditambahkan.')
      setModal(null)
      await loadData()
    } catch (error) {
      setModalError(packageFeatureErrorMessage(error, 'Paket belajar gagal disimpan.'))
    } finally {
      setSaving(false)
    }
  }

  const createLearningFeature = async (draft: Omit<LearningFeature, 'id'>) => {
    if (!supabase) throw new Error('Supabase belum terhubung.')
    const { data, error } = await supabase
      .from('learning_features')
      .insert({ name: draft.name.trim(), description: draft.description?.trim() || null })
      .select('id, name, description')
      .single()
    if (error) throw error
    if (!data) throw new Error('Fasilitas baru tidak dikembalikan oleh database.')
    setLearningFeatures((current) => [...current, data].sort((a, b) => a.name.localeCompare(b.name, 'id')))
    return data
  }

  const deletePackage = async (item: LearningPackage) => {
    if (!supabase || !window.confirm(`Hapus paket "${item.name}"?`)) return
    const { error } = await supabase.from('packages').delete().eq('id', item.id)
    if (error) {
      setDataError(`Paket gagal dihapus. Pendaftar yang masih memakai paket ini mungkin perlu dipindahkan dahulu. Detail: ${error.message}`)
      return
    }
    setNotice('Paket belajar berhasil dihapus.')
    await loadData()
  }

  const setActiveView = (nextView: View) => {
    setView(nextView)
    setSidebarOpen(false)
    setNotice('')
  }

  if (!authReady) {
    return <div className="rc-admin-state"><span className="admin-spinner" /> Memeriksa sesi admin...</div>
  }

  if (!configured) {
    return (
      <div className="rc-admin-state">
        <div className="admin-state-card">
          <span className="admin-state-icon"><CircleAlert size={24} /></span>
          <h1>Dashboard belum terhubung</h1>
          <p>Lengkapi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di <code>.env.local</code>, lalu jalankan ulang aplikasi.</p>
          <a className="admin-button admin-button-primary" href="/">Kembali ke website <ArrowLeft size={16} /></a>
        </div>
      </div>
    )
  }

  if (!session || !adminRoleReady) {
    return (
      <div className="rc-admin-login">
        <a className="admin-login-back" href="/"><ArrowLeft size={16} /> Kembali ke website</a>
        <form className="admin-login-card" onSubmit={handleSignIn}>
          <span className="admin-login-mark"><GraduationCap size={25} /></span>
          <span className="admin-eyebrow">RUANG CENDEKIA · ADMIN</span>
          <h1>Selamat datang kembali.</h1>
          <p>Masuk untuk mengelola pendaftaran dan data bimbingan.</p>
          <label>Email admin<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@ruangcendekia.id" required /></label>
          <label>Kata sandi<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan kata sandi" required /></label>
          {authError && <p className="admin-inline-error" role="alert">{authError}</p>}
          <button className="admin-button admin-button-primary admin-login-submit" type="submit" disabled={authBusy}>
            {authBusy ? 'Memeriksa...' : 'Masuk ke dashboard'} <ArrowUpRight size={16} />
          </button>
          <span className="admin-login-security"><ShieldCheck size={14} /> Akses khusus pengelola Ruang Cendekia</span>
        </form>
      </div>
    )
  }

  const statusTotal = metrics.pending + metrics.verified + metrics.rejected
  const statusRows: Array<{ status: RegistrationStatus; label: string; count: number }> = [
    { status: 'pending', label: 'Menunggu verifikasi', count: metrics.pending },
    { status: 'verified', label: 'Terverifikasi', count: metrics.verified },
    { status: 'rejected', label: 'Ditolak', count: metrics.rejected },
  ]
  const recentRegistrations = registrations.slice(0, 6)
  const activeTryouts = tryouts.filter((item) => item.status !== 'closed' && new Date(item.event_date).getTime() >= Date.now()).slice(0, 4)

  return (
    <div className="rc-admin">
      {sidebarOpen && <button className="admin-sidebar-scrim" aria-label="Tutup menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`admin-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <a className="admin-brand" href="/" aria-label="Ruang Cendekia, kembali ke website">
          <span className="admin-brand-mark"><GraduationCap size={23} /></span>
          <span>ruang<span>cendekia</span><small>ADMIN PORTAL</small></span>
        </a>
        <button className="admin-create-button" onClick={() => setActiveView('registrations')}>
          <Plus size={17} /> Buka pendaftaran
        </button>
        <nav className="admin-navigation" aria-label="Navigasi dashboard">
          <span className="admin-nav-caption">MENU UTAMA</span>
          {navigation.map(({ id, label, icon: Icon }) => (
            <button type="button" className={view === id ? 'active' : ''} onClick={() => setActiveView(id)} key={id}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {id === 'registrations' && metrics.pending > 0 && <b>{metrics.pending}</b>}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-help-card">
            <span className="admin-help-icon"><ShieldCheck size={17} /></span>
            <b>Butuh bantuan?</b>
            <small>Pastikan data pendaftaran diperiksa secara berkala.</small>
          </div>
          <a className="admin-back-link" href="/"><ArrowUpRight size={15} /> Lihat website</a>
          <button className="admin-signout" onClick={() => void signOut()}><LogOut size={16} /> Keluar</button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <button className="admin-mobile-menu" aria-label="Buka menu" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
            <div className="admin-breadcrumb"><span>Dashboard</span><span>/</span><b>{pageTitles[view]}</b></div>
          </div>
          <div className="admin-topbar-actions">
            <button className="admin-icon-button" aria-label="Muat ulang data" onClick={() => void loadData()} disabled={loading}><RefreshCw size={17} className={loading ? 'spinning' : ''} /></button>
            <button type="button" className="admin-icon-button admin-bell" onClick={() => { setStatusFilter('pending'); setActiveView('registrations') }} aria-label={metrics.pending ? `${metrics.pending} pendaftaran menunggu` : 'Tidak ada notifikasi'}>
              <Bell size={17} />{metrics.pending > 0 && <i />}
            </button>
            <span className="admin-topbar-divider" />
            <span className="admin-user-avatar">{session.user.email?.slice(0, 1).toUpperCase() ?? 'A'}</span>
            <span className="admin-user-email">{session.user.email}</span>
            <button className="admin-signout-mobile" aria-label="Keluar" onClick={() => void signOut()}><LogOut size={17} /></button>
          </div>
        </header>

        <main className="admin-content">
          <div className="admin-page-heading">
            <div>
              <span className="admin-eyebrow">{view === 'overview' ? 'PUSAT INFORMASI' : 'KELOLA DATA'}</span>
              <h1>{view === 'overview' ? 'Selamat datang di dashboard.' : pageTitles[view]}</h1>
              <p>{view === 'overview' ? 'Pantau pendaftaran dan kegiatan Ruang Cendekia hari ini.' : `Kelola ${pageTitles[view].toLowerCase()} Ruang Cendekia.`}</p>
            </div>
            {view !== 'overview' && view !== 'registrations' && view !== 'resources' && (
              <button
                className="admin-button admin-button-primary"
                onClick={() => setModal({ kind: view === 'tutors' ? 'tutor' : view === 'tryouts' ? 'tryout' : 'package' })}
              >
                <Plus size={16} /> Tambah {view === 'tutors' ? 'tutor' : view === 'tryouts' ? 'tryout' : 'paket'}
              </button>
            )}
          </div>

          {(dataError || notice) && (
            <div className={`admin-alert ${dataError ? 'is-error' : 'is-success'}`} role={dataError ? 'alert' : 'status'}>
              {dataError ? <CircleAlert size={17} /> : <CheckCircle2 size={17} />}
              <span>{dataError || notice}</span>
              <button aria-label="Tutup pesan" onClick={() => { setDataError(''); setNotice('') }}><X size={15} /></button>
            </div>
          )}

          {loading && !registrations.length && <div className="admin-loading"><span className="admin-spinner" /> Memuat data dashboard...</div>}

          {!loading && dataError && !registrations.length && (
            <div className="admin-empty admin-load-error">
              <CircleAlert size={22} />
              <b>Data belum dapat ditampilkan</b>
              <span>Pastikan tabel Supabase sesuai PRD dan kebijakan akses admin sudah aktif.</span>
              <button className="admin-button admin-button-outline" onClick={() => void loadData()}>Coba lagi <RefreshCw size={15} /></button>
            </div>
          )}

          {view === 'overview' && (
            <>
              <section className="admin-metrics" aria-label="Ringkasan metrik">
                <MetricCard label="Total pendaftar" value={metrics.registrations} note="Seluruh pendaftaran" icon={Users} tone="blue" />
                <MetricCard label="Menunggu verifikasi" value={metrics.pending} note="Perlu ditindaklanjuti" icon={Clock3} tone="amber" />
                <MetricCard label="Terverifikasi" value={metrics.verified} note="Siap bergabung belajar" icon={CheckCircle2} tone="green" />
                <MetricCard label="Agenda aktif" value={metrics.activeTryouts} note="Tryout terbuka / segera tutup" icon={CalendarDays} tone="violet" />
              </section>

              <div className="admin-overview-grid">
                <section className="admin-panel admin-recent-panel">
                  <PanelHeading title="Pendaftaran terbaru" subtitle="Pendaftar yang baru masuk ke sistem" action={<button className="admin-text-link" onClick={() => setActiveView('registrations')}>Lihat semua <ArrowUpRight size={14} /></button>} />
                  {recentRegistrations.length ? <RegistrationTable rows={recentRegistrations} onStatusChange={changeRegistrationStatus} onProof={openPaymentProof} proofLoadingId={proofLoadingId} compact /> : <EmptyState icon={Users} title="Belum ada pendaftar" description="Pendaftaran baru akan muncul di sini." />}
                </section>

                <section className="admin-panel admin-status-panel">
                  <PanelHeading title="Status pendaftaran" subtitle="Ringkasan verifikasi pembayaran" />
                  <div className="admin-status-total"><b>{metrics.registrations.toLocaleString('id-ID')}</b><span>pendaftar</span></div>
                  <div className="admin-status-bars">
                    {statusRows.map((item) => (
                      <div className="admin-status-row" key={item.status}>
                        <div><span className={`admin-status-dot dot-${item.status}`} /><span>{item.label}</span><b>{item.count}</b></div>
                        <div className="admin-progress-track"><i className={`progress-${item.status}`} style={{ width: `${statusTotal ? (item.count / statusTotal) * 100 : 0}%` }} /></div>
                      </div>
                    ))}
                  </div>
                  <button className="admin-button admin-button-soft admin-full-button" onClick={() => { setStatusFilter('pending'); setActiveView('registrations') }}>
                    Periksa pendaftar pending <ArrowUpRight size={15} />
                  </button>
                </section>

                <section className="admin-panel admin-agenda-panel">
                  <PanelHeading title="Agenda tryout" subtitle="Kegiatan yang akan datang" action={<button className="admin-text-link" onClick={() => setActiveView('tryouts')}>Kelola <ArrowUpRight size={14} /></button>} />
                  {activeTryouts.length ? (
                    <div className="admin-agenda-list">
                      {activeTryouts.map((item) => (
                        <article className="admin-agenda-item" key={item.id}>
                          <span className="admin-agenda-date"><b>{formatDate(item.event_date, { day: '2-digit' })}</b><small>{formatDate(item.event_date, { month: 'short' })}</small></span>
                          <span className="admin-agenda-info"><b>{item.title}</b><small>{item.location}</small></span>
                          <StatusBadge status={item.status} />
                        </article>
                      ))}
                    </div>
                  ) : <EmptyState icon={CalendarDays} title="Belum ada agenda aktif" description="Tambahkan jadwal tryout untuk mulai menampilkan agenda." />}
                </section>

                <section className="admin-panel admin-quick-panel">
                  <PanelHeading title="Akses cepat" subtitle="Kelola informasi penting" />
                  <div className="admin-quick-actions">
                    <button onClick={() => setModal({ kind: 'tutor' })}><span className="quick-icon quick-blue"><GraduationCap size={17} /></span><span><b>Tambah tutor</b><small>Profil dan bidang studi</small></span><ArrowUpRight size={15} /></button>
                    <button onClick={() => setModal({ kind: 'tryout' })}><span className="quick-icon quick-green"><CalendarDays size={17} /></span><span><b>Tambah tryout</b><small>Jadwal dan lokasi</small></span><ArrowUpRight size={15} /></button>
                    <button onClick={() => setActiveView('packages')}><span className="quick-icon quick-violet"><CreditCard size={17} /></span><span><b>Atur harga paket</b><small>Biaya bulanan & semester</small></span><ArrowUpRight size={15} /></button>
                  </div>
                </section>
              </div>
            </>
          )}

          {view === 'registrations' && (
            <section className="admin-panel admin-data-panel">
              <PanelHeading title="Daftar pendaftar" subtitle={`${filteredRegistrations.length} data ditampilkan (maksimal 300 terbaru)`} />
              <div className="admin-table-tools">
                <label className="admin-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, sekolah, nomor WhatsApp..." /></label>
                <label className="admin-select-wrap"><span className="sr-only">Filter status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'all' | RegistrationStatus)}><option value="all">Semua status</option><option value="pending">Menunggu</option><option value="verified">Terverifikasi</option><option value="rejected">Ditolak</option></select><ChevronDown size={14} /></label>
              </div>
              <RegistrationTable rows={filteredRegistrations} onStatusChange={changeRegistrationStatus} onProof={openPaymentProof} proofLoadingId={proofLoadingId} />
            </section>
          )}

                    {view === 'tryoutRegistrations' && (
                      <section className="admin-panel admin-data-panel">
                        <PanelHeading title="Pendaftaran Tryout" subtitle={`${tryoutRegistrations.length} pendaftar tryout`} />
                        <div className="admin-table-tools">
                          <label className="admin-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, sekolah, nomor WhatsApp..." /></label>
                          <label className="admin-select-wrap"><span className="sr-only">Filter status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'all' | RegistrationStatus)}><option value="all">Semua status</option><option value="pending">Menunggu</option><option value="verified">Terverifikasi</option><option value="rejected">Ditolak</option></select><ChevronDown size={14} /></label>
                        </div>
                        <div className="admin-table-scroll">
                          <table className="admin-table">
                            <thead>
                              <tr>
                                <th>Nama siswa</th>
                                <th>Sekolah</th>
                                <th>Jenjang</th>
                                <th>Tryout</th>
                                <th>WhatsApp</th>
                                <th>Status</th>
                                <th>Aksi</th>
                              </tr>
                            </thead>
                            <tbody>
                              {tryoutRegistrations.map((item) => (
                                <tr key={item.id}>
                                  <td><b>{item.student_name}</b></td>
                                  <td>{item.school_name}</td>
                                  <td>{item.grade_level}</td>
                                  <td>{item.tryout_title ?? 'Tryout tidak ditemukan'}</td>
                                  <td>{item.student_whatsapp}</td>
                                  <td><StatusBadge status={item.status} /></td>
                                  <td>
                                    <RowActions
                                      onEdit={() => setModal({ kind: 'tryoutRegistration', record: item })}
                                      onDelete={() => void deleteTryoutRegistration(item)}
                                    />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </section>
                    )}

          {view === 'tutors' && (
            <section className="admin-panel admin-data-panel">
              <PanelHeading title="Profil tutor" subtitle={`${tutors.length} tutor terdaftar`} action={<button className="admin-button admin-button-primary" onClick={() => setModal({ kind: 'tutor' })}><Plus size={15} /> Tambah tutor</button>} />
              {tutors.length ? (
                <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Nama tutor</th><th>Almamater</th><th>Bidang studi</th><th>Jenjang</th><th>Aksi</th></tr></thead><tbody>
                  {tutors.map((item) => <tr key={item.id}><td><div className="admin-person-cell">{item.photo_url ? <img src={item.photo_url} alt="" /> : <span className="admin-person-placeholder"><GraduationCap size={16} /></span>}<b>{item.full_name}</b></div></td><td>{item.university}</td><td>{item.subject}</td><td><span className="admin-level-tag">{item.level_category}</span></td><td><RowActions onEdit={() => setModal({ kind: 'tutor', record: item })} onDelete={() => void deleteTutor(item)} /></td></tr>)}
                </tbody></table></div>
              ) : <EmptyState icon={GraduationCap} title="Belum ada data tutor" description="Tambahkan nama, almamater, bidang studi, jenjang, dan foto tutor." action={<button className="admin-button admin-button-primary" onClick={() => setModal({ kind: 'tutor' })}><Plus size={15} /> Tambah tutor</button>} />}
            </section>
          )}

          {view === 'tryouts' && (
            <section className="admin-panel admin-data-panel">
              <PanelHeading title="Jadwal tryout" subtitle={`${tryouts.length} agenda tersimpan`} action={<button className="admin-button admin-button-primary" onClick={() => setModal({ kind: 'tryout' })}><Plus size={15} /> Tambah tryout</button>} />
              {tryouts.length ? (
                <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Agenda</th><th>Waktu</th><th>Lokasi</th><th>Biaya</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
                  {tryouts.map((item) => <tr key={item.id}><td><b>{item.title}</b>{item.result_url && <a className="admin-result-link" href={item.result_url} target="_blank" rel="noreferrer">Link hasil <ExternalLink size={12} /></a>}</td><td>{formatDate(item.event_date, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td>{item.location}</td><td>{money(item.fee)}</td><td><StatusBadge status={item.status} /></td><td><RowActions onEdit={() => setModal({ kind: 'tryout', record: item })} onDelete={() => void deleteTryout(item)} /></td></tr>)}
                </tbody></table></div>
              ) : <EmptyState icon={CalendarDays} title="Belum ada jadwal tryout" description="Tambahkan agenda tryout agar calon siswa dapat melihat informasi terbaru." action={<button className="admin-button admin-button-primary" onClick={() => setModal({ kind: 'tryout' })}><Plus size={15} /> Tambah tryout</button>} />}
            </section>
          )}

          {view === 'resources' && (
            <section className="admin-panel admin-data-panel">
              <PanelHeading title="Materi dan hasil belajar" subtitle="Tautan video, modul, dan hasil hanya terlihat oleh siswa terverifikasi." action={<button className="admin-button admin-button-primary" onClick={() => setModal({ kind: 'resource' })}><Plus size={15} /> Bagikan materi</button>} />
              {resources.length ? <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Judul materi</th><th>Paket</th><th>Jenis</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{resources.map((item) => <tr key={item.id}><td><b>{item.title}</b><small className="admin-cell-subtitle">{item.resource_url}</small></td><td>{packages.find((pkg) => pkg.id === item.package_id)?.name ?? 'Paket tidak ditemukan'}</td><td>{item.resource_type}</td><td>{item.is_published ? 'Diterbitkan' : 'Disembunyikan'}</td><td><RowActions onEdit={() => setModal({ kind: 'resource', record: item })} onDelete={() => void deleteResource(item)} /></td></tr>)}</tbody></table></div> : <EmptyState icon={Video} title="Belum ada materi" description="Bagikan tautan video, modul, atau hasil belajar untuk paket siswa." action={<button className="admin-button admin-button-primary" onClick={() => setModal({ kind: 'resource' })}><Plus size={15} /> Bagikan materi</button>} />}
            </section>
          )}

          {view === 'packages' && (
            <section className="admin-panel admin-data-panel">
              <PanelHeading title="Paket belajar & harga" subtitle={`${packages.length} paket belajar tersimpan`} action={<button className="admin-button admin-button-primary" onClick={() => setModal({ kind: 'package' })}><Plus size={15} /> Tambah paket</button>} />
              {packages.length ? (
                <div className="admin-package-grid">
                  {packages.map((item) => <article className="admin-package-card" key={item.id}>
                    <div className="admin-package-top"><span className="admin-package-icon"><BookOpen size={18} /></span>{item.is_popular && <span className="admin-popular-tag">POPULER</span>}</div>
                    <span className="admin-package-category">{item.category}</span><h3>{item.name}</h3>
                    <div className="admin-package-price"><b>{money(item.price_monthly)}</b><span>/bulan</span></div>
                    <div className="admin-package-price"><b>{money(item.price_semester)}</b><span>/semester</span></div>
                    <ul>{item.features.map((feature) => <li key={feature}><Check size={13} />{feature}</li>)}</ul>
                    <RowActions onEdit={() => setModal({ kind: 'package', record: item })} onDelete={() => void deletePackage(item)} />
                  </article>)}
                </div>
              ) : <EmptyState icon={BookOpen} title="Belum ada paket belajar" description="Tambahkan paket dan rincian harga yang akan ditampilkan." action={<button className="admin-button admin-button-primary" onClick={() => setModal({ kind: 'package' })}><Plus size={15} /> Tambah paket</button>} />}
            </section>
          )}
        </main>
      </div>

      {modal && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModal(null) }}>
          <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title">
            <div className="admin-modal-heading">
              <div><span className="admin-eyebrow">DATA MASTER</span><h2 id="admin-modal-title">{modal.record ? 'Edit' : 'Tambah'} {modal.kind === 'tutor' ? 'tutor' : modal.kind === 'tryout' ? 'tryout' : modal.kind === 'tryoutRegistration' ? 'pendaftaran tryout' : 'paket belajar'}</h2></div>
              <button className="admin-icon-button" aria-label="Tutup dialog" disabled={saving} onClick={() => setModal(null)}><X size={18} /></button>
            </div>
            {modalError && <p className="admin-inline-error" role="alert">{modalError}</p>}
            {modal.kind === 'tutor' && <TutorEditor key={modal.record?.id ?? 'new-tutor'} record={modal.record} saving={saving} onCancel={() => setModal(null)} onSave={saveTutor} />}
            {modal.kind === 'tryout' && <TryoutEditor key={modal.record?.id ?? 'new-tryout'} record={modal.record} saving={saving} onCancel={() => setModal(null)} onSave={saveTryout} />}
            {modal.kind === 'package' && <PackageEditor key={modal.record?.id ?? 'new-package'} record={modal.record} featureCatalog={learningFeatures} tutors={tutors} saving={saving} onCancel={() => setModal(null)} onCreateFeature={createLearningFeature} onSave={savePackage} />}
            {modal.kind === 'resource' && <ResourceEditor key={modal.record?.id ?? 'new-resource'} record={modal.record} packages={packages} saving={saving} onCancel={() => setModal(null)} onSave={saveResource} />}
                        {modal.kind === 'tryoutRegistration' && <TryoutRegistrationEditor key={modal.record?.id ?? 'new-tryout-reg'} record={modal.record} tryouts={tryouts} saving={saving} onCancel={() => setModal(null)} onSave={saveTryoutRegistration} />}
          </section>
        </div>
      )}

      {proofUrl && (
        <div className="admin-modal-backdrop proof-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setProofUrl('') }}>
          <section className="admin-proof-modal" role="dialog" aria-modal="true" aria-labelledby="proof-modal-title">
            <div className="admin-modal-heading">
              <div><span className="admin-eyebrow">PEMBAYARAN</span><h2 id="proof-modal-title">Bukti transfer</h2></div>
              <div className="admin-proof-actions"><button className="admin-icon-button" onClick={() => setProofZoomed((value) => !value)} aria-label={proofZoomed ? 'Perkecil bukti' : 'Perbesar bukti'}>{proofZoomed ? <Search size={17} /> : <ArrowUpRight size={17} />}</button><button className="admin-icon-button" onClick={() => void downloadPaymentProof()} disabled={proofDownloading} aria-label="Unduh bukti pembayaran">{proofDownloading ? <RefreshCw size={17} className="spinning" /> : <ArrowDownToLine size={17} />}</button><button className="admin-icon-button" onClick={() => { setProofUrl(''); setProofError('') }} aria-label="Tutup"><X size={17} /></button></div>
            </div>
            {proofError && <p className="admin-inline-error" role="alert">{proofError}</p>}
            <div className="admin-proof-image-wrap"><img className={proofZoomed ? 'is-zoomed' : ''} src={proofUrl} alt="Bukti pembayaran pendaftaran" /></div>
          </section>
        </div>
      )}
    </div>
  )
}

function MetricCard({ label, value, note, icon: Icon, tone }: { label: string; value: number; note: string; icon: LucideIcon; tone: string }) {
  return (
    <article className="admin-metric-card">
      <div className="admin-metric-top"><span>{label}</span><span className={`admin-metric-icon tone-${tone}`}><Icon size={18} /></span></div>
      <b className="admin-metric-value">{value.toLocaleString('id-ID')}</b>
      <span className="admin-metric-note"><i className={`metric-dot tone-${tone}`} />{note}</span>
    </article>
  )
}

function PanelHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return <div className="admin-panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div>{action}</div>
}

function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: ReactNode }) {
  return <div className="admin-empty"><span><Icon size={21} /></span><b>{title}</b><small>{description}</small>{action}</div>
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return <div className="admin-row-actions"><button aria-label="Edit data" onClick={onEdit}><Pencil size={14} /> Edit</button><button aria-label="Hapus data" className="delete-action" onClick={onDelete}><Trash2 size={14} /> Hapus</button></div>
}

function RegistrationTable({ rows, onStatusChange, onProof, proofLoadingId, compact = false }: {
  rows: Registration[]
  onStatusChange: (id: string, status: RegistrationStatus) => void
  onProof: (registration: Registration) => void
  proofLoadingId: string
  compact?: boolean
}) {
  if (!rows.length) return <EmptyState icon={Users} title="Tidak ada pendaftaran" description="Coba ubah filter atau pencarian." />
  return (
    <div className={`admin-table-scroll ${compact ? 'is-compact' : ''}`}>
      <table className="admin-table admin-registration-table">
        <thead><tr><th>Siswa</th><th>Program</th><th>WhatsApp orang tua</th><th>Pembayaran</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>
          {rows.map((item) => {
            const chatUrl = whatsappHref(item.parent_whatsapp || item.student_whatsapp, item.student_name)
            return (
              <tr key={item.id}>
                <td><div className="admin-student-cell"><span className="admin-student-avatar">{item.student_name.slice(0, 1).toUpperCase()}</span><span><b>{item.student_name}</b><small>{item.school_name} · {item.grade_level}</small></span></div></td>
                <td><span>{item.package_name || 'Paket belum dipilih'}</span><small className="admin-cell-subtitle">{item.branch_location}{item.preferred_session ? ` · ${item.preferred_session}` : ''}</small></td>
                <td>{item.parent_whatsapp || '—'}</td>
                <td>{item.payment_proof_url ? <button className="admin-proof-link" disabled={proofLoadingId === item.id} onClick={() => void onProof(item)}>{proofLoadingId === item.id ? 'Membuka...' : 'Lihat bukti'} <ArrowUpRight size={13} /></button> : <span className="admin-no-proof">{item.payment_method === 'cash' ? 'Tunai' : 'Belum ada bukti'}</span>}</td>
                <td><StatusBadge status={item.status} /></td>
                <td><div className="admin-registration-actions"><label className="sr-only" htmlFor={`status-${item.id}`}>Ubah status {item.student_name}</label><select id={`status-${item.id}`} value={item.status} onChange={(event) => onStatusChange(item.id, event.target.value as RegistrationStatus)}><option value="pending">Menunggu</option><option value="verified">Verifikasi</option><option value="rejected">Tolak</option></select>{chatUrl && <a className="admin-chat-link" href={chatUrl} target="_blank" rel="noreferrer" aria-label={`Chat WhatsApp ${item.student_name}`}><ArrowUpRight size={14} /></a>}</div></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function TutorEditor({ record, saving, onCancel, onSave }: {
  record?: Tutor
  saving: boolean
  onCancel: () => void
  onSave: (draft: Omit<Tutor, 'id'>, photoFile: File | null) => void
}) {
  const [fullName, setFullName] = useState(record?.full_name ?? '')
  const [university, setUniversity] = useState(record?.university ?? '')
  const [subject, setSubject] = useState(record?.subject ?? '')
  const [level, setLevel] = useState(record?.level_category ?? 'ALL')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState(record?.photo_url ?? '')
  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(record?.photo_url ?? '')
      return
    }
    const url = URL.createObjectURL(photoFile)
    setPhotoPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photoFile, record?.photo_url])
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSave({ full_name: fullName.trim(), university: university.trim(), subject: subject.trim(), level_category: level, photo_url: record?.photo_url ?? null }, photoFile)
  }
  return (
    <form className="admin-editor-form" onSubmit={submit}>
      <label>Nama lengkap<input value={fullName} onChange={(event) => setFullName(event.target.value)} required /></label>
      <label>Almamater / pendidikan<input value={university} onChange={(event) => setUniversity(event.target.value)} placeholder="Contoh: S1 Pendidikan Matematika" required /></label>
      <label>Bidang studi<input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Matematika & Fisika" required /></label>
      <label>Jenjang<select value={level} onChange={(event) => setLevel(event.target.value)}><option value="ALL">Semua jenjang</option><option value="SD">SD</option><option value="SMP">SMP</option><option value="SMA">SMA</option></select></label>
      <label className="admin-file-input">Foto tutor<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(event) => setPhotoFile(event.target.files?.[0] ?? null)} /><span>{photoFile?.name ?? (record?.photo_url ? 'Pilih foto baru untuk mengganti foto saat ini' : 'Pilih foto JPG, PNG, atau WebP (maks. 5 MB)')}</span></label>
      {photoPreview && <img className="admin-photo-preview" src={photoPreview} alt="Pratinjau foto tutor" />}
      <div className="admin-form-actions"><button type="button" className="admin-button admin-button-outline" onClick={onCancel} disabled={saving}>Batal</button><button className="admin-button admin-button-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan tutor'} <Check size={15} /></button></div>
    </form>
  )
}

function TryoutEditor({ record, saving, onCancel, onSave }: {
  record?: Tryout
  saving: boolean
  onCancel: () => void
  onSave: (draft: Omit<Tryout, 'id'>) => void
}) {
  const [title, setTitle] = useState(record?.title ?? '')
  const [eventDate, setEventDate] = useState(dateTimeInputValue(record?.event_date))
  const [location, setLocation] = useState(record?.location ?? '')
  const [fee, setFee] = useState(String(record?.fee ?? 0))
  const [resultUrl, setResultUrl] = useState(record?.result_url ?? '')
  const [status, setStatus] = useState<TryoutStatus>(record?.status ?? 'open')
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSave({ title: title.trim(), event_date: new Date(eventDate).toISOString(), location: location.trim(), fee: Number(fee), result_url: resultUrl.trim() || null, status })
  }
  return (
    <form className="admin-editor-form" onSubmit={submit}>
      <label>Nama agenda<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
      <div className="admin-form-row"><label>Tanggal dan waktu<input type="datetime-local" value={eventDate} onChange={(event) => setEventDate(event.target.value)} required /></label><label>Biaya (Rp)<input type="number" min="0" step="1000" value={fee} onChange={(event) => setFee(event.target.value)} required /></label></div>
      <label>Lokasi<input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Offline Cimahi / Online (Zoom)" required /></label>
      <label>Link pengumuman hasil <span className="admin-optional">(opsional)</span><input type="url" value={resultUrl} onChange={(event) => setResultUrl(event.target.value)} placeholder="https://" /></label>
      <label>Status<select value={status} onChange={(event) => setStatus(event.target.value as TryoutStatus)}><option value="open">Terbuka</option><option value="closing_soon">Kuota hampir habis</option><option value="closed">Ditutup</option></select></label>
      <div className="admin-form-actions"><button type="button" className="admin-button admin-button-outline" onClick={onCancel} disabled={saving}>Batal</button><button className="admin-button admin-button-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan jadwal'} <Check size={15} /></button></div>
    </form>
  )
}

function TryoutRegistrationEditor({ record, tryouts, saving, onCancel, onSave }: {
  record?: TryoutRegistration
  tryouts: Tryout[]
  saving: boolean
  onCancel: () => void
  onSave: (draft: Omit<TryoutRegistration, 'id' | 'created_at' | 'tryout_title'>) => void
}) {
  const [tryoutId, setTryoutId] = useState(record?.tryout_id ?? tryouts[0]?.id ?? '')
  const [studentName, setStudentName] = useState(record?.student_name ?? '')
  const [schoolName, setSchoolName] = useState(record?.school_name ?? '')
  const [gradeLevel, setGradeLevel] = useState(record?.grade_level ?? '')
  const [studentWhatsApp, setStudentWhatsApp] = useState(record?.student_whatsapp ?? '')
  const [parentWhatsApp, setParentWhatsApp] = useState(record?.parent_whatsapp ?? '')
  const [paymentMethod, setPaymentMethod] = useState(record?.payment_method ?? 'transfer')
  const [paymentProofUrl, setPaymentProofUrl] = useState(record?.payment_proof_url ?? '')
  const [status, setStatus] = useState<'pending' | 'verified' | 'rejected'>(record?.status ?? 'pending')
  const [adminNotes, setAdminNotes] = useState(record?.admin_notes ?? '')
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSave({
      tryout_id: tryoutId,
      student_name: studentName.trim(),
      school_name: schoolName.trim(),
      grade_level: gradeLevel.trim(),
      student_whatsapp: studentWhatsApp.trim(),
      parent_whatsapp: parentWhatsApp.trim(),
      payment_method: paymentMethod,
      payment_proof_url: paymentProofUrl.trim() || null,
      status,
      admin_notes: adminNotes.trim() || null,
    })
  }
  return (
    <form className="admin-editor-form" onSubmit={submit}>
      <label>Tryout<select value={tryoutId} onChange={(event) => setTryoutId(event.target.value)} required>{tryouts.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label>
      <label>Nama siswa<input value={studentName} onChange={(event) => setStudentName(event.target.value)} required /></label>
      <label>Sekolah<input value={schoolName} onChange={(event) => setSchoolName(event.target.value)} required /></label>
      <label>Jenjang<input value={gradeLevel} onChange={(event) => setGradeLevel(event.target.value)} placeholder="Contoh: SMA Kelas 12" required /></label>
      <div className="admin-form-row"><label>WhatsApp siswa<input type="tel" value={studentWhatsApp} onChange={(event) => setStudentWhatsApp(event.target.value)} placeholder="08xx-xxxx-xxxx" required /></label><label>WhatsApp orang tua<input type="tel" value={parentWhatsApp} onChange={(event) => setParentWhatsApp(event.target.value)} placeholder="08xx-xxxx-xxxx" required /></label></div>
      <label>Metode pembayaran<select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="transfer">Transfer Bank</option><option value="qris">QRIS</option><option value="cash">Tunai</option></select></label>
      <label>Link bukti pembayaran <span className="admin-optional">(opsional)</span><input type="url" value={paymentProofUrl} onChange={(event) => setPaymentProofUrl(event.target.value)} placeholder="https://" /></label>
      <label>Status<select value={status} onChange={(event) => setStatus(event.target.value as 'pending' | 'verified' | 'rejected')}>
        <option value="pending">Menunggu</option>
        <option value="verified">Terverifikasi</option>
        <option value="rejected">Ditolak</option>
      </select></label>
      <label>Catatan admin <span className="admin-optional">(opsional)</span><textarea value={adminNotes} onChange={(event) => setAdminNotes(event.target.value)} placeholder="Catatan internal..." rows={3} /></label>
      <div className="admin-form-actions"><button type="button" className="admin-button admin-button-outline" onClick={onCancel} disabled={saving}>Batal</button><button className="admin-button admin-button-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan pendaftaran'} <Check size={15} /></button></div>
    </form>
  )
}

function ResourceEditor({ record, packages, saving, onCancel, onSave }: {
  record?: LearningResource
  packages: LearningPackage[]
  saving: boolean
  onCancel: () => void
  onSave: (draft: Omit<LearningResource, 'id'>) => void
}) {
  const [packageId, setPackageId] = useState(record?.package_id ?? packages[0]?.id ?? '')
  const [title, setTitle] = useState(record?.title ?? '')
  const [description, setDescription] = useState(record?.description ?? '')
  const [resourceType, setResourceType] = useState<LearningResource['resource_type']>(record?.resource_type ?? 'video')
  const [url, setUrl] = useState(record?.resource_url ?? '')
  const [published, setPublished] = useState(record?.is_published ?? true)
  return <form className="admin-editor-form" onSubmit={(event) => { event.preventDefault(); onSave({ package_id: packageId, title: title.trim(), description: description.trim() || null, resource_type: resourceType, resource_url: url.trim(), is_published: published }) }}>
    <label>Paket siswa<select value={packageId} onChange={(event) => setPackageId(event.target.value)} required>{packages.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
    <label>Judul materi<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
    <label>Jenis materi<select value={resourceType} onChange={(event) => setResourceType(event.target.value as LearningResource['resource_type'])}><option value="video">Video pembelajaran</option><option value="module">Modul belajar</option><option value="result">Hasil / nilai</option><option value="link">Tautan lain</option></select></label>
    <label>URL materi<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://..." required /></label>
    <label>Catatan<textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
    <label className="admin-checkbox-label"><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> Tampilkan kepada siswa terverifikasi</label>
    <div className="admin-form-actions"><button type="button" className="admin-button admin-button-outline" onClick={onCancel} disabled={saving}>Batal</button><button className="admin-button admin-button-primary" disabled={saving || !packages.length}>{saving ? 'Menyimpan...' : 'Simpan materi'} <Check size={15} /></button></div>
  </form>
}

function PackageEditor({ record, featureCatalog, tutors, saving, onCancel, onCreateFeature, onSave }: {
  record?: LearningPackage
  featureCatalog: LearningFeature[]
  tutors: Tutor[]
  saving: boolean
  onCancel: () => void
  onCreateFeature: (draft: Omit<LearningFeature, 'id'>) => Promise<LearningFeature>
  onSave: (draft: Omit<LearningPackage, 'id'> & { tutor_ids?: string[] }) => void
}) {
  const [name, setName] = useState(record?.name ?? '')
  const [category, setCategory] = useState(record?.category ?? 'reguler')
  const [monthly, setMonthly] = useState(String(record?.price_monthly ?? 0))
  const [semester, setSemester] = useState(String(record?.price_semester ?? 0))
  const [selectedFeatureIds, setSelectedFeatureIds] = useState<string[]>(record?.feature_ids ?? [])
  const [selectedTutorIds, setSelectedTutorIds] = useState<string[]>(record?.tutor_ids ?? [])
  const [newFeatureName, setNewFeatureName] = useState('')
  const [newFeatureDescription, setNewFeatureDescription] = useState('')
  const [featureError, setFeatureError] = useState('')
  const [creatingFeature, setCreatingFeature] = useState(false)
  const [popular, setPopular] = useState(record?.is_popular ?? false)
  const addFeature = async () => {
    if (!newFeatureName.trim()) {
      setFeatureError('Nama fasilitas wajib diisi.')
      return
    }
    setCreatingFeature(true)
    setFeatureError('')
    try {
      const feature = await onCreateFeature({
        name: newFeatureName.trim(),
        description: newFeatureDescription.trim() || null,
      })
      setSelectedFeatureIds((current) => [...new Set([...current, feature.id])])
      setNewFeatureName('')
      setNewFeatureDescription('')
    } catch (error) {
      setFeatureError(packageFeatureErrorMessage(error, 'Fasilitas gagal ditambahkan ke katalog.'))
    } finally {
      setCreatingFeature(false)
    }
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedFeatureIds.length) {
      setFeatureError('Pilih minimal satu fasilitas untuk paket ini.')
      return
    }
    onSave({
      name: name.trim(),
      category,
      price_monthly: Number(monthly),
      price_semester: Number(semester),
      features: selectedFeatureIds.flatMap((id) => {
        const feature = featureCatalog.find((item) => item.id === id)
        return feature ? [feature.name] : []
      }),
      feature_ids: selectedFeatureIds,
            tutor_ids: selectedTutorIds,
      is_popular: popular,
    })
  }
  return (
    <form className="admin-editor-form" onSubmit={submit}>
      <label>Nama paket<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
      <label>Kategori<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="reguler">Reguler</option><option value="utbk">UTBK / SNBT</option><option value="private">Private</option></select></label>
      <div className="admin-form-row"><label>Harga bulanan (Rp)<input type="number" min="0" value={monthly} onChange={(event) => setMonthly(event.target.value)} required /></label><label>Harga semesteran (Rp)<input type="number" min="0" value={semester} onChange={(event) => setSemester(event.target.value)} required /></label></div>
      <div className="admin-feature-section">
        <div className="admin-feature-heading"><span><b>Fasilitas paket</b><small>Pilih fasilitas yang tersimpan di katalog. Pilihan ini juga digunakan paket lain.</small></span><span>{selectedFeatureIds.length} dipilih</span></div>
        {featureCatalog.length ? <div className="admin-feature-list">{featureCatalog.map((feature) => <label className="admin-feature-option" key={feature.id}>
          <input type="checkbox" checked={selectedFeatureIds.includes(feature.id)} onChange={(event) => {
            setFeatureError('')
            setSelectedFeatureIds((current) => event.target.checked
              ? [...current, feature.id]
              : current.filter((id) => id !== feature.id))
          }} />
          <span><b>{feature.name}</b>{feature.description && <small>{feature.description}</small>}</span>
        </label>)}</div> : <p className="admin-feature-empty">Belum ada fasilitas di katalog. Tambahkan fasilitas di bawah.</p>}
        <div className="admin-feature-create"><b>Tambah fasilitas baru</b><div className="admin-feature-create-fields"><input aria-label="Nama fasilitas baru" value={newFeatureName} onChange={(event) => setNewFeatureName(event.target.value)} placeholder="Contoh: Konsultasi dengan tutor" /><input aria-label="Deskripsi fasilitas baru" value={newFeatureDescription} onChange={(event) => setNewFeatureDescription(event.target.value)} placeholder="Deskripsi singkat (opsional)" /><button type="button" className="admin-button admin-button-outline" onClick={() => void addFeature()} disabled={creatingFeature || saving}>{creatingFeature ? 'Menambahkan...' : 'Tambah ke katalog'} <Plus size={14} /></button></div></div>
        {featureError && <p className="admin-inline-error" role="alert">{featureError}</p>}
      </div>
            <div className="admin-feature-section">
              <div className="admin-feature-heading"><span><b>Tutor paket</b><small>Pilih tutor yang mengajar di paket ini.</small></span><span>{selectedTutorIds.length} dipilih</span></div>
              {tutors.length ? <div className="admin-feature-list">{tutors.map((tutor) => <label className="admin-feature-option" key={tutor.id}>
                <input type="checkbox" checked={selectedTutorIds.includes(tutor.id)} onChange={(event) => {
                  setSelectedTutorIds((current) => event.target.checked
                    ? [...current, tutor.id]
                    : current.filter((id) => id !== tutor.id))
                }} />
                <span><b>{tutor.full_name}</b><small>{tutor.subject} · {tutor.level_category}</small></span>
              </label>)}</div> : <p className="admin-feature-empty">Belum ada tutor. Tambahkan tutor di menu Tutor.</p>}
            </div>
      <label className="admin-checkbox-label"><input type="checkbox" checked={popular} onChange={(event) => setPopular(event.target.checked)} /> Tandai sebagai paket populer</label>
      <div className="admin-form-actions"><button type="button" className="admin-button admin-button-outline" onClick={onCancel} disabled={saving || creatingFeature}>Batal</button><button className="admin-button admin-button-primary" disabled={saving || creatingFeature}>{saving ? 'Menyimpan...' : 'Simpan paket'} <Check size={15} /></button></div>
    </form>
  )
}

export default AdminDashboard
