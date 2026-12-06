import { useState } from 'react'
import { ArrowRight, GraduationCap, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { Badge } from '@/components/ui/badge'

export type TutorLevel = 'SD' | 'SMP' | 'SMA'

export type TeamMember = {
  id?: string
  name: string
  subject: string
  university?: string
  levels: TutorLevel[]
  image: string
  shape: 'petal' | 'arch' | 'oval' | 'scallop'
}

const levels: Array<'Semua' | TutorLevel> = ['Semua', 'SD', 'SMP', 'SMA']

type TeamProps = {
  tutors: TeamMember[]
  loading?: boolean
  error?: string
}

const Team01 = ({ tutors, loading = false, error = '' }: TeamProps) => {
  const [selectedLevel, setSelectedLevel] = useState<'Semua' | TutorLevel>('Semua')
  const filteredTutors = tutors.filter(
    (tutor) => selectedLevel === 'Semua' || tutor.levels.includes(selectedLevel),
  )

  return (
    <section className="section section-tutors" id="tutor">
      <svg className="tutor-shape-defs" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id="tutor-petal" clipPathUnits="objectBoundingBox">
            <path d="M.2 0C.1 0 .04.08.04.18v.24C.04.47 0 .48 0 .5s.04.03.04.08v.24c0 .1.06.18.16.18h.6c.1 0 .16-.08.16-.18V.58c0-.05.04-.06.04-.08s-.04-.03-.04-.08V.18C.96.08.9 0 .8 0Z" />
          </clipPath>
          <clipPath id="tutor-arch" clipPathUnits="objectBoundingBox">
            <path d="M.5 0C.22 0 0 .18 0 .44v.48c0 .05.03.08.08.08h.84c.05 0 .08-.03.08-.08V.44C1 .18.78 0 .5 0Z" />
          </clipPath>
          <clipPath id="tutor-oval" clipPathUnits="objectBoundingBox">
            <ellipse cx=".5" cy=".5" rx=".5" ry=".5" />
          </clipPath>
          <clipPath id="tutor-scallop" clipPathUnits="objectBoundingBox">
            <path d="M.18 0C.08 0 0 .08 0 .18v.22c0 .06.06.08.06.1S0 .44 0 .5v.32c0 .1.08.18.18.18h.64c.1 0 .18-.08.18-.18V.5c0-.06-.06-.08-.06-.1S1 .36 1 .3V.18C1 .08.92 0 .82 0Z" />
          </clipPath>
        </defs>
      </svg>
      <div className="container">
        <motion.div
          initial={{ y: -30, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, ease: [0.21, 0.47, 0.32, 0.98] }}
          className="section-heading centered team-heading"
        >
          <Badge variant="outline" className="gap-2 px-3 py-1 text-sm">
            <Users size={14} />
            TUTOR PILIHAN
          </Badge>
          <h2>
            Belajar bareng yang
            <br />
            <span>bikin nyaman.</span>
          </h2>
          <p>Kenali para tutor yang siap menemani proses belajarmu dengan cara yang menyenangkan.</p>
          <div className="filter-row" role="group" aria-label="Filter jenjang tutor">
            {levels.map((level) => (
              <button
                type="button"
                className={selectedLevel === level ? 'active' : ''}
                aria-pressed={selectedLevel === level}
                onClick={() => setSelectedLevel(level)}
                key={level}
              >
                {level}
              </button>
            ))}
          </div>
        </motion.div>

        {loading ? <div className="tutor-note"><span className="tutor-note-icon"><GraduationCap size={19} /></span><span><b>Memuat profil tutor...</b><small>Data terbaru sedang diambil.</small></span></div>
          : error ? <div className="tutor-note" role="alert"><span className="tutor-note-icon"><GraduationCap size={19} /></span><span><b>Profil tutor belum dapat dimuat.</b><small>{error}</small></span><a href="#kontak">Hubungi kami <ArrowRight size={15} /></a></div>
          : filteredTutors.length ? <div className="tutor-grid">
          {filteredTutors.map((tutor, index) => (
            <motion.article
              key={tutor.id ?? tutor.name}
              initial={{ y: 40, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.65,
                delay: index * 0.1,
                ease: [0.21, 0.47, 0.32, 0.98],
              }}
              className="tutor-card group"
            >
              <div className={`tutor-image shape-${tutor.shape}`}>
                <img
                  src={tutor.image}
                  alt={tutor.name}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="tutor-info">
                <h3>{tutor.name}</h3>
                <div className="tutor-subject">{tutor.subject}</div>
                {tutor.university && <div className="tutor-university">{tutor.university}</div>}
                <div className="tutor-levels">
                  {tutor.levels.map((level) => (
                    <span key={level}>{level}</span>
                  ))}
                </div>
              </div>
            </motion.article>
          ))}
        </div> : <div className="tutor-note">
          <span className="tutor-note-icon"><GraduationCap size={19} /></span>
          <span>
            <b>Profil tutor sedang disiapkan.</b>
            <small>Silakan hubungi tim kami untuk informasi pengajar.</small>
          </span>
          <a href="#kontak">Tanya tentang tutor <ArrowRight size={15} /></a>
        </div>}
      </div>
    </section>
  )
}

export default Team01
