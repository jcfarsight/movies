import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  CalendarDays,
  ChevronRight,
  Film,
  Image as ImageIcon,
  MessageSquareText,
  MoonStar,
  Sparkles,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

type SeverityLevel = 'none' | 'mild' | 'moderate' | 'severe'

type SeverityScoreEntry = {
  severityLevel: SeverityLevel
  voteCount?: number
}

type Movie = {
  title: string
  mediaSource: string
  imageHref: string
  uploadedAt: string
  sexualContentSeverityScore?: SeverityScoreEntry[]
  sexualContentReviews?: string[]
  id?: string
}

const severityOrder: SeverityLevel[] = ['none', 'mild', 'moderate', 'severe']

const severityLabels: Record<SeverityLevel, string> = {
  none: 'None',
  mild: 'Mild',
  moderate: 'Moderate',
  severe: 'Severe',
}

const severityClasses: Record<SeverityLevel, string> = {
  none: 'bg-emerald-400/90 text-emerald-950',
  mild: 'bg-cyan-300/90 text-slate-950',
  moderate: 'bg-amber-300/90 text-slate-950',
  severe: 'bg-rose-400/90 text-rose-950',
}

const movieSourceLabels: Record<string, string> = {
  tvnz: 'TVNZ',
  threenow: 'ThreeNow',
}

const movieSourceStyles: Record<string, string> = {
  tvnz: 'border-cyan-400/40 bg-cyan-400/10 text-cyan-100',
  threenow: 'border-fuchsia-400/40 bg-fuchsia-400/10 text-fuchsia-100',
}

const movieFeedUrl = `https://movie-exporter-output.s3.us-west-2.amazonaws.com/movies.json?t=${Date.now()}`

function App() {
  const [movies, setMovies] = useState<Movie[]>([])
  const [selectedMovieKey, setSelectedMovieKey] = useState<string | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadMovies() {
      try {
        setStatus('loading')

        const response = await fetch(movieFeedUrl, { signal: controller.signal })

        if (!response.ok) {
          throw new Error(`Failed to load movies: ${response.status}`)
        }

        const data = (await response.json()) as Movie[]

        if (!Array.isArray(data)) {
          throw new Error('Movie feed is not an array.')
        }

        setMovies(data)
        setStatus('ready')
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }

        setErrorMessage(error instanceof Error ? error.message : 'Unexpected error')
        setStatus('error')
      }
    }

    void loadMovies()

    return () => controller.abort()
  }, [])

  const sortedMovies = useMemo(() => {
    return [...movies].sort((left, right) => {
      return new Date(right.uploadedAt).getTime() - new Date(left.uploadedAt).getTime()
    })
  }, [movies])

  const selectedMovie = sortedMovies.find((movie) => movieKey(movie) === selectedMovieKey) ?? null

  return (
    <div className="relative min-h-screen overflow-hidden text-slate-100">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.18),transparent_30%),radial-gradient(circle_at_80%_20%,rgba(168,85,247,0.14),transparent_24%),linear-gradient(180deg,#050816_0%,#08111f_45%,#03050c_100%)]" />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {status === 'loading' ? (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Card key={index} className="animate-pulse border-white/10 bg-white/5">
                <div className="aspect-[16/10] rounded-t-[calc(theme(borderRadius.2xl)-1px)] bg-white/8" />
                <CardContent className="space-y-3 p-5">
                  <div className="h-5 w-3/4 rounded bg-white/10" />
                  <div className="h-4 w-1/2 rounded bg-white/10" />
                  <div className="h-12 rounded-2xl bg-white/10" />
                </CardContent>
              </Card>
            ))}
          </section>
        ) : status === 'error' ? (
          <Card className="border-rose-400/30 bg-rose-500/10 text-rose-50">
            <CardHeader>
              <CardTitle>Could not load the movie feed</CardTitle>
              <CardDescription className="text-rose-100/80">{errorMessage}</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {sortedMovies.map((movie) => {
              const key = movieKey(movie)

              return (
                <MovieCard key={key} movie={movie} onOpen={() => setSelectedMovieKey(key)} />
              )
            })}
          </section>
        )}
      </main>

      <Dialog
        open={selectedMovie !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedMovieKey(null)
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto border-white/10 bg-slate-950 text-white shadow-2xl shadow-black/50">
          {selectedMovie ? (
              <div className="grid gap-6 md:grid-cols-[0.95fr_1.05fr] md:items-start">
                <div className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                <img
                  src={selectedMovie.imageHref}
                  alt={selectedMovie.title}
                    className="block h-auto w-full rounded-2xl bg-black/40 object-contain"
                />
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      className={cn(
                        'border',
                        movieSourceStyles[selectedMovie.mediaSource] ??
                          'border-white/10 bg-white/10 text-white',
                      )}
                    >
                      {movieSourceLabels[selectedMovie.mediaSource] ?? selectedMovie.mediaSource}
                    </Badge>
                    <Badge variant="outline" className="border-white/15 text-slate-200">
                      {formatDate(selectedMovie.uploadedAt)}
                    </Badge>
                  </div>
                  <DialogTitle className="text-3xl">{selectedMovie.title}</DialogTitle>
                  <DialogDescription className="text-slate-300">
                    Reviews and severity breakdown for the selected title.
                  </DialogDescription>
                </div>
              </div>

              <div className="min-h-0 space-y-5 pr-1 md:max-h-[calc(90vh-3rem)] md:overflow-y-auto">
                <section className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold">Severity Score</h3>
                    <span className="text-sm text-slate-300">
                        {formatSeveritySummary(selectedMovie.sexualContentSeverityScore ?? [])}
                    </span>
                  </div>
                    <SeverityBar scores={selectedMovie.sexualContentSeverityScore ?? []} />
                </section>

                <section className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <h3 className="text-lg font-semibold">Reviews</h3>
                  {(selectedMovie.sexualContentReviews ?? []).length > 0 ? (
                    <ul className="space-y-3">
                      {(selectedMovie.sexualContentReviews ?? []).map((review, index) => (
                        <li
                          key={`${selectedMovie.id ?? selectedMovie.title}-review-${index}`}
                          className="rounded-xl border border-white/10 bg-slate-950/50 p-4 text-sm leading-6 text-slate-200"
                        >
                          {review}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm leading-6 text-slate-300">
                      No reviews were included for this title.
                    </p>
                  )}
                </section>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function MovieCard({ movie, onOpen }: { movie: Movie; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
    >
      <Card className="h-full overflow-hidden border-white/10 bg-white/5 transition-transform duration-300 group-hover:-translate-y-1 group-hover:border-cyan-300/30 group-hover:bg-white/8">
        <div className="relative flex justify-center overflow-hidden bg-black/40 p-2">
          <img
            src={movie.imageHref}
            alt={movie.title}
            className="block rounded-t-[1.5rem] h-auto w-full max-h-72 object-contain transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/10 to-transparent" />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <Badge
              className={cn(
                'border',
                movieSourceStyles[movie.mediaSource] ?? 'border-white/10 bg-white/10 text-white',
              )}
            >
              {movieSourceLabels[movie.mediaSource] ?? movie.mediaSource}
            </Badge>
          </div>
        </div>

        <CardHeader className="space-y-2 pb-3">
          <CardTitle className="line-clamp-2 text-xl leading-snug text-white">{movie.title}</CardTitle>
          <CardDescription className="flex items-center justify-between gap-3 text-slate-300">
            <span className="truncate">Uploaded {formatDate(movie.uploadedAt)}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-cyan-300 transition-transform duration-300 group-hover:translate-x-0.5" />
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pb-5">
          <SeverityBar scores={movie.sexualContentSeverityScore ?? []} compact />
          <div className="flex items-center justify-between text-sm text-slate-400">
            <span>{(movie.sexualContentReviews ?? []).length} reviews</span>
          </div>
        </CardContent>
      </Card>
    </button>
  )
}

function SeverityBar({ scores, compact = false }: { scores: SeverityScoreEntry[]; compact?: boolean }) {
  const totalVotes = scores.reduce((total, entry) => total + (entry.voteCount ?? 0), 0)

  return (
    <div className={cn('space-y-2', compact && 'space-y-1.5')}>
      <div className={cn('flex h-3 overflow-hidden rounded-full border border-white/10 bg-black/30', compact && 'h-2.5')}>
        {severityOrder.map((level) => {
          const votes = scores.find((entry) => entry.severityLevel === level)?.voteCount ?? 0
          const width = totalVotes > 0 ? `${(votes / totalVotes) * 100}%` : '25%'

          return (
            <div
              key={level}
              title={`${severityLabels[level]}: ${votes} votes`}
              className={cn('h-full transition-all duration-300', severityClasses[level])}
              style={{ width }}
            />
          )
        })}
      </div>
      <div className="flex flex-wrap gap-2 text-xs text-slate-300">
        {severityOrder.map((level) => {
          const votes = scores.find((entry) => entry.severityLevel === level)?.voteCount ?? 0
          return (
            <span
              key={level}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/20 px-2.5 py-1"
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  level === 'none' && 'bg-emerald-300',
                  level === 'mild' && 'bg-cyan-300',
                  level === 'moderate' && 'bg-amber-300',
                  level === 'severe' && 'bg-rose-300',
                )}
              />
              {severityLabels[level]} {votes}
            </span>
          )
        })}
      </div>
    </div>
  )
}

function selectedSeverityLabel(scores: SeverityScoreEntry[]) {
  const top = scores.reduce<SeverityScoreEntry | null>((current, candidate) => {
    const currentVotes = current?.voteCount ?? -1
    const candidateVotes = candidate.voteCount ?? -1
    return candidateVotes > currentVotes ? candidate : current
  }, null)

  if (!top || (top.voteCount ?? 0) <= 0) {
    return 'Unrated'
  }

  return `${severityLabels[top.severityLevel]} / ${top.voteCount} votes`
}

function formatSeveritySummary(scores: SeverityScoreEntry[]) {
  const totalVotes = scores.reduce((total, entry) => total + (entry.voteCount ?? 0), 0)

  if (totalVotes === 0) {
    return 'No votes'
  }

  const weighted = scores.reduce((total, entry) => {
    const index = severityOrder.indexOf(entry.severityLevel)
    return total + index * (entry.voteCount ?? 0)
  }, 0)

  const average = weighted / totalVotes

  if (average >= 2.4) {
    return 'Heavy severity mix'
  }

  if (average >= 1.4) {
    return 'Moderate severity mix'
  }

  return 'Light severity mix'
}

function scoreVotes(scores: SeverityScoreEntry[] = [], level: SeverityLevel) {
  return scores.find((entry) => entry.severityLevel === level)?.voteCount ?? 0
}

function formatDate(value: string) {
  const date = new Date(value)

  return new Intl.DateTimeFormat('en-NZ', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function movieKey(movie: Movie) {
  return movie.id ?? `${movie.title}-${movie.uploadedAt}`
}

function InfoChip({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <div className="mb-2 flex items-center gap-2 text-cyan-300">
        {icon}
        <span className="text-xs uppercase tracking-[0.24em] text-slate-400">{label}</span>
      </div>
      <div className="text-sm font-medium text-white">{value}</div>
    </div>
  )
}

export default App
