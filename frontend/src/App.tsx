import { useState, useRef } from 'react'
import './App.css'

type IssueSeverity = 'error' | 'warning' | 'suggestion'
type IssueCategory = 'readability' | 'structure' | 'maintainability'

interface ReviewIssue {
  line?: number
  severity: IssueSeverity
  category: IssueCategory
  message: string
  suggestion?: string
}

interface CategoryReview {
  score: number
  summary: string
  issues: ReviewIssue[]
}

interface ReviewResult {
  overallScore: number
  summary: string
  readability: CategoryReview
  structure: CategoryReview
  maintainability: CategoryReview
  positives: string[]
  reviewedAt: string
}

const LANGUAGES = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'C#',
  'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'Scala',
  'HTML', 'CSS', 'SQL', 'Bash', 'Other',
]

const SEVERITY_LABELS: Record<IssueSeverity, string> = {
  error: 'Error',
  warning: 'Warning',
  suggestion: 'Suggestion',
}

const PLACEHOLDER_CODE = `// Paste your code here for AI review
// The assistant will analyze it for:
//  • Readability – naming, clarity, comments
//  • Structure   – decomposition, separation of concerns
//  • Maintainability – complexity, duplication, SOLID

function example(d) {
  var result = []
  for (var i = 0; i < d.length; i++) {
    if (d[i] > 0) {
      result.push(d[i] * 2)
    }
  }
  return result
}`

function scoreColor(score: number): string {
  if (score >= 8) return 'var(--score-great)'
  if (score >= 6) return 'var(--score-good)'
  if (score >= 4) return 'var(--score-fair)'
  return 'var(--score-poor)'
}

function scoreLabel(score: number): string {
  if (score >= 8) return 'Great'
  if (score >= 6) return 'Good'
  if (score >= 4) return 'Fair'
  return 'Poor'
}

interface ScoreCircleProps {
  score: number
  size?: number
  label?: string
}

function ScoreCircle({ score, size = 100, label }: ScoreCircleProps) {
  const radius = (size - 12) / 2
  const circumference = 2 * Math.PI * radius
  const filled = circumference * (score / 10)
  const color = scoreColor(score)

  return (
    <div className="score-circle-wrapper" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-raised)"
          strokeWidth={6}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={6}
          strokeDasharray={`${filled} ${circumference}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray 0.8s ease' }}
        />
      </svg>
      <div className="score-circle-inner">
        <span className="score-number" style={{ color }}>{score.toFixed(1)}</span>
        {label && <span className="score-label">{label}</span>}
      </div>
    </div>
  )
}

interface CategoryCardProps {
  title: string
  icon: string
  data: CategoryReview
  expanded: boolean
  onToggle: () => void
}

function CategoryCard({ title, icon, data, expanded, onToggle }: CategoryCardProps) {
  const color = scoreColor(data.score)
  const errorCount = data.issues.filter(i => i.severity === 'error').length
  const warningCount = data.issues.filter(i => i.severity === 'warning').length
  const suggestionCount = data.issues.filter(i => i.severity === 'suggestion').length

  return (
    <div className="category-card">
      <button className="category-header" onClick={onToggle}>
        <div className="category-title-group">
          <span className="category-icon">{icon}</span>
          <div>
            <div className="category-title">{title}</div>
            <div className="category-summary-text">{data.summary}</div>
          </div>
        </div>
        <div className="category-right">
          <div className="category-badges">
            {errorCount > 0 && <span className="badge badge-error">{errorCount}</span>}
            {warningCount > 0 && <span className="badge badge-warning">{warningCount}</span>}
            {suggestionCount > 0 && <span className="badge badge-suggestion">{suggestionCount}</span>}
          </div>
          <div className="category-score" style={{ color }}>{data.score.toFixed(1)}</div>
          <span className={`chevron ${expanded ? 'open' : ''}`}>›</span>
        </div>
      </button>

      {expanded && data.issues.length > 0 && (
        <div className="issues-list">
          {data.issues.map((issue, idx) => (
            <div key={idx} className={`issue-item issue-${issue.severity}`}>
              <div className="issue-header">
                <span className={`severity-pill severity-${issue.severity}`}>
                  {SEVERITY_LABELS[issue.severity]}
                </span>
                {issue.line && (
                  <span className="issue-line">Line {issue.line}</span>
                )}
              </div>
              <p className="issue-message">{issue.message}</p>
              {issue.suggestion && (
                <p className="issue-suggestion">
                  <span className="suggestion-icon">→</span>
                  {issue.suggestion}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {expanded && data.issues.length === 0 && (
        <div className="no-issues">No issues found in this category</div>
      )}
    </div>
  )
}

export default function App() {
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('JavaScript')
  const [filename, setFilename] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ReviewResult | null>(null)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    readability: true,
    structure: true,
    maintainability: true,
  })
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function toggleSection(key: string) {
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }))
  }

  async function handleReview() {
    const trimmed = code.trim()
    if (!trimmed) {
      setError('Please paste some code to review.')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed, language, filename: filename || undefined }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Review failed. Please try again.')
        return
      }

      setResult(data as ReviewResult)
    } catch {
      setError('Could not connect to the review server. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Tab') {
      e.preventDefault()
      const el = textareaRef.current
      if (!el) return
      const start = el.selectionStart
      const end = el.selectionEnd
      const newValue = code.substring(0, start) + '  ' + code.substring(end)
      setCode(newValue)
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2
      })
    }
  }

  const totalIssues = result
    ? result.readability.issues.length +
      result.structure.issues.length +
      result.maintainability.issues.length
    : 0

  const errorCount = result
    ? [...result.readability.issues, ...result.structure.issues, ...result.maintainability.issues]
        .filter(i => i.severity === 'error').length
    : 0

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="28" height="28" rx="6" fill="var(--accent)" fillOpacity="0.15"/>
              <path d="M8 10l4 4-4 4M14 18h6" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="logo-text">CodeReview<span className="logo-ai">AI</span></span>
          </div>
          <p className="header-tagline">Automated analysis for readability, structure &amp; maintainability</p>
        </div>
      </header>

      <main className="main">
        <div className="panel panel-input">
          <div className="panel-header">
            <h2 className="panel-title">Your Code</h2>
          </div>

          <div className="controls-row">
            <div className="field">
              <label className="field-label" htmlFor="language">Language</label>
              <select
                id="language"
                className="select"
                value={language}
                onChange={e => setLanguage(e.target.value)}
              >
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="field field-filename">
              <label className="field-label" htmlFor="filename">Filename <span className="optional">(optional)</span></label>
              <input
                id="filename"
                className="input"
                type="text"
                placeholder="e.g. utils.ts"
                value={filename}
                onChange={e => setFilename(e.target.value)}
              />
            </div>
          </div>

          <div className="editor-wrapper">
            <div className="line-numbers" aria-hidden="true">
              {(code || PLACEHOLDER_CODE).split('\n').map((_, i) => (
                <span key={i}>{i + 1}</span>
              ))}
            </div>
            <textarea
              ref={textareaRef}
              className="code-editor"
              value={code}
              onChange={e => setCode(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={PLACEHOLDER_CODE}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
            />
          </div>

          <div className="submit-row">
            <span className="char-count">{code.length.toLocaleString()} chars</span>
            <button
              className={`btn-review ${loading ? 'loading' : ''}`}
              onClick={handleReview}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  Analyzing…
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M2 8h12M10 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Review Code
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M8 5v3.5M8 11v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {error}
            </div>
          )}
        </div>

        <div className="panel panel-results">
          <div className="panel-header">
            <h2 className="panel-title">Review Results</h2>
            {result && (
              <span className="reviewed-at">
                {new Date(result.reviewedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>

          {!result && !loading && (
            <div className="empty-state">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="8" y="12" width="48" height="40" rx="4" stroke="var(--text-muted)" strokeWidth="2"/>
                <path d="M16 24h8M16 32h24M16 40h16" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="48" cy="44" r="10" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2"/>
                <path d="M44 44l3 3 5-5" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <p className="empty-title">No review yet</p>
              <p className="empty-desc">Paste your code and click "Review Code" to get AI-powered feedback on readability, structure, and maintainability.</p>
            </div>
          )}

          {loading && (
            <div className="loading-state">
              <div className="loading-animation">
                <div className="loading-bar" style={{ '--delay': '0s' } as React.CSSProperties} />
                <div className="loading-bar" style={{ '--delay': '0.15s' } as React.CSSProperties} />
                <div className="loading-bar" style={{ '--delay': '0.3s' } as React.CSSProperties} />
                <div className="loading-bar" style={{ '--delay': '0.45s' } as React.CSSProperties} />
              </div>
              <p className="loading-title">Analyzing your code…</p>
              <p className="loading-desc">The AI is reviewing readability, structure, and maintainability</p>
            </div>
          )}

          {result && (
            <div className="results">
              <div className="overall-section">
                <ScoreCircle score={result.overallScore} size={110} label={scoreLabel(result.overallScore)} />
                <div className="overall-meta">
                  <div className="overall-stats">
                    <div className="stat">
                      <span className="stat-value">{totalIssues}</span>
                      <span className="stat-label">issues found</span>
                    </div>
                    {errorCount > 0 && (
                      <div className="stat">
                        <span className="stat-value stat-error">{errorCount}</span>
                        <span className="stat-label">errors</span>
                      </div>
                    )}
                    <div className="stat">
                      <span className="stat-value">{result.positives.length}</span>
                      <span className="stat-label">strengths</span>
                    </div>
                  </div>
                  <p className="overall-summary">{result.summary}</p>
                </div>
              </div>

              <div className="mini-scores">
                {(
                  [
                    { key: 'readability', label: 'Readability', data: result.readability },
                    { key: 'structure', label: 'Structure', data: result.structure },
                    { key: 'maintainability', label: 'Maintainability', data: result.maintainability },
                  ] as const
                ).map(({ key, label, data }) => (
                  <div key={key} className="mini-score">
                    <div className="mini-score-bar-track">
                      <div
                        className="mini-score-bar-fill"
                        style={{
                          width: `${data.score * 10}%`,
                          background: scoreColor(data.score),
                        }}
                      />
                    </div>
                    <div className="mini-score-labels">
                      <span>{label}</span>
                      <span style={{ color: scoreColor(data.score), fontWeight: 600 }}>
                        {data.score.toFixed(1)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="categories">
                <CategoryCard
                  title="Readability"
                  icon="👁"
                  data={result.readability}
                  expanded={expanded.readability}
                  onToggle={() => toggleSection('readability')}
                />
                <CategoryCard
                  title="Structure"
                  icon="🏗"
                  data={result.structure}
                  expanded={expanded.structure}
                  onToggle={() => toggleSection('structure')}
                />
                <CategoryCard
                  title="Maintainability"
                  icon="🔧"
                  data={result.maintainability}
                  expanded={expanded.maintainability}
                  onToggle={() => toggleSection('maintainability')}
                />
              </div>

              {result.positives.length > 0 && (
                <div className="positives-section">
                  <h3 className="section-title">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 2l1.5 3.5L13 6l-2.5 2.5.5 3.5L8 10.5 5 12l.5-3.5L3 6l3.5-.5L8 2z" stroke="var(--score-great)" strokeWidth="1.5" strokeLinejoin="round"/>
                    </svg>
                    Strengths
                  </h3>
                  <ul className="positives-list">
                    {result.positives.map((pos, i) => (
                      <li key={i} className="positive-item">{pos}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
