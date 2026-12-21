import { useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api, authorizedFetch, endSession } from './api';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { createResumeDocx, formatLatexSource, parseLatexResume, printResumePdf } from './resumeExport';
import ChatDesk from './ChatDesk';
import PhoneField from './PhoneField';
import { isPhoneNumberValid, normalizePhoneNumber } from './phoneNumbers';
import SnowGlobeCanvas from './SnowGlobeCanvas';
import { CommandPalette, ConnectionBadge, DotMatrixKit, RadialContextDial, ThemeToggle, ToastIsland } from './SmartUI';
import { ThemeProvider } from './ThemeContext';

const GRADUATION_YEAR_OPTIONS = Array.from(
  { length: 81 },
  (_, index) => new Date().getFullYear() - index
);
const EXPERIENCE_YEAR_OPTIONS = Array.from({ length: 10 }, (_, years) => years);
const EDUCATION_HISTORY_LEVELS = [
  ['TENTH', '10th / SSC'],
  ['INTERMEDIATE', 'Intermediate / 12th'],
  ['DIPLOMA', 'Diploma / ITI'],
  ['DEGREE', 'Degree'],
  ['BTECH', 'B.Tech'],
  ['MCA', 'MCA'],
  ['MBA', 'MBA'],
  ['UNDERGRADUATE', 'Undergraduate (Other)'],
  ['POSTGRADUATE', 'Postgraduate (Other)'],
  ['DOCTORATE', 'Doctorate'],
  ['OTHER', 'Other qualification']
];
const EDUCATION_COURSES = {
  TENTH: ['SSC', 'CBSE 10th', 'ICSE 10th', 'Other'],
  INTERMEDIATE: ['MPC', 'BiPC', 'CEC', 'MEC', 'HEC', '12th / PUC', 'Other'],
  DIPLOMA: ['Diploma', 'Polytechnic', 'ITI', 'Other'],
  DEGREE: ['B.A.', 'B.Com', 'B.Sc', 'BCA', 'BBA', 'Other'],
  BTECH: ['B.Tech', 'B.E.', 'Other'],
  MCA: ['MCA'],
  MBA: ['MBA'],
  UNDERGRADUATE: ['Bachelor’s degree', 'Other'],
  POSTGRADUATE: ['M.A.', 'M.Com', 'M.Sc', 'M.Tech', 'M.E.', 'Master’s degree', 'Other'],
  DOCTORATE: ['Ph.D.', 'Other'],
  OTHER: ['Other']
};
const COURSE_TYPES = [
  ['FULL_TIME', 'Full time'],
  ['PART_TIME', 'Part time'],
  ['DISTANCE', 'Correspondence/Distance learning']
];
const GRADING_SYSTEMS = [
  ['PERCENTAGE', 'Percentage'],
  ['CGPA', 'CGPA'],
  ['GPA', 'GPA'],
  ['GRADES', 'Grades'],
  ['OTHER', 'Other']
];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function projectMonthLabel(value) {
  if (!value) return '';
  const [year, month] = value.split('-');
  return `${MONTH_NAMES[Number(month) - 1] || month} ${year}`;
}

async function photoResponse(response) {
  if (response.status === 404) return null;
  if (response.ok) return response.blob();
  let message = 'Could not load the profile photo.';
  try {
    const body = await response.json();
    message = body.error || body.message || message;
  } catch {}
  if (response.status === 401) {
    localStorage.removeItem('smarthire_token');
    localStorage.removeItem('smarthire_user');
    window.location.assign('/login?reason=session-expired');
  }
  throw new Error(message);
}

function Landing() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  return (
    <div className={`sh-site-shell${sidebarOpen ? '' : ' is-collapsed'}`}>
      <aside className="sh-site-sidebar" aria-label="Website sidebar navigation">
        <div className="sh-site-sidebar-brand">
          <Link className="landing-brand" to="/" style={{ color: '#FAF3E6', textDecoration: 'none' }}>
            <span className="brand-symbol" style={{ width: 32, height: 32, fontSize: '0.88rem', borderRadius: 10 }}>S</span>
            <span>SmartHire</span>
          </Link>
          <button
            type="button"
            className="sh-sidebar-toggle-btn"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#FAF3E6', borderColor: 'rgba(231,215,186,0.22)' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Collapse sidebar"
          >
            <i className="bi bi-chevron-left" aria-hidden="true" />
          </button>
        </div>
        <nav className="sh-site-sidebar-nav">
          <a href="#top"><i className="bi bi-house" aria-hidden="true" /> Home</a>
          <a href="#dot-matrix"><i className="bi bi-grid-3x3-gap" aria-hidden="true" /> Dot Matrix UI Kit V1</a>
          <a href="#how-it-works"><i className="bi bi-diagram-3" aria-hidden="true" /> How it works</a>
          <a href="#candidates"><i className="bi bi-person-badge" aria-hidden="true" /> Candidate portal</a>
          <a href="#recruiters"><i className="bi bi-briefcase" aria-hidden="true" /> Recruiter portal</a>
          <a href="#capabilities"><i className="bi bi-cpu" aria-hidden="true" /> AI Capabilities</a>
          <Link to="/login"><i className="bi bi-box-arrow-in-right" aria-hidden="true" /> Sign in</Link>
          <Link to="/register"><i className="bi bi-person-plus" aria-hidden="true" /> Create account</Link>
        </nav>
        <div className="sh-site-sidebar-foot">
          <ThemeToggle />
          <small style={{ color: '#B6A992', fontSize: '0.72rem' }}>Navy · Sandal · Orange UI</small>
        </div>
      </aside>

      <div className="sh-site-main" id="top">
        <main className="landing landing-ai">
          <div className="ai-aurora" aria-hidden="true"><i /><i /><i /></div>
          <div className="ai-grid" aria-hidden="true" />
          <nav className="landing-nav" aria-label="Primary navigation">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="sh-sidebar-toggle-btn"
                onClick={() => setSidebarOpen((open) => !open)}
                aria-label={sidebarOpen ? 'Hide sidebar navigation' : 'Open sidebar navigation'}
                title="Toggle sidebar navigation"
              >
                <i className={`bi ${sidebarOpen ? 'bi-layout-sidebar-inset' : 'bi-list'}`} aria-hidden="true" />
              </button>
              <Link className="landing-brand" to="/"><span className="brand-symbol">S</span><span>SmartHire<small>AI WORKSPACE</small></span></Link>
            </div>
            <div className="landing-nav-links">
              <a href="#dot-matrix">Dot Matrix</a>
              <a href="#how-it-works">How it works</a>
              <a href="#candidates">Candidates</a>
              <a href="#recruiters">Recruiters</a>
            </div>
            <div className="nav-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ThemeToggle compact />
              <Link className="nav-login" to="/login">Sign in</Link>
              <Link className="nav-register primary-button compact-button" to="/register">Get started</Link>
            </div>
          </nav>

          <section className="landing-hero">
            <div className="hero-copy">
              <p className="eyebrow"><span className="live-dot" />AI-POWERED RECRUITMENT INTELLIGENCE</p>
              <h1>Where ambition<br />meets its <span>next move.</span></h1>
              <p className="hero-description">
                SmartHire brings candidates and hiring teams together inside one intelligent workspace for resume analysis,
                transparent job matching, mock interviews, and streamlined hiring workflows.
              </p>
              <div className="hero-cta-row">
                <Link className="primary-button" to="/register?role=CANDIDATE">
                  <i className="bi bi-person-badge" aria-hidden="true" /> I&rsquo;m a Candidate
                </Link>
                <Link className="secondary-button" to="/register?role=RECRUITER">
                  <i className="bi bi-building" aria-hidden="true" /> I&rsquo;m a Recruiter
                </Link>
              </div>
              <div style={{ marginTop: 22, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <ConnectionBadge />
                <a className="hero-text-link" style={{ marginLeft: 4 }} href="#how-it-works">Explore platform <span aria-hidden="true">&#8599;</span></a>
              </div>
              <div id="dot-matrix">
                <DotMatrixKit />
              </div>
            </div>

            <div className="hero-snowglobe-wrap">
              <div className="snowglobe-stage">
                <SnowGlobeCanvas />
              </div>
              <div className="snowglobe-chip snowglobe-chip-a" aria-hidden="true">
                <span className="sh-icon-tile" style={{ margin: 0, width: 34, height: 34, fontSize: '0.95rem' }}><i className="bi bi-file-earmark-text" /></span>
                <div><small>RESUME AI</small><strong>ATS &amp; Skill Insights</strong></div>
              </div>
              <div className="snowglobe-chip snowglobe-chip-b" aria-hidden="true">
                <span className="sh-icon-tile" style={{ margin: 0, width: 34, height: 34, fontSize: '0.95rem' }}><i className="bi bi-stars" /></span>
                <div><small>JOB MATCH</small><strong>Evidence-Based Alignment</strong></div>
              </div>
              <div className="snowglobe-chip snowglobe-chip-c" aria-hidden="true">
                <span className="sh-icon-tile" style={{ margin: 0, width: 34, height: 34, fontSize: '0.95rem' }}><i className="bi bi-mic" /></span>
                <div><small>MOCK INTERVIEW</small><strong>Text, Audio &amp; Video</strong></div>
              </div>
            </div>
          </section>

      <section className="sh-landing-section" id="how-it-works">
        <div className="sh-section-head">
          <p className="eyebrow">HOW SMARTHIRE WORKS</p>
          <h2>One connected flow from resume to offer.</h2>
          <p>Every step uses your actual profile, uploaded PDF resume, and active company openings so insights stay grounded and actionable.</p>
        </div>
        <div className="sh-card-grid-4">
          {[
            ['01', 'Build your profile', 'Create a candidate or recruiter account with secure authentication, skills, education history, and project links.'],
            ['02', 'Upload & analyze', 'Upload a PDF resume to extract structured skills, experience, education details, and ATS readability suggestions.'],
            ['03', 'Match & prepare', 'Compare your resume against real openings, generate tailored interview questions, and practice mock interviews.'],
            ['04', 'Screen & schedule', 'Recruiters review ranked applicants, shortlist strong matches, and send structured interview invitations.']
          ].map(([step, title, copy]) => (
            <article className="sh-glass-card" key={step}>
              <span className="sh-step-num">{step}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="sh-landing-section" id="portals">
        <div className="sh-card-grid-2">
          <article className="sh-glass-card" id="candidates">
            <span className="sh-icon-tile"><i className="bi bi-person-workspace" aria-hidden="true" /></span>
            <p className="eyebrow">CANDIDATE PORTAL</p>
            <h3>Prepare smarter and apply with confidence.</h3>
            <p>Everything job seekers need to organize their career profile and stand out for the right roles.</p>
            <ul className="sh-portal-list">
              <li><i className="bi bi-check-circle-fill" aria-hidden="true" /> AI resume analysis &amp; editable LaTeX resume builder</li>
              <li><i className="bi bi-check-circle-fill" aria-hidden="true" /> Role-by-role job matching with matching &amp; missing skills</li>
              <li><i className="bi bi-check-circle-fill" aria-hidden="true" /> Text, audio, and video mock interviews with reports</li>
              <li><i className="bi bi-check-circle-fill" aria-hidden="true" /> Private AI career assistant with file attachments</li>
            </ul>
            <div style={{ marginTop: 22 }}><Link className="primary-button compact-button" to="/register?role=CANDIDATE">Create candidate account</Link></div>
          </article>

          <article className="sh-glass-card" id="recruiters">
            <span className="sh-icon-tile"><i className="bi bi-briefcase" aria-hidden="true" /></span>
            <p className="eyebrow">RECRUITER PORTAL</p>
            <h3>Run structured, transparent hiring pipelines.</h3>
            <p>Publish roles, review applicants efficiently, and draft job listings directly from your AI hiring assistant.</p>
            <ul className="sh-portal-list">
              <li><i className="bi bi-check-circle-fill" aria-hidden="true" /> Job posting management with live location support</li>
              <li><i className="bi bi-check-circle-fill" aria-hidden="true" /> Advisory AI applicant screening &amp; skill comparison</li>
              <li><i className="bi bi-check-circle-fill" aria-hidden="true" /> Interview scheduling with optional email invitations</li>
              <li><i className="bi bi-check-circle-fill" aria-hidden="true" /> Turn chat conversations into ready-to-post job drafts</li>
            </ul>
            <div style={{ marginTop: 22 }}><Link className="secondary-button compact-button" to="/register?role=RECRUITER">Create recruiter account</Link></div>
          </article>
        </div>
      </section>

      <section className="sh-landing-section" id="capabilities">
        <div className="sh-section-head">
          <p className="eyebrow">PLATFORM CAPABILITIES</p>
          <h2>Built for real recruitment workflows.</h2>
          <p>Focused tools across web and Android powered by the same secure Spring Boot API, database, and configured AI providers.</p>
        </div>
        <div className="sh-card-grid">
          {[
            ['bi-cpu', 'Resume Intelligence', 'Review ATS readiness, extract education and experience from uploaded PDFs, and refine drafts without overwriting your original file.'],
            ['bi-bullseye', 'Advisory Job Matching', 'Side-by-side comparison of matching skills, missing skills, qualifications, and experience gaps against actual job descriptions.'],
            ['bi-chat-square-text', 'Role-Specific AI Assistants', 'Separate private career and hiring assistants with saved history, document/image attachments, and retry controls.'],
            ['bi-camera-video', 'Mock Interviews & Reports', 'Practice with generated questions across text, audio, and video modes with speech transcription and content-based feedback.'],
            ['bi-shield-lock', 'Security & Privacy', 'JWT authentication, rotating refresh sessions, role-based access control, and private file storage for resumes and media.'],
            ['bi-phone', 'Web & Android Ready', 'Use SmartHire from your desktop browser, mobile web, or the native Expo Android application with synced data.']
          ].map(([icon, title, copy]) => (
            <article className="sh-glass-card" key={title}>
              <span className="sh-icon-tile"><i className={`bi ${icon}`} aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="sh-landing-section">
        <div className="sh-cta-banner">
          <p className="eyebrow" style={{ justifyContent: 'center' }}>GET STARTED</p>
          <h2>Ready to step into SmartHire?</h2>
          <p>Sign in to your existing workspace or create a new candidate or recruiter account in seconds.</p>
          <div className="hero-cta-row" style={{ justifyContent: 'center', marginTop: 0 }}>
            <Link className="primary-button" to="/register">Create free account <span aria-hidden="true">→</span></Link>
            <Link className="secondary-button" to="/login">Sign in</Link>
          </div>
        </div>
      </section>

      <footer className="sh-footer">
        <div className="landing-brand" style={{ fontSize: '1rem' }}>
          <span className="brand-symbol" style={{ width: 30, height: 30, fontSize: '0.85rem', borderRadius: 9 }}>S</span>
          <span>SmartHire</span>
        </div>
        <div className="sh-footer-links">
          <a href="#how-it-works">How it works</a>
          <a href="#candidates">Candidates</a>
          <a href="#recruiters">Recruiters</a>
          <Link to="/login">Sign in</Link>
          <Link to="/register">Register</Link>
        </div>
        <span>AI Recruitment &amp; Talent Management Platform</span>
      </footer>
    </main>
    </div>
    </div>
  );
}

function Placeholder({ title }) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>{title}</h1>
        <p>This page could not be found.</p>
        <Link to="/">Back to home</Link>
      </div>
    </main>
  );
}

function RecruiterProfilePage() {
  const user = JSON.parse(localStorage.getItem('smarthire_user') || '{}');
  const [profile, setProfile] = useState({
    name: user.name || '', email: user.email || '', phone: '',
    companyName: '', companyDescription: '', companyWebsite: '', companyLocation: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [notice, setNotice] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const photoInputRef = useRef(null);

  useEffect(() => {
    api('/api/recruiters/profile')
      .then(setProfile)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!profile.photoPath) { setPhotoUrl(''); return; }
    let active = true;
    let objectUrl = '';
    authorizedFetch('/api/recruiters/photo')
      .then(photoResponse)
      .then(blob => { if (!blob) { if (active) setPhotoUrl(''); return; } objectUrl = URL.createObjectURL(blob); if (active) setPhotoUrl(objectUrl); })
      .catch(() => { if (active) setPhotoUrl(''); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [profile.photoPath]);

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Profile photos must be 5 MB or smaller.'); return; }
    setSaving(true); setError(''); setNotice('');
    try {
      const data = new FormData(); data.append('file', file);
      setProfile(await api('/api/recruiters/photo', { method: 'POST', body: data }));
      setNotice('Profile photo updated.');
    } catch (e) { setError(e.message); }
    finally { setSaving(false); event.target.value = ''; }
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!isPhoneNumberValid(profile.phone)) {
      setError('Enter a valid phone number for the selected country.');
      setNotice('');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updatedProfile = await api('/api/recruiters/profile', {
        method: 'PUT',
        body: JSON.stringify({ ...profile, phone: normalizePhoneNumber(profile.phone) })
      });
      setProfile(updatedProfile);
      localStorage.setItem('smarthire_user', JSON.stringify({ ...user, name: updatedProfile.name }));
      setNotice('Company profile saved. Interview invitations will include your company name.');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    endSession();
  }

  return <main className="dashboard recruiter-layout">
    <aside className="dashboard-sidebar">
      <strong className="brand">SmartHire</strong>
      <nav>
        <Link to="/recruiter"><i className="bi bi-speedometer2" aria-hidden="true" /> Overview</Link>
        <Link to="/recruiter/jobs"><i className="bi bi-briefcase" aria-hidden="true" /> Manage jobs</Link>
        <Link to="/recruiter/chat"><i className="bi bi-chat-dots" aria-hidden="true" /> AI hiring assistant</Link>
        <Link className="active" to="/recruiter/profile"><i className="bi bi-building" aria-hidden="true" /> My profile</Link>
        <Link to="/account/password"><i className="bi bi-shield-lock" aria-hidden="true" /> Change password</Link>
      </nav>
      <div className="sidebar-account"><span>Signed in as</span><strong>{user.name || user.email || 'Recruiter'}</strong><small>Recruiter</small></div>
      <button className="signout-button" onClick={logout}>Sign out</button>
    </aside>
    <section className="dashboard-main recruiter-main">
      <header>
        <div><p>Recruiter workspace</p><h1>My profile</h1></div>
        <div className="dashboard-header-actions">
          <ConnectionBadge />
          <div className={`avatar${photoUrl ? ' has-photo' : ''}`}>{photoUrl ? <img src={photoUrl} alt="Recruiter profile" /> : (user.name?.[0] || 'R')}</div>
        </div>
      </header>
      {error && <div className="notice error-notice" role="alert">{error}</div>}
      {notice && <div className="notice success-notice" role="status">{notice}</div>}
      <form className="panel job-form" onSubmit={saveProfile}>
        <h2>Recruiter and company details</h2>
        {!loading && <div className="profile-photo-card">
          <div className="profile-photo-preview">{photoUrl ? <img src={photoUrl} alt="Recruiter profile" /> : <span>{profile.name?.[0] || user.name?.[0] || 'R'}</span>}</div>
          <div className="profile-photo-copy"><h3>Profile photo</h3><p>Upload a JPEG or PNG image up to 5 MB. It is stored securely in Cloudinary.</p><button type="button" className="secondary-button compact-button" onClick={() => photoInputRef.current?.click()} disabled={saving}>{saving ? 'Uploading…' : profile.photoPath ? 'Change photo' : 'Upload photo'}</button><input ref={photoInputRef} className="profile-photo-input" type="file" accept="image/jpeg,image/png" onChange={uploadPhoto} /></div>
        </div>}
        {loading ? <p className="muted-copy">Loading your company profile…</p> : <>
          <div className="form-grid">
            <label>Your name<input value={profile.name || ''} onChange={e=>setProfile({...profile,name:e.target.value})} required /></label>
            <label>Account email<input value={profile.email || ''} readOnly /></label>
            <PhoneField value={profile.phone || ''} onChange={(phone) => setProfile(current => ({ ...current, phone }))} />
            <label>Company name<input value={profile.companyName || ''} onChange={e=>setProfile({...profile,companyName:e.target.value})} maxLength="150" required /></label>
            <label>Company location<input value={profile.companyLocation || ''} onChange={e=>setProfile({...profile,companyLocation:e.target.value})} /></label>
            <label>Company website<input type="url" value={profile.companyWebsite || ''} onChange={e=>setProfile({...profile,companyWebsite:e.target.value})} placeholder="https://example.com" /></label>
            <label className="full-width">About the company<textarea rows="4" value={profile.companyDescription || ''} onChange={e=>setProfile({...profile,companyDescription:e.target.value})} /></label>
          </div>
          <div className="form-actions"><button className="primary-button compact-button" disabled={saving}>{saving ? 'Saving…' : 'Save company profile'}</button></div>
        </>}
      </form>
    </section>
  </main>;
}

function AuthPage({ mode }) {
  const navigate = useNavigate();
  const [backendStatus, setBackendStatus] = useState('connecting');
  const [form, setForm] = useState(() => ({
    name: '',
    email: '',
    password: '',
    companyName: '',
    role: new URLSearchParams(window.location.search).get('role') === 'RECRUITER' ? 'RECRUITER' : 'CANDIDATE'
  }));
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const loginReason = mode === 'login' ? new URLSearchParams(window.location.search).get('reason') : null;
  const loginNotice = loginReason === 'session-expired'
    ? 'Your session expired. Please sign in again.'
    : loginReason === 'role'
      ? 'This account does not have recruiter access. Sign in with a recruiter account.'
      : '';
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    api('/api/health', { signal: controller.signal })
      .then(() => { if (active) setBackendStatus('ready'); })
      .catch(() => { if (active) setBackendStatus('unavailable'); })
      .finally(() => window.clearTimeout(timeoutId));
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    try {
      const data = await api(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(mode === 'register' ? form : { email: form.email, password: form.password }),
        signal: controller.signal
      });
      localStorage.setItem('smarthire_token', data.token);
      localStorage.setItem('smarthire_user', JSON.stringify(data));
      navigate(data.role === 'CANDIDATE' ? '/candidate' : data.role === 'RECRUITER' ? '/recruiter' : '/admin');
    } catch (e) { setError(e.message); } finally {
      window.clearTimeout(timeoutId);
      setBusy(false);
    }
  };
  const isLogin = mode === 'login';
  return <main className="auth-page">
    <Link className="auth-brand landing-brand" to="/"><span className="brand-symbol">S</span>SmartHire</Link>
    <section className="auth-shell">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-form-heading" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <h1>{isLogin ? 'Sign in' : 'Create account'}</h1>
          <span
            className={`sh-conn-pill${backendStatus === 'ready' ? ' is-online' : backendStatus === 'unavailable' ? ' is-offline' : ''}`}
            role="status"
          >
            <span className="sh-conn-dot" aria-hidden="true" />
            {backendStatus === 'connecting' ? 'Checking…' : backendStatus === 'ready' ? 'API online' : 'API offline'}
          </span>
        </div>
        {backendStatus === 'unavailable' && (
          <p className="notice warning-notice" role="status" style={{ marginTop: 10 }}>
            Server unavailable right now. You can still try signing in.
          </p>
        )}
        {loginNotice && <p className="notice error-notice" role="status">{loginNotice}</p>}
        {!isLogin && <label>Full name<input autoComplete="name" placeholder="Your name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></label>}
        {!isLogin && form.role === 'RECRUITER' && <label>Company name<input autoComplete="organization" placeholder="Your company or organization" value={form.companyName} onChange={e=>setForm({...form,companyName:e.target.value})} maxLength="150" required /></label>}
        <label>Email address<input autoComplete="email" type="email" placeholder="you@example.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required /></label>
        <label>Password<div className="auth-password-field"><input autoComplete={isLogin ? 'current-password' : 'new-password'} type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required /><button type="button" onClick={()=>setShowPassword((visible)=>!visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></div></label>
        {isLogin && <div className="auth-forgot-link"><Link to="/forgot-password">Forgot password?</Link></div>}
        {!isLogin && <fieldset className="auth-role-field"><legend>I'm joining as</legend><div className="auth-role-options">
          <button type="button" className={form.role === 'CANDIDATE' ? 'auth-role-option selected' : 'auth-role-option'} aria-pressed={form.role === 'CANDIDATE'} onClick={()=>setForm({...form,role:'CANDIDATE'})}><span className="auth-role-icon candidate-role-icon">C</span><span><strong>Candidate</strong></span><i aria-hidden="true">{form.role === 'CANDIDATE' ? '✓' : ''}</i></button>
          <button type="button" className={form.role === 'RECRUITER' ? 'auth-role-option selected' : 'auth-role-option'} aria-pressed={form.role === 'RECRUITER'} onClick={()=>setForm({...form,role:'RECRUITER'})}><span className="auth-role-icon recruiter-role-icon">R</span><span><strong>Recruiter</strong></span><i aria-hidden="true">{form.role === 'RECRUITER' ? '✓' : ''}</i></button>
        </div></fieldset>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button auth-submit" disabled={busy} aria-busy={busy}>{busy && <span className="auth-submit-spinner" aria-hidden="true" />}{busy ? (isLogin ? 'Signing in…' : 'Creating account…') : isLogin ? 'Sign in' : 'Create account'}{!busy && <span aria-hidden="true">→</span>}</button>
        <p className="auth-switch">{isLogin ? 'New to SmartHire?' : 'Already have an account?'} <Link to={isLogin ? '/register' : '/login'}>{isLogin ? 'Create an account' : 'Sign in'}</Link></p>
      </form>
    </section>
  </main>;
}

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const result = await api('/api/auth/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) });
      setNotice(result.message);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><Link className="auth-brand landing-brand" to="/"><span className="brand-symbol">S</span>SmartHire</Link><form className="auth-card password-card" onSubmit={submit}>
    <p className="eyebrow">ACCOUNT RECOVERY</p><h1>Forgot password?</h1><p>Enter your account email. If email delivery is configured, we’ll send you a short-lived, one-time reset link.</p>
    <label>Email address<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required /></label>
    {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="notice success-notice" role="status">{notice}</p>}
    <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button><p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
  </form></main>;
}

function ResetPasswordPage() {
  const navigate = useNavigate();
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function submit(event) {
    event.preventDefault(); setError('');
    if (newPassword !== confirmPassword) { setError('New password and confirmation do not match.'); return; }
    setBusy(true);
    try {
      const result = await api('/api/auth/password-reset/confirm', { method: 'POST', body: JSON.stringify({ token, newPassword, confirmPassword }) });
      setNotice(result.message); setTimeout(() => navigate('/login'), 1400);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><Link className="auth-brand landing-brand" to="/"><span className="brand-symbol">S</span>SmartHire</Link><form className="auth-card password-card" onSubmit={submit}>
    <p className="eyebrow">SECURE ACCOUNT</p><h1>Set a new password</h1><p>Use at least 12 characters. This reset link works once and expires after 15 minutes.</p>
    <label>New password<input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength="12" maxLength="72" required /></label>
    <label>Confirm new password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} minLength="12" maxLength="72" required /></label>
    {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="notice success-notice" role="status">{notice}</p>}
    <button className="primary-button auth-submit" disabled={busy || !token}>{busy ? 'Updating…' : 'Change password'}</button>{!token && <p className="form-error">This reset link is missing. Request a new one from the sign-in page.</p>}
  </form></main>;
}

function ChangePasswordPage() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('smarthire_user') || 'null');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function submit(event) {
    event.preventDefault(); setError(''); setNotice('');
    if (newPassword !== confirmPassword) { setError('New password and confirmation do not match.'); return; }
    if (newPassword === currentPassword) { setError('Choose a new password different from your current one.'); return; }
    setBusy(true);
    try {
      const result = await api('/api/account/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword, confirmPassword }) });
      localStorage.setItem('smarthire_token', result.token);
      localStorage.setItem('smarthire_user', JSON.stringify(result));
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      setNotice('Password changed. This device stays signed in; other sessions must sign in again.');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  if (!user || !localStorage.getItem('smarthire_token')) return <Navigate to="/login" replace />;
  return <main className="auth-page"><Link className="auth-brand landing-brand" to="/"><span className="brand-symbol">S</span>SmartHire</Link><form className="auth-card password-card" onSubmit={submit}>
    <p className="eyebrow">ACCOUNT SECURITY</p><h1>Change password</h1><p>Verify your current password, then choose a new one with at least 12 characters.</p>
    <label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} required /></label>
    <label>New password<input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength="12" maxLength="72" required /></label>
    <label>Confirm new password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} minLength="12" maxLength="72" required /></label>
    {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="notice success-notice" role="status">{notice}</p>}
    <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
    <p className="auth-switch"><Link to={user.role === 'CANDIDATE' ? '/candidate' : user.role === 'RECRUITER' ? '/recruiter' : '/admin'}>Back to workspace</Link></p>
  </form></main>;
}

function Dashboard({ role }) {
  const user = JSON.parse(localStorage.getItem('smarthire_user') || '{}');
  const [items,setItems] = useState([]);
  const [stats,setStats] = useState({});
  useEffect(() => {
    Promise.all([
      api(role === 'CANDIDATE' ? '/api/jobs' : '/api/admin/users').catch(()=>[]),
      api(`/api/analytics/${role.toLowerCase()}`).catch(()=>({}))
    ]).then(([a,b])=>{setItems(Array.isArray(a)?a:[]);setStats(b);});
  },[role]);
  const logout=()=>{endSession();};
  return <main className="dashboard">
    <aside><strong>SmartHire</strong><nav>
      <span>Dashboard</span>{role==='CANDIDATE'&&<><Link to="/candidate/jobs">Jobs</Link><Link to="/candidate/profile">Profile</Link></>}
      {role==='RECRUITER'&&<><Link to="/recruiter/jobs">Post jobs</Link><Link to="/recruiter/profile">Company</Link></>}
      {role==='ADMIN'&&<Link to="/admin/users">Users</Link>}
    </nav><div className="sidebar-account"><span>Signed in as</span><strong>{user.name || user.email || 'User'}</strong><small>{role}</small></div><button onClick={logout}>Sign out</button></aside>
    <section className="dashboard-main"><header><div><p>Overview</p><h1>{role.charAt(0)+role.slice(1).toLowerCase()} dashboard</h1></div><div className="avatar">{user.name?.[0]||'U'}</div></header>
      <div className="stat-grid">
        {Object.entries(stats).slice(0,4).map(([key,value])=><article key={key}><span>{key.replace(/([A-Z])/g,' $1')}</span><strong>{typeof value==='number'?value:'—'}</strong></article>)}
      </div>
      {role === 'CANDIDATE' && (
        <div className="panel">
          <h2>Available jobs</h2>
          {items.length ? items.map((job) => (
            <div className="job-row" key={job.id}>
              <div>
                <strong>{job.title}</strong>
                <p>{job.location || 'Remote'} · {job.employmentType || 'Full time'}</p>
              </div>
              <button onClick={() => api(`/api/applications?jobId=${job.id}`, { method: 'POST' })
                .then(() => alert('Application submitted'))
                .catch((e) => alert(e.message))}>Apply</button>
            </div>
          )) : <p>No active jobs found.</p>}
        </div>
      )}
    </section>
  </main>;
}

function CandidateWorkspace({ initialView = 'overview' }) {
  const user = JSON.parse(localStorage.getItem('smarthire_user') || '{}');
  const [view, setView] = useState(initialView);
  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState({});
  const [projects, setProjects] = useState([]);
  const [projectForm, setProjectForm] = useState({ title: '', taggedAs: 'WORK', clientName: '', status: 'IN_PROGRESS', startDate: '', endDate: '', description: '', liveDemoUrl: '', githubUrl: '' });
  const [projectEditingId, setProjectEditingId] = useState(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectExpandedIds, setProjectExpandedIds] = useState(() => new Set());
  const [educationForm, setEducationForm] = useState({
    level: 'TENTH', institution: '', course: '', specialization: '',
    courseType: 'FULL_TIME', startYear: '', endYear: '', gradingSystem: ''
  });
  const [educationModalOpen, setEducationModalOpen] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({});
  const [search, setSearch] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeFileName, setResumeFileName] = useState('');
  const [resumeDragging, setResumeDragging] = useState(false);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [profilePhotoError, setProfilePhotoError] = useState('');
  const photoInputRef = useRef(null);
  const resumeInputRef = useRef(null);
  const [applyJob, setApplyJob] = useState(null);
  const [applyMethod, setApplyMethod] = useState('WITH_RESUME');
  const [coverLetter, setCoverLetter] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [match, setMatch] = useState(null);
  const [matchHistory, setMatchHistory] = useState([]);
  const [questions, setQuestions] = useState(null);
  const [questionHistory, setQuestionHistory] = useState([]);
  const [improvement, setImprovement] = useState(null);
  const [latexResume, setLatexResume] = useState(null);
  const [latexTemplate, setLatexTemplate] = useState('classic');
  const [improvementHistory, setImprovementHistory] = useState([]);
  const [mockConfig, setMockConfig] = useState({ jobId: '', category: 'Mixed', difficulty: 'Intermediate', totalQuestions: 5, interviewType: 'TEXT' });
  const [mockInterview, setMockInterview] = useState(null);
  const [mockQuestions, setMockQuestions] = useState([]);
  const [mockIndex, setMockIndex] = useState(0);
  const [mockAnswer, setMockAnswer] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [mockFeedback, setMockFeedback] = useState(null);
  const [mockHistory, setMockHistory] = useState([]);
  const [mockReport, setMockReport] = useState(null);
  const [historyReport, setHistoryReport] = useState(null);
  const [historyReportId, setHistoryReportId] = useState(null);
  const [loadingReportId, setLoadingReportId] = useState(null);
  const [recordingConsent, setRecordingConsent] = useState(false);
  const [mediaStream, setMediaStream] = useState(null);
  const [recordingBlob, setRecordingBlob] = useState(null);
  const [recordingUrl, setRecordingUrl] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [questionSpeaking, setQuestionSpeaking] = useState(false);
  const mediaRecorderRef = useRef(null);
  const mediaChunksRef = useRef([]);
  const mediaStreamRef = useRef(null);
  const previewRef = useRef(null);
  const historyReportRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [overviewField, setOverviewField] = useState(null);
  const [fieldsMenuOpen, setFieldsMenuOpen] = useState(true);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCmdOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => setView(initialView), [initialView]);
  useEffect(() => {
    if (!notice) return undefined;
    const timeoutId = window.setTimeout(() => setNotice(''), 3500);
    return () => window.clearTimeout(timeoutId);
  }, [notice]);
  useEffect(() => {
    if (historyReportId) historyReportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [historyReportId, historyReport]);
  useEffect(() => {
    if (initialView === 'history') {
      api('/api/mock-interviews').then(setMockHistory).catch((e) => setError(e.message));
    }
  }, [initialView]);
  useEffect(() => {
    const historyEndpoints = {
      resume: ['/api/ai/resume/analyses', setAnalysisHistory],
      matching: ['/api/ai/job-matches', setMatchHistory],
      questions: ['/api/ai/interview/questions', setQuestionHistory],
      improve: ['/api/ai/resume/improvements', setImprovementHistory]
    };
    const endpoint = historyEndpoints[view];
    if (endpoint) api(endpoint[0]).then(endpoint[1]).catch((e) => setError(e.message));
  }, [view]);
  useEffect(() => {
    if (previewRef.current && mediaStream) previewRef.current.srcObject = mediaStream;
  }, [mediaStream]);
  useEffect(() => {
    if (!mockInterview || mockReport || mockConfig.interviewType === 'TEXT' || !mockQuestions[mockIndex]) return undefined;
    if (!('speechSynthesis' in window)) return undefined;
    const utterance = new SpeechSynthesisUtterance(mockQuestions[mockIndex].question);
    utterance.lang = navigator.language || 'en-US';
    utterance.onstart = () => setQuestionSpeaking(true);
    utterance.onend = () => setQuestionSpeaking(false);
    utterance.onerror = () => setQuestionSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    return () => window.speechSynthesis.cancel();
  }, [mockInterview?.id, mockReport, mockConfig.interviewType, mockQuestions, mockIndex]);
  useEffect(() => {
    if (!recordingBlob) { setRecordingUrl(''); return undefined; }
    const url = URL.createObjectURL(recordingBlob);
    setRecordingUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [recordingBlob]);
  useEffect(() => () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    window.speechSynthesis?.cancel();
  }, []);
  useEffect(() => {
    Promise.all([
      api('/api/candidates/profile'),
      api('/api/jobs'),
      api('/api/applications/my'),
      api('/api/analytics/candidate'),
      api('/api/candidates/projects')
    ]).then(([candidateProfile, availableJobs, myApplications, analytics, candidateProjects]) => {
      setProfile(candidateProfile);
      setProfileForm(candidateProfile);
      setProjects(candidateProjects);
      setResumeFileName(candidateProfile.resumeFileName || '');
      setJobs(availableJobs);
      setApplications(myApplications);
      setStats(analytics);
      setMockConfig((current) => ({ ...current, jobId: availableJobs[0]?.id?.toString() || '' }));
    }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!profile?.photoPath) {
      setProfilePhotoUrl('');
      setProfilePhotoError('');
      return undefined;
    }
    let active = true;
    let objectUrl;
    setProfilePhotoUrl('');
    setProfilePhotoError('');
    authorizedFetch('/api/candidates/photo')
      .then(photoResponse)
      .then((blob) => {
        if (!blob) {
          if (active) {
            setProfilePhotoUrl('');
            setProfilePhotoError('');
            setProfile((current) => current ? { ...current, photoPath: null } : current);
            setProfileForm((current) => ({ ...current, photoPath: null }));
          }
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        if (active) {
          setProfilePhotoUrl(objectUrl);
          setProfilePhotoError('');
        }
        else URL.revokeObjectURL(objectUrl);
      })
      .catch((e) => {
        if (active) {
          setProfilePhotoUrl('');
          setProfilePhotoError(e.message);
        }
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [profile?.photoPath]);

  const logout = () => { endSession(); };
  const jobOptions = [...jobs].sort((a,b)=>new Date(b.createdAt || 0)-new Date(a.createdAt || 0)).map((job) => <option value={job.id} key={job.id}>{job.title} · {job.companyName || 'Company'}{job.location ? ` · ${job.location}` : ''}</option>);
  const visibleJobs = jobs.filter((job) => `${job.title} ${job.location || ''} ${job.requiredSkills || ''}`
    .toLowerCase().includes(search.toLowerCase()));
  const profileChecklist = [
    ['name', 'Full name', profile?.name],
    ['phone', 'Phone', profile?.phone],
    ['location', 'Location', profile?.location],
    ['education', 'Education', profile?.education],
    ['graduationYear', 'Graduation year', profile?.graduationYear],
    ['experienceYears', 'Years of experience', profile?.experienceYears],
    ['skills', 'Skills', profile?.skills],
    ['experience', 'Experience', profile?.experience],
    ['professionalSummary', 'Professional summary', profile?.professionalSummary],
    ['educationHistory', 'Education history', profile?.educationHistory?.length],
    ['resumePath', 'Resume', profile?.resumePath],
    ['photoPath', 'Profile photo', profile?.photoPath]
  ];
  const completedProfileItems = profileChecklist.filter(([, , value]) => value != null && String(value).trim() !== '');
  const profileCompletion = profile ? Math.round((completedProfileItems.length / profileChecklist.length) * 100) : null;
  const profileNextSteps = profileChecklist.filter(([, , value]) => value == null || String(value).trim() === '').slice(0, 3);
  const dashboardEducation = [...(profile?.educationHistory || [])]
    .filter((entry) => entry.course?.trim() || entry.qualification?.trim() || entry.institution?.trim() || entry.graduationYear)
    .sort((left, right) => {
      const leftOrder = EDUCATION_HISTORY_LEVELS.findIndex(([level]) => level === left.level);
      const rightOrder = EDUCATION_HISTORY_LEVELS.findIndex(([level]) => level === right.level);
      return (leftOrder < 0 ? EDUCATION_HISTORY_LEVELS.length : leftOrder)
        - (rightOrder < 0 ? EDUCATION_HISTORY_LEVELS.length : rightOrder);
    });
  if (!dashboardEducation.length && profile?.education) {
    dashboardEducation.push({
      level: null,
      qualification: profile.education,
      institution: null,
      graduationYear: profile.graduationYear
    });
  }
  const profileEducationEntries = [...(profileForm.educationHistory || [])]
    .filter((entry) => entry.course?.trim() || entry.qualification?.trim() || entry.institution?.trim() || entry.graduationYear)
    .sort((left, right) => EDUCATION_HISTORY_LEVELS.findIndex(([level]) => level === left.level)
      - EDUCATION_HISTORY_LEVELS.findIndex(([level]) => level === right.level));
  const dashboardSkills = (profile?.skills || '')
    .split(/[,;\n|]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
  const dashboardExperience = (profile?.experience || '').trim();
  const dashboardHasResumeDetails = Boolean(
    profile?.phone || profile?.location || profile?.experienceYears != null
    || profile?.professionalSummary || dashboardSkills.length || dashboardEducation.length || dashboardExperience
  );
  const dashboardResumeScore = analysis?.resumeQualityScore ?? analysis?.atsScore ?? stats.resumeAnalysisScore;
  function showMessage(message) { setNotice(message); setError(''); }
  function showError(reason) { setError(reason); setNotice(''); }

  function openEducationEditor(entry = null) {
    setEducationForm({
      level: entry?.level || 'TENTH',
      institution: entry?.institution || '',
      course: entry?.course || entry?.qualification || '',
      specialization: entry?.specialization || '',
      courseType: entry?.courseType || 'FULL_TIME',
      startYear: entry?.startYear?.toString() || '',
      endYear: (entry?.endYear ?? entry?.graduationYear)?.toString() || '',
      gradingSystem: entry?.gradingSystem || ''
    });
    setEducationModalOpen(true);
    setError('');
  }

  async function saveEducationEntry() {
    const updated = {
      level: educationForm.level,
      qualification: educationForm.course.trim(),
      institution: educationForm.institution.trim(),
      course: educationForm.course,
      specialization: educationForm.specialization.trim(),
      courseType: educationForm.courseType || null,
      startYear: educationForm.startYear ? Number(educationForm.startYear) : null,
      endYear: educationForm.endYear ? Number(educationForm.endYear) : null,
      graduationYear: educationForm.endYear ? Number(educationForm.endYear) : null,
      gradingSystem: educationForm.gradingSystem || null
    };
    if (!updated.institution || !updated.course) {
      showError('Add a university or institute and choose a course.');
      return;
    }
    if (updated.startYear && updated.endYear && updated.endYear < updated.startYear) {
      showError('The course end year must be on or after the starting year.');
      return;
    }
    const nextProfile = {
      ...profileForm,
      educationHistory: [
        ...(profileForm.educationHistory || []).filter((entry) => entry.level !== updated.level),
        updated
      ]
    };
    if (!nextProfile.name?.trim()) {
      showError('Enter your name before saving education.');
      return;
    }
    if (!isPhoneNumberValid(nextProfile.phone)) {
      showError('Enter a valid phone number for the selected country.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await api('/api/candidates/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...nextProfile,
          phone: normalizePhoneNumber(nextProfile.phone)
        })
      });
      setProfile(saved);
      setProfileForm(saved);
      setEducationModalOpen(false);
      showMessage('Education saved successfully.');
    } catch (reason) {
      showError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  function openProjectEditor(project = null) {
    setProjectEditingId(project?.id ?? null);
    setProjectForm(project ? {
      title: project.title || '',
      taggedAs: project.taggedAs || 'WORK',
      clientName: project.clientName || '',
      status: project.status || 'IN_PROGRESS',
      startDate: project.startDate || '',
      endDate: project.endDate || '',
      description: project.description || '',
      liveDemoUrl: project.liveDemoUrl || '',
      githubUrl: project.githubUrl || ''
    } : {
      title: '', taggedAs: 'WORK', clientName: '', status: 'IN_PROGRESS',
      startDate: '', endDate: '', description: '', liveDemoUrl: '', githubUrl: ''
    });
    setProjectModalOpen(true);
    setError('');
  }

  async function saveProject(event) {
    event.preventDefault();
    if (!projectForm.title.trim() || !projectForm.clientName.trim() || !projectForm.description.trim()) {
      showError('Add a project title, client, and project details.');
      return;
    }
    if (projectForm.startDate && projectForm.endDate && projectForm.endDate < projectForm.startDate) {
      showError('The project end date must be on or after the start date.');
      return;
    }
    for (const [label, value] of [['Live demo', projectForm.liveDemoUrl], ['GitHub', projectForm.githubUrl]]) {
      if (!value) continue;
      try {
        const url = new URL(value);
        if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw new Error();
      } catch {
        showError(`${label} link must be a valid http or https URL.`);
        return;
      }
    }
    setBusy(true);
    try {
      const saved = await api(projectEditingId ? `/api/candidates/projects/${projectEditingId}` : '/api/candidates/projects', {
        method: projectEditingId ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...projectForm,
          title: projectForm.title.trim(),
          clientName: projectForm.clientName.trim(),
          description: projectForm.description.trim(),
          startDate: projectForm.startDate || null,
          endDate: projectForm.endDate || null,
          liveDemoUrl: projectForm.liveDemoUrl.trim() || null,
          githubUrl: projectForm.githubUrl.trim() || null
        })
      });
      setProjects((current) => projectEditingId
        ? current.map((project) => project.id === saved.id ? saved : project)
        : [saved, ...current]);
      setProjectModalOpen(false);
      setProjectEditingId(null);
      showMessage(projectEditingId ? 'Project updated.' : 'Project added to your profile.');
    } catch (reason) {
      showError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteProject(project) {
    if (!window.confirm(`Delete “${project.title}” from your profile?`)) return;
    setBusy(true);
    try {
      await api(`/api/candidates/projects/${project.id}`, { method: 'DELETE' });
      setProjects((current) => current.filter((entry) => entry.id !== project.id));
      setProjectModalOpen(false);
      setProjectEditingId(null);
      showMessage('Project deleted.');
    } catch (reason) {
      showError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  function toggleProjectDescription(projectId) {
    setProjectExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  }

  function applyProfileSkillsFromAnalysis(result) {
    if (typeof result?.profileSkills !== 'string') return;
    setProfile((current) => current ? { ...current, skills: result.profileSkills } : current);
    setProfileForm((current) => ({ ...current, skills: result.profileSkills }));
  }

  async function refreshProfileAfterAnalysis() {
    const updatedProfile = await api('/api/candidates/profile');
    setProfile(updatedProfile);
    setProfileForm(updatedProfile);
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!isPhoneNumberValid(profileForm.phone)) {
      showError('Enter a valid phone number for the selected country.');
      return;
    }
    setBusy(true);
    try {
      const saved = await api('/api/candidates/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profileForm,
          phone: normalizePhoneNumber(profileForm.phone)
        })
      });
      setProfile(saved);
      setProfileForm(saved);
      showMessage('Profile saved successfully.');
    } catch (e) { showError(e.message); } finally { setBusy(false); }
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) { showError('Location is not supported by this browser.'); return; }
    setLocationLoading(true); setError('');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}`);
        const place = response.ok ? await response.json() : null;
        const address = place?.address || {};
        const location = [address.city || address.town || address.village || address.county, address.state, address.country].filter(Boolean).join(', ') || `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
        setProfileForm(current => ({ ...current, location, latitude: coords.latitude, longitude: coords.longitude }));
        showMessage('Current location added. Save your profile to keep it.');
      } catch { showError('Could not find the address for your current location.'); }
      finally { setLocationLoading(false); }
    }, error => {
      setLocationLoading(false);
      showError(error.code === 1 ? 'Allow location access in your browser, then try again.' : 'Could not get your current location.');
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      showError('Choose a JPEG or PNG image.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showError('Profile photos must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    const data = new FormData();
    data.append('file', file);
    setBusy(true);
    try {
      const updatedProfile = await api('/api/candidates/photo', { method: 'POST', body: data });
      setProfile(updatedProfile);
      setProfileForm((current) => ({ ...current, photoPath: updatedProfile.photoPath }));
      showMessage('Profile photo updated.');
    } catch (e) { showError(e.message); }
    finally { setBusy(false); event.target.value = ''; }
  }

  function chooseResumeFile(file) {
    if (!file) return;
    if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) {
      setResumeFile(null);
      showError('Choose a PDF file to upload.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setResumeFile(null);
      showError('Resume files must be 10 MB or smaller.');
      return;
    }
    setResumeFile(file);
    setError('');
    setNotice('');
  }

  async function uploadResume(event) {
    event.preventDefault();
    if (!resumeFile) { showError('Choose a PDF resume first.'); return; }
    const data = new FormData(); data.append('file', resumeFile); setBusy(true);
    setError('');
    setNotice('');
    try {
      const updatedProfile = await api('/api/candidates/resume', { method: 'POST', body: data });
      setProfile(updatedProfile); setProfileForm(updatedProfile); setResumeFile(null); setResumeFileName(updatedProfile.resumeFileName || resumeFile.name);
      if (resumeInputRef.current) resumeInputRef.current.value = '';
      setAnalysis(null); setNotice('Resume uploaded. AI is analyzing it now…'); setError('');
      setAnalysisLoading(true);
    } catch (e) {
      showError(e.message);
      setBusy(false);
      return;
    }
    try {
      const result = await api('/api/ai/resume/analyze', { method: 'POST' });
      setAnalysis(result);
      applyProfileSkillsFromAnalysis(result);
      try {
        await refreshProfileAfterAnalysis();
        showMessage('Resume analyzed. Missing profile details were filled; review them in My profile.');
      } catch (refreshError) {
        showMessage(`Resume analysis is ready, but profile details could not refresh: ${refreshError.message}`);
      }
      try {
        setAnalysisHistory(await api('/api/ai/resume/analyses'));
      } catch (historyError) {
        showMessage(`Resume analysis is ready, but saved history could not be refreshed: ${historyError.message}`);
      }
    } catch (e) {
      showError(`Resume uploaded, but AI analysis failed: ${e.message}`);
    } finally {
      setBusy(false);
      setAnalysisLoading(false);
    }
  }

  async function analyzeResume(returnToProfile = false) {
    if (analysisLoading) return;
    setBusy(true); setAnalysisLoading(true);
    try {
      const result = await api('/api/ai/resume/analyze', { method: 'POST' });
      setAnalysis(result);
      applyProfileSkillsFromAnalysis(result);
      let message = 'Resume analyzed. Missing profile details were filled; review them in My profile.';
      try {
        await refreshProfileAfterAnalysis();
      } catch (refreshError) {
        message = `Resume analysis is ready, but profile details could not refresh: ${refreshError.message}`;
      }
      try {
        setAnalysisHistory(await api('/api/ai/resume/analyses'));
      } catch (historyError) {
        message = `Resume analysis is ready, but saved history could not be refreshed: ${historyError.message}`;
      }
      showMessage(message);
      setView(returnToProfile ? 'profile' : 'resume');
    } catch (e) { showError(e.message); } finally { setBusy(false); setAnalysisLoading(false); }
  }

  async function submitApplication() {
    if (applyMethod === 'WITH_RESUME' && !profile?.resumePath) {
      showError('Upload your resume first, or choose Apply manually.');
      return;
    }
    setBusy(true);
    try {
      await api('/api/applications/submit', {
        method: 'POST',
        body: JSON.stringify({ jobId: applyJob.id, method: applyMethod, coverLetter })
      });
      setApplications(await api('/api/applications/my'));
      setApplyJob(null); setCoverLetter('');
      showMessage('Your application has been submitted.');
    } catch (e) { showError(e.message); } finally { setBusy(false); }
  }

  async function findMatch(event) {
    event.preventDefault(); setBusy(true);
    try { setMatch(await api(`/api/ai/job-match/${selectedJobId}`, { method: 'POST' })); setMatchHistory(await api('/api/ai/job-matches')); }
    catch (e) { showError(e.message); } finally { setBusy(false); }
  }

  async function generateQuestions(event) {
    event.preventDefault(); setBusy(true);
    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams({ jobId: selectedJobId, category: formData.get('category'),
      difficulty: formData.get('difficulty'), count: formData.get('count') });
    try { setQuestions(await api(`/api/ai/interview/generate?${params}`, { method: 'POST' })); setQuestionHistory(await api('/api/ai/interview/questions')); }
    catch (e) { showError(e.message); } finally { setBusy(false); }
  }

  async function improveResume(event) {
    event.preventDefault(); setBusy(true);
    const params = selectedJobId ? `?jobId=${selectedJobId}` : '';
    try { setImprovement(await api(`/api/ai/resume/improve${params}`, { method: 'POST' })); setImprovementHistory(await api('/api/ai/resume/improvements')); }
    catch (e) { showError(e.message); } finally { setBusy(false); }
  }

  async function generateLatexResume() {
    setBusy(true);
    try {
      const params = new URLSearchParams({ template: latexTemplate, ...(selectedJobId ? { jobId: selectedJobId } : {}) });
      const generated = await api(`/api/ai/resume/latex?${params}`, { method: 'POST' });
      setLatexResume({ ...generated, latex: formatLatexSource(generated.latex) });
    } catch (e) { showError(e.message); }
    finally { setBusy(false); }
  }

  async function startMockInterview(event) {
    event.preventDefault(); setBusy(true); setError('');
    let stream = null;
    try {
      if (mockConfig.interviewType !== 'TEXT') {
        if (!recordingConsent) throw new Error('Please confirm recording consent before starting.');
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('This browser does not support audio/video recording.');
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: mockConfig.interviewType === 'VIDEO'
            ? { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 20, max: 24 } }
            : false
        });
        mediaStreamRef.current = stream;
        setMediaStream(stream);
      }
      const params = new URLSearchParams({ jobId: mockConfig.jobId, category: mockConfig.category,
        difficulty: mockConfig.difficulty, count: mockConfig.totalQuestions });
      const generated = await api(`/api/ai/interview/generate?${params}`, { method: 'POST' });
      const list = Array.isArray(generated.questions) ? generated.questions : [];
      if (list.length !== Number(mockConfig.totalQuestions)) {
        throw new Error(`The interview generator returned ${list.length} of ${mockConfig.totalQuestions} questions. Please try again.`);
      }
      const interview = await api(`/api/mock-interviews?jobId=${mockConfig.jobId}&interviewType=${mockConfig.interviewType}&category=${encodeURIComponent(mockConfig.category)}&difficulty=${encodeURIComponent(mockConfig.difficulty)}&totalQuestions=${mockConfig.totalQuestions}`, { method: 'POST' });
      setMockInterview(interview); setMockQuestions(list); setMockIndex(0); setMockAnswer('');
      setMockFeedback(null); setMockReport(null); setRecordingBlob(null); setLastTranscript('');
    } catch (e) {
      stream?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null; setMediaStream(null);
      showError(e.message);
    } finally { setBusy(false); }
  }

  async function startAnswerRecording() {
    try {
      let stream = mediaStreamRef.current;
      const hasLiveAudio = stream?.getAudioTracks().some((track) => track.readyState === 'live');
      const hasLiveVideo = mockConfig.interviewType !== 'VIDEO' ||
        stream?.getVideoTracks().some((track) => track.readyState === 'live');
      if (!hasLiveAudio || !hasLiveVideo) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: mockConfig.interviewType === 'VIDEO'
            ? { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 20, max: 24 } }
            : false
        });
        mediaStreamRef.current = stream;
        setMediaStream(stream);
      }
      mediaChunksRef.current = [];
      const recorderOptions = mockConfig.interviewType === 'VIDEO'
        ? { audioBitsPerSecond: 64000, videoBitsPerSecond: 1000000 }
        : { audioBitsPerSecond: 64000 };
      const recorder = new MediaRecorder(stream, recorderOptions);
      recorder.ondataavailable = (event) => { if (event.data.size) mediaChunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const type = recorder.mimeType || (mockConfig.interviewType === 'VIDEO' ? 'video/webm' : 'audio/webm');
        setRecordingBlob(new Blob(mediaChunksRef.current, { type }));
        setIsRecording(false);
      };
      recorder.onerror = () => { setIsRecording(false); showError('The recording could not be completed.'); };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingBlob(null);
      setIsRecording(true);
      setError('');
    } catch (e) {
      showError(e.name === 'NotAllowedError'
        ? 'Allow microphone and camera access in your browser, then try recording again.'
        : e.message);
    }
  }

  function stopAnswerRecording() {
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
  }

  function speakCurrentQuestion() {
    const question = mockQuestions[mockIndex]?.question;
    if (!question || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(question);
    utterance.lang = navigator.language || 'en-US';
    utterance.onstart = () => setQuestionSpeaking(true);
    utterance.onend = () => setQuestionSpeaking(false);
    utterance.onerror = () => setQuestionSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  async function submitMockAnswer(event) {
    event.preventDefault(); setBusy(true);
    const currentQuestion = mockQuestions[mockIndex];
    try {
      if (isRecording) throw new Error('Stop the recording before submitting your answer.');
      if (mockConfig.interviewType !== 'TEXT' && !recordingBlob) throw new Error('Record and review your answer before submitting it.');
      let response;
      if (mockConfig.interviewType !== 'TEXT') {
        const mediaKind = mockConfig.interviewType === 'VIDEO' ? 'video' : 'audio';
        const fallbackType = mediaKind === 'video' ? 'video/webm' : 'audio/webm';
        const contentType = recordingBlob.type || fallbackType;
        const baseType = contentType.split(';')[0];
        const extension = baseType.endsWith('/mp4') ? 'mp4' : baseType.endsWith('/ogg') ? 'ogg' : 'webm';
        const data = new FormData();
        data.append('file', new File([recordingBlob], `answer.${extension}`, { type: contentType }));
        const params = new URLSearchParams({ question: currentQuestion.question });
        response = await api(`/api/mock-interviews/${mockInterview.id}/responses/${mediaKind}?${params}`, { method: 'POST', body: data });
      } else {
        if (!mockAnswer.trim()) throw new Error('Write your answer before submitting.');
        const params = new URLSearchParams({ question: currentQuestion.question, textAnswer: mockAnswer });
        response = await api(`/api/mock-interviews/${mockInterview.id}/responses?${params}`, { method: 'POST' });
      }
      setMockFeedback(JSON.parse(response.aiFeedback));
      setLastTranscript(response.transcribedAnswer || '');
      setMockAnswer('');
      setRecordingBlob(null);
      if (mockIndex + 1 >= mockQuestions.length) {
        setMockReport(await api(`/api/mock-interviews/${mockInterview.id}/evaluate`, { method: 'POST' }));
        setMockHistory(await api('/api/mock-interviews'));
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null; setMediaStream(null);
      } else setMockIndex((index) => index + 1);
    } catch (e) { showError(e.message); } finally { setBusy(false); }
  }

  async function loadInterviewHistory() {
    setBusy(true);
    try { setMockHistory(await api('/api/mock-interviews')); setView('history'); }
    catch (e) { showError(e.message); } finally { setBusy(false); }
  }

  async function loadInterviewReport(interviewId) {
    if (historyReportId === interviewId) {
      setHistoryReport(null);
      setHistoryReportId(null);
      return;
    }
    setLoadingReportId(interviewId);
    setError('');
    try {
      const report = await api(`/api/mock-interviews/${interviewId}/report`);
      setHistoryReport(report);
      setHistoryReportId(interviewId);
      if (report.questionsAnswered === 0) {
        setMockHistory((history) => history.map((interview) =>
          interview.id === interviewId ? { ...interview, overallScore: null } : interview));
      }
    } catch (e) { showError(e.message); }
    finally { setLoadingReportId(null); }
  }

  async function deleteInterview(interviewId) {
    if (!window.confirm('Delete this mock interview and its saved recordings?')) return;
    try {
      await api(`/api/mock-interviews/${interviewId}`, { method: 'DELETE' });
      setMockHistory(await api('/api/mock-interviews'));
      setHistoryReport(null);
      setHistoryReportId(null);
      showMessage('Mock interview deleted.');
    } catch (e) { showError(e.message); }
  }

  async function openResume() {
    try {
      const response = await authorizedFetch('/api/candidates/resume');
      if (!response.ok) {
        let message = `Could not open the uploaded resume (${response.status}).`;
        try {
          const body = await response.json();
          message = body.detail || body.message || body.error || message;
        } catch {}
        throw new Error(message);
      }
      window.open(URL.createObjectURL(await response.blob()), '_blank', 'noopener');
    } catch (e) { showError(e.message); }
  }

  async function downloadApplicationResume(application) {
    try {
      const response = await authorizedFetch(`/api/applications/${application.id}/resume`);
      if (!response.ok) throw new Error('Could not download this resume.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a'); link.href = url; link.download = `${application.candidateName}-resume.pdf`; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { showError(e.message); }
  }

  const menu = [
    ['overview', 'Dashboard', 'bi-speedometer2'],
    ['profile', 'My profile', 'bi-person'],
    ['resume', 'Resume & analysis', 'bi-file-earmark-text'],
    ['jobs', 'Find jobs', 'bi-briefcase'],
    ['applications', 'My applications', 'bi-send-check'],
    ['matching', 'AI job matching', 'bi-stars'],
    ['questions', 'Interview preparation', 'bi-patch-question'],
    ['improve', 'Resume improvement', 'bi-magic'],
    ['mock', 'Mock interview', 'bi-mic'],
    ['chat', 'AI career assistant', 'bi-chat-dots']
  ];
  const commandActions = [
    ...menu.map(([key, label, icon]) => ({ id: key, label, icon, hint: 'Workspace', run: () => { setView(key); setError(''); } })),
    { id: 'history', label: 'Interview history', icon: 'bi-clock-history', hint: 'History', run: () => void loadInterviewHistory() },
    { id: 'password', label: 'Change password', icon: 'bi-shield-lock', hint: 'Security', run: () => window.location.assign('/account/password') },
  ];

  return (
    <main className="dashboard candidate-layout">
      <aside className="dashboard-sidebar">
        <strong className="brand"><span className="brand-symbol" style={{ width: 28, height: 28, fontSize: '0.82rem', borderRadius: 9 }}>S</span>SmartHire</strong>
        <nav>
          <button className={view === 'overview' ? 'active' : ''} onClick={() => { setView('overview'); setError(''); }}><i className="bi bi-speedometer2" aria-hidden="true" /> Dashboard</button>
          <button type="button" className="sh-sidebar-group-btn" onClick={() => setFieldsMenuOpen((open) => !open)} aria-expanded={fieldsMenuOpen}>
            <span>Workspace Fields</span>
            <i className={`bi ${fieldsMenuOpen ? 'bi-chevron-up' : 'bi-chevron-down'}`} aria-hidden="true" />
          </button>
          {fieldsMenuOpen && menu.slice(1).map(([key, label, icon]) => (
            <button key={key} className={view === key ? 'active' : ''} onClick={() => { setView(key); setError(''); }}>
              <i className={`bi ${icon}`} aria-hidden="true" /> {label}
            </button>
          ))}
          {fieldsMenuOpen && (
            <button className={view === 'history' ? 'active' : ''} onClick={loadInterviewHistory}>
              <i className="bi bi-clock-history" aria-hidden="true" /> Interview history
            </button>
          )}
          <Link to="/account/password"><i className="bi bi-shield-lock" aria-hidden="true" /> Change password</Link>
        </nav>
        <div className="sidebar-account"><span>Signed in as</span><strong>{user.name || user.email || 'Candidate'}</strong><small>Candidate</small></div>
        <button className="signout-button" onClick={logout}><i className="bi bi-box-arrow-right" aria-hidden="true" /> Sign out</button>
      </aside>
      <section className="dashboard-main candidate-main">
        <header>
          <div><p>Candidate workspace</p><h1>{menu.find(([key]) => key === view)?.[1] || 'Interview history'}</h1></div>
          <div className="dashboard-header-actions">
            <ThemeToggle compact />
            <button type="button" className="sh-cmd-trigger" onClick={() => setCmdOpen(true)} aria-label="Open command palette">
              <i className="bi bi-search" aria-hidden="true" /> Search <kbd>⌘K</kbd>
            </button>
            <ConnectionBadge />
            <button type="button" className={`avatar profile-avatar-button${profilePhotoUrl ? ' has-photo' : ''}`} aria-label="Open my profile" title="Open my profile" onClick={()=>setView('profile')}>{profilePhotoUrl ? <img src={profilePhotoUrl} alt={`${profile?.name || 'Candidate'} profile`} /> : (profile?.name?.[0] || user.name?.[0] || 'C')}</button>
          </div>
        </header>
        <ToastIsland message={notice} tone="success" onClose={() => setNotice('')} />
        {error && <div className="notice error-notice" role="alert">{error}</div>}
        {notice && <div className="notice success-notice" role="status" style={{ display: 'none' }}>{notice}</div>}

        {view === 'overview' && <>
          <section className="dashboard-welcome">
            <div><p className="eyebrow">YOUR CAREER SPACE</p><h2>Welcome back, {(profile?.name || user.name || 'Candidate').trim().split(/\s+/)[0]}</h2><p>Select any field below to view its details, or use the sidebar menu to jump directly to a tool.</p></div>
            <button className="primary-button compact-button" onClick={() => setView('jobs')}>Explore jobs</button>
          </section>

          <div className="sh-field-grid" aria-label="Dashboard fields">
            {[
              ['strength', 'Profile strength', profileCompletion == null ? '—' : `${profileCompletion}%`, 'Click to inspect', 'bi-person-check'],
              ['resume', 'Resume details', profile?.resumePath ? (dashboardResumeScore > 0 ? `${dashboardResumeScore}/100` : 'Uploaded') : 'Add PDF', 'Click to view extracted info', 'bi-file-earmark-text'],
              ['projects', 'Projects', `${projects.length} saved`, 'Click to view projects', 'bi-kanban'],
              ['jobs', 'Recommended jobs', `${jobs.length} active`, 'Click to preview openings', 'bi-briefcase'],
              ['applications', 'Recent applications', `${stats.jobsApplied ?? applications.length} sent`, 'Click to view activity', 'bi-send-check'],
              ['actions', 'Quick actions', 'AI Tools', 'Click for shortcuts', 'bi-lightning-charge'],
            ].map(([key, label, value, hint, icon]) => (
              <button
                key={key}
                type="button"
                className={`sh-field-card${overviewField === key ? ' is-active' : ''}`}
                onClick={() => setOverviewField((current) => (current === key ? null : key))}
              >
                <span className="sh-field-card-icon"><i className={`bi ${icon}`} aria-hidden="true" /></span>
                <span className="sh-field-card-copy">
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>{overviewField === key ? 'Showing below · Click to hide' : hint}</small>
                </span>
              </button>
            ))}
          </div>

          {overviewField === 'strength' && (
            <section className="panel profile-completion-panel">
              <div className="profile-completion-heading">
                <div><p className="eyebrow">PROFILE STRENGTH</p><h2>Build a stronger profile</h2><p>Complete these details so employers can better understand your background.</p></div>
                <strong className="completion-value">{profileCompletion == null ? '—' : `${profileCompletion}%`}</strong>
              </div>
              <div className="profile-progress" role="progressbar" aria-label="Profile completion" aria-valuenow={profileCompletion ?? 0} aria-valuemin="0" aria-valuemax="100">
                <span style={{ width: `${profileCompletion ?? 0}%` }} />
              </div>
              <div className="profile-progress-caption"><span>{completedProfileItems.length} of {profileChecklist.length} profile sections complete</span><span>{profileNextSteps.length ? `${profileChecklist.length - completedProfileItems.length} to go` : 'All set'}</span></div>
              <div className="profile-next-steps">
                {profileNextSteps.length ? profileNextSteps.map(([key, label]) => <button type="button" key={key} onClick={() => setView(key === 'resumePath' ? 'resume' : 'profile')}>{label}</button>) : <span className="profile-complete-label">Your profile is complete</span>}
              </div>
              <button className="text-button completion-action" onClick={() => setView('profile')}>{profileNextSteps.length ? 'Complete your profile' : 'Review your profile'}</button>
            </section>
          )}

          {overviewField === 'resume' && profile && (
            <section className="panel resume-profile-insights">
              <div className="section-heading">
                <div><p className="eyebrow">RESUME ANALYSIS</p><h2>Resume details</h2><p className="muted-copy">Saved profile information and highlights from your resume.</p></div>
                <div className="resume-score-badge"><span>Resume score</span><strong>{profile.resumePath && dashboardResumeScore > 0 ? `${dashboardResumeScore}/100` : profile.resumePath ? 'Pending' : 'No resume'}</strong></div>
              </div>
              {dashboardHasResumeDetails ? <>
                {(profile.phone || profile.location || profile.experienceYears != null) && <div className="resume-detail-meta">
                  {profile.phone && <div><span>Phone</span><strong>{profile.phone}</strong></div>}
                  {profile.location && <div><span>Location</span><strong>{profile.location}</strong></div>}
                  {profile.experienceYears != null && <div><span>Experience</span><strong>{profile.experienceYears}{profile.experienceYears >= 10 ? '+' : ''} years</strong></div>}
                </div>}
                {profile.professionalSummary && <div className="resume-detail-block"><h3>Professional summary</h3><p className="resume-summary-copy">{profile.professionalSummary}</p></div>}
                {dashboardSkills.length > 0 && <div className="resume-detail-block"><h3>Skills</h3><div className="resume-skill-list">{dashboardSkills.slice(0, 8).map((skill) => <span key={skill}>{skill}</span>)}{dashboardSkills.length > 8 && <span>+{dashboardSkills.length - 8} more</span>}</div></div>}
                {dashboardEducation.length > 0 && <div className="resume-detail-block"><h3>Education</h3><div className="resume-education-list">
                  {dashboardEducation.map((entry, index) => {
                    const levelLabel = EDUCATION_HISTORY_LEVELS.find(([level]) => level === entry.level)?.[1] || 'Qualification';
                    return <div className="resume-education-row" key={`${entry.level || 'legacy'}-${entry.endYear || entry.graduationYear || index}`}>
                      <strong>{entry.course || entry.qualification || levelLabel}</strong>
                      <span>{[entry.specialization, entry.institution, entry.startYear && entry.endYear ? `${entry.startYear} – ${entry.endYear}` : entry.endYear || entry.graduationYear].filter(Boolean).join(' · ') || levelLabel}</span>
                    </div>;
                  })}
                </div></div>}
                {dashboardExperience && <div className="resume-detail-block"><h3>Experience details</h3><p className="resume-experience-copy">{dashboardExperience}</p></div>}
              </> : <p className="empty-state">Upload and analyze your resume to see extracted skills, education, and experience here.</p>}
              <div className="resume-status-actions" style={{ marginTop: 14 }}>
                {profile?.resumePath && <button className="secondary-button compact-button" onClick={openResume}>View resume</button>}
                <button type="button" className="primary-button compact-button" onClick={() => setView('resume')}>{profile.resumePath ? 'Open resume analysis' : 'Upload a resume'}</button>
              </div>
            </section>
          )}

          {overviewField === 'projects' && (
            <section className="panel candidate-projects-dashboard">
              <div className="section-heading">
                <div><h2>Projects</h2><p className="muted-copy">Showcase work you’ve built and links employers can explore.</p></div>
                <button type="button" className="text-button" onClick={() => setView('profile')}>Manage projects</button>
              </div>
              {projects.length ? projects.slice(0, 3).map((project) => (
                <article className="dashboard-project-row" key={project.id}>
                  <div><strong>{project.title}</strong><p>{project.clientName} · {project.status === 'FINISHED' ? 'Finished' : 'In progress'}</p></div>
                  <div className="project-link-actions">
                    {project.liveDemoUrl && <a href={project.liveDemoUrl} target="_blank" rel="noreferrer"><i className="bi bi-box-arrow-up-right" aria-hidden="true" /> Live demo</a>}
                    {project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noreferrer"><i className="bi bi-github" aria-hidden="true" /> GitHub</a>}
                  </div>
                </article>
              )) : <div className="project-empty-state"><p>Add a project with a live demo or GitHub link to highlight your work.</p><button type="button" className="secondary-button compact-button" onClick={() => { setView('profile'); openProjectEditor(); }}>Add project</button></div>}
            </section>
          )}

          {overviewField === 'jobs' && (
            <section className="panel">
              <div className="section-heading"><div><h2>Recommended jobs</h2><p className="muted-copy">Explore current openings that could be a good fit.</p></div><button className="text-button" onClick={() => setView('jobs')}>Browse all</button></div>
              {jobs.slice(0, 4).map((job) => <CandidateJobCard key={job.id} job={job} onApply={() => { setApplyJob(job); setApplyMethod(profile?.resumePath ? 'WITH_RESUME' : 'MANUAL'); }} />)}
              {!jobs.length && <p className="empty-state">There are no active jobs at the moment.</p>}
            </section>
          )}

          {overviewField === 'applications' && (
            <section className="panel">
              <div className="section-heading"><div><h2>Recent applications</h2><p className="muted-copy">Track your latest activity.</p></div><button className="text-button" onClick={() => setView('applications')}>View all</button></div>
              {applications.slice(0, 3).map((application) => <ApplicationRow application={application} key={application.id} />)}
              {!applications.length && <p className="empty-state">Your submitted applications will appear here.</p>}
            </section>
          )}

          {overviewField === 'actions' && (
            <section className="panel quick-actions-panel">
              <h2>Quick actions</h2>
              <button onClick={() => setView('matching')}>Find your job match <span>&gt;</span></button>
              <button onClick={() => setView('questions')}>Practice interview questions <span>&gt;</span></button>
              <button onClick={() => setView('resume')}>Review your resume <span>&gt;</span></button>
              <button onClick={() => setView('mock')}>Start mock interview <span>&gt;</span></button>
              <button onClick={() => setView('chat')}>Open AI career assistant <span>&gt;</span></button>
            </section>
          )}
        </>}

        {view === 'profile' && <form className="panel job-form" onSubmit={saveProfile}>
          <h2>Candidate profile</h2>
          <div className="profile-photo-card">
            <div className={`profile-photo-preview${profilePhotoUrl ? ' has-photo' : ''}`}>
              {profilePhotoUrl ? <img src={profilePhotoUrl} alt="Candidate profile" /> : <span>{profile?.name?.[0] || user.name?.[0] || 'C'}</span>}
            </div>
            <div className="profile-photo-copy">
              <h3>Profile photo</h3>
              <p>Upload a clear headshot in JPEG or PNG format. Maximum size: 5 MB.</p>
              <button type="button" className="secondary-button compact-button" onClick={() => photoInputRef.current?.click()} disabled={busy}>{busy ? 'Uploading…' : profile?.photoPath ? 'Change photo' : 'Upload photo'}</button>
              <input ref={photoInputRef} className="profile-photo-input" type="file" accept="image/jpeg,image/png" aria-label="Upload profile photo" onChange={uploadPhoto} />
            </div>
          </div>
          {profilePhotoError && <p className="form-error" role="alert">{profilePhotoError} Your profile photo problem will not block other workspace tools; upload it again from this section.</p>}
          <div className="form-grid">
            <label>Full name<input required value={profileForm.name || ''} onChange={e=>setProfileForm({...profileForm,name:e.target.value})} /></label>
            <label>Email<input value={profileForm.email || ''} disabled /></label>
            <PhoneField value={profileForm.phone || ''} onChange={(phone) => setProfileForm(current => ({ ...current, phone }))} />
            <label>Location<input value={profileForm.location || ''} onChange={e=>setProfileForm({...profileForm,location:e.target.value})} />{profileForm.latitude != null && profileForm.longitude != null && <a className="location-map-link" href={`https://www.openstreetmap.org/?mlat=${profileForm.latitude}&mlon=${profileForm.longitude}#map=15/${profileForm.latitude}/${profileForm.longitude}`} target="_blank" rel="noreferrer">View saved pin on map</a>}</label>
            <div className="location-action-field"><span>Location services</span><button type="button" className="secondary-button compact-button" onClick={useCurrentLocation} disabled={locationLoading}>{locationLoading ? 'Finding location…' : 'Use my current location'}</button><small>Your browser asks permission before sharing your location.</small></div>
            <label>Years of experience<select value={profileForm.experienceYears ?? ''} onChange={e=>setProfileForm({...profileForm,experienceYears:e.target.value ? Number(e.target.value) : null})}><option value="">Not specified</option>{EXPERIENCE_YEAR_OPTIONS.map(years=><option key={years} value={years}>{years} {years===1?'year':'years'}</option>)}<option value="10">10+ years</option></select></label>
            <div className="full-width education-history-panel">
              <div className="education-history-heading">
                <div><h3>Education</h3><p>Keep each qualification as a clear profile card.</p></div>
                <div className="education-section-actions">
                  {profile?.resumePath && <button type="button" className="text-button" onClick={() => analyzeResume(true)} disabled={busy || analysisLoading}>{analysisLoading ? 'Analyzing…' : 'Fill from resume'}</button>}
                  <button type="button" className="secondary-button compact-button" onClick={() => openEducationEditor()}>Add education</button>
                </div>
              </div>
              <div className="education-profile-list">
                {profileEducationEntries.map((entry) => <article className="education-profile-card" key={entry.level}>
                  <div className="education-profile-copy">
                    <span>{EDUCATION_HISTORY_LEVELS.find(([level]) => level === entry.level)?.[1] || 'Qualification'}</span>
                    <h4>{entry.course || entry.qualification || 'Qualification'}</h4>
                    <p>{[entry.specialization, entry.institution, entry.startYear && entry.endYear ? `${entry.startYear} – ${entry.endYear}` : entry.endYear || entry.graduationYear].filter(Boolean).join(' · ') || 'Institution or year not added'}</p>
                  </div>
                  <button type="button" className="icon-action-button" aria-label={`Edit ${entry.qualification || 'education'}`} onClick={() => openEducationEditor(entry)}><i className="bi bi-pencil-square" aria-hidden="true" /></button>
                </article>)}
                {!profileEducationEntries.length && <p className="empty-state">No education added yet. Add your qualifications or fill them from your resume.</p>}
              </div>
            </div>
            <section className="full-width profile-projects-section">
              <div className="education-history-heading">
                <div><h3>Projects</h3><p>Add projects from work or education and link a live demo and source code.</p></div>
                <button type="button" className="text-button" onClick={() => openProjectEditor()}>Add project</button>
              </div>
              <div className="profile-project-list">
                {projects.map((project) => {
                  const expanded = projectExpandedIds.has(project.id);
                  const description = project.description || '';
                  const shortDescription = description.length > 230 && !expanded ? `${description.slice(0, 230).trimEnd()}…` : description;
                  return <article className="profile-project-card" key={project.id}>
                    <div className="profile-project-heading">
                      <div><h4>{project.title}</h4><p>{project.clientName} · {project.taggedAs === 'EDUCATION' ? 'Education' : 'Work'} · {project.status === 'FINISHED' ? 'Finished' : 'In progress'}</p></div>
                      <button type="button" className="icon-action-button" aria-label={`Edit ${project.title}`} onClick={() => openProjectEditor(project)}><i className="bi bi-pencil-square" aria-hidden="true" /></button>
                    </div>
                    <p className="profile-project-period">{[projectMonthLabel(project.startDate), projectMonthLabel(project.endDate) || (project.status === 'IN_PROGRESS' ? 'Present' : '')].filter(Boolean).join(' – ') || 'Dates not specified'}</p>
                    <p className="profile-project-description">{shortDescription}</p>
                    {description.length > 230 && <button type="button" className="text-button read-more-project" onClick={() => toggleProjectDescription(project.id)}>{expanded ? 'Read less' : 'Read more'}</button>}
                    <div className="project-link-actions">
                      {project.liveDemoUrl && <a href={project.liveDemoUrl} target="_blank" rel="noreferrer"><i className="bi bi-box-arrow-up-right" aria-hidden="true" /> Live demo</a>}
                      {project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noreferrer"><i className="bi bi-github" aria-hidden="true" /> GitHub</a>}
                    </div>
                  </article>;
                })}
                {!projects.length && <p className="empty-state">No projects yet. Add a project to show employers what you’ve built.</p>}
              </div>
            </section>
            <label className="full-width">Skills<input value={profileForm.skills || ''} onChange={e=>setProfileForm({...profileForm,skills:e.target.value})} placeholder="Java, React, SQL" /></label>
            <div className="full-width profile-ai-field"><div><label htmlFor="candidate-experience">Experience details</label>{analysis?.workExperience?.length > 0 && <button type="button" className="text-button" onClick={() => setProfileForm((current) => ({ ...current, experience: analysis.workExperience.join('\n') }))}>Use resume details</button>}</div><textarea id="candidate-experience" rows="3" value={profileForm.experience || ''} onChange={e=>setProfileForm({...profileForm,experience:e.target.value})} /></div>
            <div className="full-width profile-ai-field"><div><label htmlFor="candidate-summary">Professional summary</label>{analysis?.professionalSummary && <button type="button" className="text-button" onClick={() => setProfileForm((current) => ({ ...current, professionalSummary: analysis.professionalSummary }))}>Use AI summary</button>}</div><textarea id="candidate-summary" rows="4" value={profileForm.professionalSummary || ''} onChange={e=>setProfileForm({...profileForm,professionalSummary:e.target.value})} /></div>
          </div>
          <div className="form-actions"><button className="primary-button compact-button" disabled={busy}>Save profile</button></div>
        </form>}

        {view === 'resume' && <>
          <section className="panel job-form">
            <h2>Resume</h2>
            <p className="muted-copy">{profile?.resumePath ? 'A resume is saved to your profile. Upload another PDF to replace it.' : 'Upload a PDF resume to use the AI tools and apply with your resume.'}</p>
            <form className="upload-form" onSubmit={uploadResume}>
              <div
                className={`resume-upload-zone${resumeDragging ? ' is-dragging' : ''}${resumeFile ? ' has-file' : ''}`}
                onDragOver={(event) => { event.preventDefault(); setResumeDragging(true); }}
                onDragLeave={(event) => { event.preventDefault(); setResumeDragging(false); }}
                onDrop={(event) => {
                  event.preventDefault();
                  setResumeDragging(false);
                  chooseResumeFile(event.dataTransfer.files?.[0]);
                }}
              >
                <span className="resume-upload-mark" aria-hidden="true">PDF</span>
                <div className="resume-upload-copy">
                  <strong>{resumeFile ? resumeFile.name : 'Drop your resume here'}</strong>
                  <span>{resumeFile ? 'Ready to upload · PDF · Up to 10 MB' : 'PDF only · Up to 10 MB · Your original file is kept private'}</span>
                </div>
                <button type="button" className="secondary-button compact-button" onClick={() => resumeInputRef.current?.click()} disabled={busy}>Browse files</button>
                <input
                  ref={resumeInputRef}
                  className="visually-hidden"
                  type="file"
                  accept="application/pdf,.pdf"
                  aria-label="Choose a PDF resume"
                  onChange={(event) => {
                    chooseResumeFile(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
              </div>
              <button className="primary-button compact-button" disabled={busy || !resumeFile}>
                {busy ? (analysisLoading ? 'Analyzing…' : 'Uploading…') : 'Upload PDF'}
              </button>
            </form>
            {profile?.resumePath && <p className="resume-file-label">Uploaded file: <strong>{profile.resumeFileName || 'Resume PDF'}</strong></p>}
            {profile?.resumePath && <button className="text-button" onClick={openResume}>View current resume</button>}
          </section>
          <section className="panel">
            <div className="section-heading"><div><h2>Resume insights</h2><p className="muted-copy">Automated feedback based on the content of your actual resume.</p></div><button className="primary-button compact-button" onClick={() => analyzeResume()} disabled={!profile?.resumePath || analysisLoading}>{analysisLoading ? 'Analyzing…' : analysis ? 'Refresh analysis' : 'Analyze resume'}</button></div>
            {!profile?.resumePath && <p className="empty-state">Upload your PDF to enable resume analysis.</p>}
            {analysis && <ResumeAnalysisDashboard data={analysis} />}
            {!analysis && analysisHistory.length > 0 && <ResumeAnalysisDashboard data={{ resumeQualityScore: analysisHistory[0].resumeScore, technicalSkills: analysisHistory[0].extractedSkills, strengths: analysisHistory[0].strengths, recommendedImprovements: analysisHistory[0].suggestions, weaknesses: analysisHistory[0].weaknesses }} />}
          </section>
        </>}

        {view === 'jobs' && <section className="panel">
          <div className="section-heading"><div><h2>Available jobs</h2><p className="muted-copy">Search current openings and choose how to apply.</p></div></div>
          <input className="search-input" placeholder="Search title, location, or skills" value={search} onChange={e=>setSearch(e.target.value)} />
          {visibleJobs.map((job) => <CandidateJobCard key={job.id} job={job} onApply={() => { setApplyJob(job); setApplyMethod(profile?.resumePath ? 'WITH_RESUME' : 'MANUAL'); }} />)}
          {!visibleJobs.length && <p className="empty-state">No jobs match your search.</p>}
        </section>}

        {view === 'applications' && <section className="panel"><h2>My applications</h2>
          {applications.map((application) => <ApplicationRow application={application} key={application.id} />)}
          {!applications.length && <p className="empty-state">You haven’t applied to any jobs yet.</p>}
        </section>}

        {view === 'matching' && <section className="panel">
          <div className="section-heading"><div><p className="eyebrow">PERSONALIZED FOR YOU</p><h2>Find your best-fit role</h2><p className="muted-copy">Compare your resume with the role's listed skills, qualifications, and experience. AI match scores are advisory; check the cited strengths and gaps yourself.</p></div></div>
          <p className="muted-copy">Showing active company openings available right now, sorted by most recently posted.</p>
          <form className="inline-form" onSubmit={findMatch}><select required value={selectedJobId} onChange={e=>setSelectedJobId(e.target.value)}><option value="">Select a company role</option>{jobOptions}</select><button className="primary-button compact-button" disabled={busy || !profile?.resumePath || !jobs.length}>{busy ? 'Matching…' : 'Find my match'}</button></form>
          <div className="match-company-list">{jobs.slice(0,6).map(job=><article key={job.id}><div><strong>{job.title}</strong><span>{job.companyName || 'Company'}{job.location ? ` · ${job.location}` : ''}</span></div><small>{job.createdAt ? `Posted ${new Date(job.createdAt).toLocaleDateString()}` : job.employmentType || 'Open role'}</small></article>)}</div>
          {!jobs.length && <p className="empty-state">No active company jobs are available yet. Check back after recruiters publish openings.</p>}
          {!profile?.resumePath && <p className="empty-state">Upload a resume before matching with a job.</p>}
          {match && <JobMatchResult data={match} job={jobs.find((job) => String(job.id) === String(selectedJobId))} onApply={() => {
            const job = jobs.find((item) => String(item.id) === String(selectedJobId));
            if (job) { setApplyJob(job); setApplyMethod(profile?.resumePath ? 'WITH_RESUME' : 'MANUAL'); }
          }} />}
          {!!matchHistory.length && <div className="history-section match-history"><h3>Saved job matches</h3>{matchHistory.map((item)=><article className="history-card match-history-card" key={item.id}>
            <div className="match-history-heading"><div><strong>{item.jobTitle}</strong><small>{new Date(item.createdAt).toLocaleString()}</small></div><span>{item.matchScore ?? '—'}% match</span></div>
            <p><b>Matching skills</b></p><SkillTags items={item.matchingSkills} />
            <p><b>Skills to build</b></p><SkillTags items={item.missingSkills} variant="missing" />
          </article>)}</div>}
        </section>}

        {view === 'questions' && <section className="panel">
          <h2>Interview preparation</h2><p className="muted-copy">Generate role-based questions and answer guidance.</p>
          <form className="tool-form interview-prep-form" onSubmit={generateQuestions}>
            <label>Job<select name="job" required value={selectedJobId} onChange={e=>setSelectedJobId(e.target.value)}><option value="">Select a job</option>{jobOptions}</select></label>
            <label>Category<select name="category"><option>Mixed</option><option>Technical</option><option>HR</option><option>Behavioral</option></select></label>
            <label>Difficulty<select name="difficulty"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
            <label>Question count<select name="count"><option>5</option><option>10</option><option>15</option><option>20</option></select></label>
            <button className="primary-button compact-button" disabled={busy}>{busy ? 'Generating…' : 'Generate questions'}</button>
          </form>
          {questions && <JsonResult data={questions} />}
          {!!questionHistory.length && <div className="history-section"><h3>Saved practice questions</h3>{questionHistory.slice(0,12).map((item)=><article className="history-card" key={item.id}><strong>{item.question}</strong><small>{item.jobTitle || 'Practice'} · {item.category} · {item.difficulty}</small><p>{item.suggestedAnswer}</p></article>)}</div>}
        </section>}

        {view === 'improve' && <section className="panel">
          <h2>Resume improvement assistant</h2><p className="muted-copy">Review suggested rewrites without changing your original PDF.</p>
          <form className="inline-form" onSubmit={improveResume}><select value={selectedJobId} onChange={e=>setSelectedJobId(e.target.value)}><option value="">General improvement</option>{jobOptions}</select><button className="primary-button compact-button" disabled={busy || !profile?.resumePath}>{busy ? 'Reviewing…' : 'Suggest improvements'}</button></form>
          {!profile?.resumePath && <p className="empty-state">Upload a resume to use the improvement assistant.</p>}
          {improvement && <JsonResult data={improvement} />}
          <div className="latex-builder">
            <h3>Build an editable LaTeX resume</h3>
            <p className="muted-copy">Choose a clean Overleaf-ready layout. AI will place facts from your uploaded resume into the selected style.</p>
            <div className="inline-form"><select aria-label="Resume template" value={latexTemplate} onChange={e=>setLatexTemplate(e.target.value)}><option value="classic">Classic professional</option><option value="modern">Modern single-column</option><option value="compact">Compact ATS one-page</option></select><button type="button" className="primary-button compact-button" disabled={busy || !profile?.resumePath} onClick={generateLatexResume}>{busy ? 'Creating…' : 'Create LaTeX resume'}</button></div>
          </div>
          {latexResume?.latex && <LatexResumeEditor latexResume={latexResume} setLatexResume={setLatexResume} template={latexTemplate} />}
          {!!improvementHistory.length && <div className="history-section"><h3>Previous improvement suggestions</h3>{improvementHistory.slice(0,5).map((item)=><details className="history-card" key={item.id}><summary>{new Date(item.createdAt).toLocaleString()}</summary><h4>Original resume content</h4><pre>{item.originalContent}</pre><h4>Suggested version</h4><pre>{item.improvedContent || 'No formatted suggestions were saved for this older result. Run Suggest improvements again.'}</pre></details>)}</div>}
        </section>}

        {view === 'mock' && <section className="panel">
          <h2>AI mock interview</h2><p className="muted-copy">Practice with AI-generated questions in text, audio, or video mode. Recorded answers are transcribed and evaluated for answer content.</p>
          {!mockInterview && <form className="tool-form mock-interview-form" onSubmit={startMockInterview}>
            <label>Job<select required value={mockConfig.jobId} onChange={e=>setMockConfig({...mockConfig,jobId:e.target.value})}><option value="">Select a job</option>{jobOptions}</select></label>
            <label>Category<select value={mockConfig.category} onChange={e=>setMockConfig({...mockConfig,category:e.target.value})}><option>Mixed</option><option>Technical</option><option>HR</option><option>Behavioral</option></select></label>
            <label>Difficulty<select value={mockConfig.difficulty} onChange={e=>setMockConfig({...mockConfig,difficulty:e.target.value})}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
            <label>Interview mode<select value={mockConfig.interviewType} onChange={e=>setMockConfig({...mockConfig,interviewType:e.target.value})}><option value="TEXT">Text</option><option value="AUDIO">Audio</option><option value="VIDEO">Video</option></select></label>
            <label>Questions<select value={mockConfig.totalQuestions} onChange={e=>setMockConfig({...mockConfig,totalQuestions:Number(e.target.value)})}><option value="5">5</option><option value="10">10</option></select></label>
            {mockConfig.interviewType !== 'TEXT' && <label className="recording-consent"><input type="checkbox" checked={recordingConsent} onChange={e=>setRecordingConsent(e.target.checked)} /> I agree to record my answers and have them transcribed and evaluated by the configured AI provider(s).</label>}
            <button className="primary-button compact-button" disabled={busy || (mockConfig.interviewType !== 'TEXT' && !recordingConsent)}>{busy ? 'Preparing…' : 'Start interview'}</button>
          </form>}
          {!mockInterview && busy && <p className="muted-copy" role="status">Preparing personalized AI questions. This can take a little while; keep this page open.</p>}
          {!mockInterview && mockConfig.interviewType === 'AUDIO' && <p className="muted-copy">Questions are read aloud by your browser. Recorded answers use local speech transcription, with the configured Gemini provider as a fallback if local transcription is unavailable.</p>}
          {!mockInterview && mockConfig.interviewType === 'VIDEO' && <p className="muted-copy">Video mode requires camera and microphone access. Speech is transcribed from the recording for AI feedback.</p>}
          {mockInterview && !mockReport && mockQuestions[mockIndex] && <>
            <p className="muted-copy">Question {mockIndex + 1} of {mockQuestions.length}</p>
            <h3 className="mock-question">{mockQuestions[mockIndex].question}</h3>
            {mockConfig.interviewType !== 'TEXT' && <div className="recording-controls">
              <span aria-live="polite">{questionSpeaking ? 'Reading question aloud…' : 'speechSynthesis' in window ? 'You can replay the spoken question.' : 'Browser speech playback is unavailable; read the displayed question.'}</span>
              {'speechSynthesis' in window && <button className="secondary-button compact-button" type="button" disabled={busy || isRecording} onClick={speakCurrentQuestion}>Read question aloud</button>}
            </div>}
            {mockConfig.interviewType === 'VIDEO' && <video className="camera-preview" ref={previewRef} autoPlay muted playsInline />}
            {mockConfig.interviewType !== 'TEXT' && <div className="recording-controls">
              {!isRecording ? <button className="secondary-button compact-button" onClick={startAnswerRecording} disabled={busy || questionSpeaking}>Start recording</button> : <button className="secondary-button compact-button" onClick={stopAnswerRecording}>Stop recording</button>}
              <span>{isRecording ? 'Recording…' : recordingBlob ? 'Recording ready to review' : 'Not recording'}</span>
            </div>}
            {recordingUrl && (mockConfig.interviewType === 'VIDEO' ? <video className="recording-review" controls src={recordingUrl} /> : <audio className="recording-review" controls src={recordingUrl} />)}
            <form onSubmit={submitMockAnswer}>
              {mockConfig.interviewType === 'TEXT' && <textarea className="answer-box" required rows="6" placeholder="Write your answer here…" value={mockAnswer} onChange={e=>setMockAnswer(e.target.value)} />}
              {mockConfig.interviewType !== 'TEXT' && <p className="muted-copy">Your recording will be transcribed before AI evaluates the answer content and gives improvement suggestions.</p>}
              <button className="primary-button compact-button" disabled={busy || isRecording}>{busy ? 'Evaluating…' : 'Submit answer'}</button>
            </form>
            {lastTranscript && <p className="transcript-copy"><strong>Audio transcript:</strong> {lastTranscript}</p>}
            {mockFeedback && <details className="feedback-details"><summary>Feedback on your previous answer</summary><JsonResult data={mockFeedback} /></details>}
          </>}
          {mockReport && <><h3>Interview complete · Score {mockReport.overallScore ?? '—'}%</h3><p className="muted-copy">The score is an average of answer-content scores. Review each answer's strengths and suggestions below; this is practice feedback, not a hiring decision.</p><JsonResult data={mockReport} /><button className="secondary-button compact-button" onClick={()=>{setMockInterview(null);setMockReport(null);setMockFeedback(null);setLastTranscript('');setRecordingBlob(null);}}>Start another interview</button></>}
        </section>}

        {view === 'history' && <section className="panel"><h2>Mock interview history</h2>
          {mockHistory.map((interview) => <div className="history-interview-item" key={interview.id}>
            <article className="managed-job-row">
              <div><strong>{interview.jobTitle || 'Practice interview'}</strong><p>{interview.category} · {interview.difficulty} · {new Date(interview.createdAt).toLocaleDateString()}</p></div>
              <div className="job-actions">
                <span className="status-pill active-pill">{interview.overallScore == null ? 'In progress' : `${interview.overallScore}/100`}</span>
                <button className="text-button" aria-expanded={historyReportId === interview.id} disabled={loadingReportId === interview.id} onClick={()=>loadInterviewReport(interview.id)}>
                  {loadingReportId === interview.id ? 'Loading…' : historyReportId === interview.id ? 'Hide report' : 'View report'}
                </button>
                <button className="text-button delete-action" onClick={()=>deleteInterview(interview.id)}>Delete</button>
              </div>
            </article>
            {historyReportId === interview.id && historyReport && <section className="history-report-detail" ref={historyReportRef} aria-live="polite">
              <div className="section-heading"><h3>Interview performance report</h3><button className="text-button" onClick={()=>loadInterviewReport(interview.id)}>Close</button></div>
              <div className="report-summary">
                <div><small>Questions answered</small><strong>{historyReport.questionsAnswered} / {historyReport.totalQuestions}</strong></div>
                <div><small>Overall score</small><strong>{historyReport.overallScore == null ? 'Not scored yet' : `${historyReport.overallScore}/100`}</strong></div>
              </div>
              {historyReport.responses.length ? historyReport.responses.map((response, index) => <article className="history-report-answer" key={response.id}>
                <h4>Question {index + 1}</h4><p><strong>{response.question}</strong></p>
                <p><b>Your answer:</b> {response.transcribedAnswer || response.textAnswer || 'No answer saved.'}</p>
                <p><b>Score:</b> {response.aiScore == null ? '—' : `${response.aiScore}/100`}</p>
                {response.aiFeedback && <details><summary>AI feedback</summary><JsonResult data={parseFeedback(response.aiFeedback)} /></details>}
              </article>) : <p className="empty-state">No answers have been submitted yet. Submit at least one answer to generate a report.</p>}
            </section>}
          </div>)}
          {!mockHistory.length && <p className="empty-state">No mock interviews yet. Start one to build your history.</p>}
        </section>}

        {view === 'chat' && <ChatDesk role="CANDIDATE" />}
      </section>

      {educationModalOpen && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setEducationModalOpen(false); }}>
        <section className="apply-modal education-edit-modal" role="dialog" aria-modal="true" aria-labelledby="education-edit-title">
          <button type="button" className="modal-close" aria-label="Close" disabled={busy} onClick={() => setEducationModalOpen(false)}>×</button>
          <p className="eyebrow">PROFILE EDUCATION</p><h2 id="education-edit-title">Education</h2>
          <p className="muted-copy">Details like course, university, and specialization help recruiters understand your background.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <label>Education *<select value={educationForm.level} onChange={(event) => setEducationForm({ ...educationForm, level: event.target.value, course: '' })}>{EDUCATION_HISTORY_LEVELS.map(([level, label]) => <option key={level} value={level}>{label}</option>)}</select></label>
          <label>University/Institute *<input maxLength="240" required value={educationForm.institution} onChange={(event) => setEducationForm({ ...educationForm, institution: event.target.value })} placeholder="Enter university or institute" /></label>
          <label>Course *<select required value={educationForm.course} onChange={(event) => setEducationForm({ ...educationForm, course: event.target.value })}>
            <option value="">Select course</option>
            {educationForm.course && !(EDUCATION_COURSES[educationForm.level] || []).includes(educationForm.course) && <option value={educationForm.course}>{educationForm.course}</option>}
            {(EDUCATION_COURSES[educationForm.level] || []).map((course) => <option key={course} value={course}>{course}</option>)}
          </select></label>
          <label>Specialization<input maxLength="180" value={educationForm.specialization} onChange={(event) => setEducationForm({ ...educationForm, specialization: event.target.value })} placeholder="Select or enter specialization" /></label>
          <fieldset className="education-course-type">
            <legend>Course type *</legend>
            <div>{COURSE_TYPES.map(([value, label]) => <label key={value}><input type="radio" name="education-course-type" value={value} checked={educationForm.courseType === value} onChange={() => setEducationForm({ ...educationForm, courseType: value })} /><span>{label}</span></label>)}</div>
          </fieldset>
          <div className="education-duration-fields">
            <label>Course duration
              <span className="education-year-range">
                <select aria-label="Starting year" value={educationForm.startYear} onChange={(event) => setEducationForm({ ...educationForm, startYear: event.target.value })}><option value="">Starting year</option>{GRADUATION_YEAR_OPTIONS.slice().reverse().map((year) => <option key={year} value={year}>{year}</option>)}</select>
                <span>To</span>
                <select aria-label="Ending year" value={educationForm.endYear} onChange={(event) => setEducationForm({ ...educationForm, endYear: event.target.value })}><option value="">Ending year</option>{GRADUATION_YEAR_OPTIONS.map((year) => <option key={year} value={year}>{year}</option>)}</select>
              </span>
            </label>
          </div>
          <label>Grading system<select value={educationForm.gradingSystem} onChange={(event) => setEducationForm({ ...educationForm, gradingSystem: event.target.value })}><option value="">Select grading system</option>{GRADING_SYSTEMS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <div className="form-actions">
            <button type="button" className="primary-button compact-button" disabled={busy} onClick={() => void saveEducationEntry()}>{busy ? 'Saving…' : 'Save'}</button>
            <button type="button" className="secondary-button compact-button" disabled={busy} onClick={() => setEducationModalOpen(false)}>Cancel</button>
          </div>
        </section>
      </div>}

      {projectModalOpen && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget && !busy) setProjectModalOpen(false); }}>
        <form className="apply-modal project-edit-modal" role="dialog" aria-modal="true" aria-labelledby="project-edit-title" onSubmit={saveProject}>
          <button type="button" className="modal-close" aria-label="Close" disabled={busy} onClick={() => setProjectModalOpen(false)}>×</button>
          <p className="eyebrow">CANDIDATE PROJECT</p><h2 id="project-edit-title">{projectEditingId ? 'Edit project' : 'Add project'}</h2>
          <p className="muted-copy">Show what you built and help employers open your live work or source code.</p>
          <div className="form-grid">
            <label className="full-width">Project title *<input maxLength="180" required value={projectForm.title} onChange={(event) => setProjectForm({ ...projectForm, title: event.target.value })} placeholder="e.g. Workforce Management System" /></label>
            <label>Tag this project<select value={projectForm.taggedAs} onChange={(event) => setProjectForm({ ...projectForm, taggedAs: event.target.value })}><option value="WORK">Employment</option><option value="EDUCATION">Education</option></select></label>
            <label>Client / organization *<input maxLength="180" required value={projectForm.clientName} onChange={(event) => setProjectForm({ ...projectForm, clientName: event.target.value })} placeholder="e.g. Personal project or company" /></label>
            <label>Project status<select value={projectForm.status} onChange={(event) => setProjectForm({ ...projectForm, status: event.target.value })}><option value="IN_PROGRESS">In progress</option><option value="FINISHED">Finished</option></select></label>
            <label>Worked from<input type="month" value={projectForm.startDate} onChange={(event) => setProjectForm({ ...projectForm, startDate: event.target.value })} /></label>
            <label>Worked to<input type="month" value={projectForm.endDate} onChange={(event) => setProjectForm({ ...projectForm, endDate: event.target.value })} disabled={projectForm.status === 'IN_PROGRESS'} /></label>
            <label className="full-width">Project details *<textarea rows="5" maxLength="10000" required value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} placeholder="Describe the goal, your contribution, and the technology used." /></label>
            <label className="full-width">Live demo URL<input type="url" maxLength="2048" value={projectForm.liveDemoUrl} onChange={(event) => setProjectForm({ ...projectForm, liveDemoUrl: event.target.value })} placeholder="https://your-live-project.example" /></label>
            <label className="full-width">GitHub repository URL<input type="url" maxLength="2048" value={projectForm.githubUrl} onChange={(event) => setProjectForm({ ...projectForm, githubUrl: event.target.value })} placeholder="https://github.com/username/repository" /></label>
          </div>
          <div className="form-actions">
            <button type="submit" className="primary-button compact-button" disabled={busy}>{busy ? 'Saving…' : projectEditingId ? 'Save changes' : 'Add project'}</button>
            {projectEditingId && <button type="button" className="danger-button compact-button" disabled={busy} onClick={() => { const project = projects.find((entry) => entry.id === projectEditingId); if (project) void deleteProject(project); }}>Delete project</button>}
            <button type="button" className="secondary-button compact-button" disabled={busy} onClick={() => setProjectModalOpen(false)}>Cancel</button>
          </div>
        </form>
      </div>}

      {applyJob && <div className="modal-backdrop" role="presentation" onClick={(event)=>{if(event.target===event.currentTarget)setApplyJob(null);}}>
        <section className="apply-modal" role="dialog" aria-modal="true" aria-labelledby="apply-title">
          <button className="modal-close" aria-label="Close" onClick={()=>setApplyJob(null)}>×</button>
          <p className="eyebrow">JOB APPLICATION</p><h2 id="apply-title">Apply for {applyJob.title}</h2>
          <p className="muted-copy">Choose how you want to send your application.</p>
          <div className="apply-options">
            <button className={applyMethod==='WITH_RESUME'?'apply-option selected':'apply-option'} onClick={()=>setApplyMethod('WITH_RESUME')}><strong>Apply with resume</strong><span>{profile?.resumePath ? 'Attach your saved PDF resume.' : 'Upload a PDF resume first.'}</span></button>
            <button className={applyMethod==='MANUAL'?'apply-option selected':'apply-option'} onClick={()=>setApplyMethod('MANUAL')}><strong>Apply manually</strong><span>Submit your profile details without attaching a resume.</span></button>
          </div>
          {applyMethod==='MANUAL' && <label className="cover-letter-label">Note to recruiter (optional)<textarea rows="4" value={coverLetter} onChange={e=>setCoverLetter(e.target.value)} placeholder="Introduce yourself or explain your interest in this role." /></label>}
          <div className="form-actions"><button className="primary-button compact-button" disabled={busy || (applyMethod==='WITH_RESUME' && !profile?.resumePath)} onClick={submitApplication}>{busy ? 'Submitting…' : applyMethod==='WITH_RESUME' ? 'Apply with resume' : 'Apply manually'}</button><button className="secondary-button compact-button" onClick={()=>setApplyJob(null)}>Cancel</button></div>
        </section>
      </div>}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} actions={commandActions} />
      <RadialContextDial actions={[
        { id: 'chat', label: 'AI Assistant', icon: 'bi-chat-dots', run: () => setView('chat') },
        { id: 'jobs', label: 'Find Jobs', icon: 'bi-briefcase', run: () => setView('jobs') },
        { id: 'resume', label: 'Resume AI', icon: 'bi-file-earmark-text', run: () => setView('resume') },
      ]} />
      <nav className="sh-notch-dock" aria-label="Mobile quick navigation">
        <button type="button" className={view === 'overview' ? 'active' : ''} onClick={() => setView('overview')}><i className="bi bi-house" />Home</button>
        <button type="button" className={view === 'jobs' ? 'active' : ''} onClick={() => setView('jobs')}><i className="bi bi-briefcase" />Jobs</button>
        <button type="button" className={view === 'chat' ? 'active' : ''} onClick={() => setView('chat')}><i className="bi bi-chat-dots" />AI</button>
        <button type="button" className={view === 'applications' ? 'active' : ''} onClick={() => setView('applications')}><i className="bi bi-send-check" />Apps</button>
        <button type="button" className={view === 'profile' ? 'active' : ''} onClick={() => setView('profile')}><i className="bi bi-person" />Profile</button>
      </nav>
    </main>
  );
}

function CandidateJobCard({ job, onApply }) {
  return <article className="candidate-job-card">
    <div className="job-card-main">
      <div className="company-mark" aria-hidden="true">{(job.companyName || 'C').slice(0, 1).toUpperCase()}</div>
      <div className="job-card-content">
        <h3>{job.title}</h3>
        <p>{job.companyName || 'Company'} <span>·</span> {job.location || 'Location not specified'} <span>·</span> {job.employmentType || 'Full time'}</p>
        <SkillTags items={job.requiredSkills} />
      </div>
    </div>
    <button className="primary-button compact-button" onClick={onApply}>Apply</button>
  </article>;
}

function JobMatchResult({ data, job, onApply }) {
  const score = Number(String(data.overallMatchPercentage ?? '').replace('%', ''));
  const displayScore = Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : null;
  const recommendations = displayList(data.recommendations);
  return <section className="job-match-result">
    <div className="job-match-banner">
      <div>
        <p className="eyebrow">YOUR RESUME MATCH</p>
        <h3>{job?.title || 'Job compatibility report'}</h3>
        <p>{job ? `${job.companyName || 'Company'} · ${job.location || 'Location not specified'}` : 'A role-by-role look at your experience and skills.'}</p>
      </div>
      {displayScore != null && <div className="match-score-ring" style={{ '--match-score': `${displayScore}%` }}>
        <div><strong>{Math.round(score)}%</strong><span>match</span></div>
      </div>}
    </div>
    <div className="match-skill-grid">
      <article className="match-skill-card">
        <div className="match-card-heading"><div><h4>Skills you match</h4><p>Strengths that align with the role</p></div><span className="match-count">{displayList(data.matchingSkills).length}</span></div>
        <SkillTags items={data.matchingSkills} />
      </article>
      <article className="match-skill-card missing-skill-card">
        <div className="match-card-heading"><div><h4>Skills to build</h4><p>Areas to focus on next</p></div><span className="match-count">{displayList(data.missingSkills).length}</span></div>
        <SkillTags items={data.missingSkills} variant="missing" />
      </article>
    </div>
    <div className="match-details-grid">
      {data.relevantExperience && <article><h4>Relevant experience</h4><p>{displayValue(data.relevantExperience)}</p></article>}
      {data.qualificationCompatibility && <article><h4>Qualifications</h4><p>{displayValue(data.qualificationCompatibility)}</p></article>}
      {data.jobRequirementCompatibility && <article><h4>Role requirements</h4><p>{displayValue(data.jobRequirementCompatibility)}</p></article>}
    </div>
    {!!recommendations.length && <div className="match-recommendations"><h4>Recommended next steps</h4><ul>{recommendations.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></div>}
    {job && <div className="match-action-row"><span>Interested in this role?</span><button className="primary-button compact-button" onClick={onApply}>Apply to this job</button></div>}
  </section>;
}

function SkillTags({ items, variant = 'default' }) {
  const skills = displayList(items);
  if (!skills.length) return <p className="skill-empty">No skills listed</p>;
  return <div className={`skill-tags ${variant === 'missing' ? 'missing' : ''}`}>
    {skills.map((skill, index) => <span key={`${skill}-${index}`}>{skill}</span>)}
  </div>;
}

function displayList(value) {
  if (Array.isArray(value)) return value.map(displayValue).filter(Boolean);
  if (typeof value !== 'string' || !value.trim()) return value == null ? [] : [displayValue(value)];
  const text = value.trim();
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed.map(displayValue).filter(Boolean);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  return text.replace(/^\[|\]$/g, '').split(/[,;\n]/)
    .map((item) => item.trim().replace(/^["']|["']$/g, '').trim())
    .filter(Boolean);
}

function displayValue(value) {
  if (value == null) return '';
  if (Array.isArray(value)) return value.map(displayValue).filter(Boolean).join(', ');
  if (typeof value === 'object') return Object.entries(value).map(([key, item]) => `${key}: ${displayValue(item)}`).join(' · ');
  return String(value).trim();
}

function ApplicationRow({ application }) {
  return <article className="application-row"><div><strong>{application.jobTitle}</strong><p>Applied {new Date(application.appliedAt).toLocaleDateString()} · {application.method === 'WITH_RESUME' ? 'Resume attached' : 'Manual application'}</p>
    {application.interviewScheduledAt && <p className="candidate-interview-schedule"><strong>Interview:</strong> {application.interviewScheduledAt.replace('T', ' ')} ({application.interviewTimeZone}) · {application.interviewDetails}</p>}
  </div><span className="status-pill application-status">{application.status?.replace('_', ' ')}</span></article>;
}

function JsonResult({ data, variant }) {
  if (!data) return null;
  const score = variant === 'resume-analysis' && data.resumeQualityScore != null ? Number(data.resumeQualityScore) : NaN;
  const entries = Object.entries(data).filter(([key]) => !(variant === 'resume-analysis' && key === 'resumeQualityScore'));
  return <div className={`json-result${variant === 'resume-analysis' ? ' resume-analysis-result' : ''}`}>
    {Number.isFinite(score) && <article className="result-score-card">
      <div><h3>Resume score</h3><p className="score-caption">Overall resume quality</p></div>
      <div className="score-value"><strong>{score}</strong><span>/100</span></div>
      <div className="score-progress" role="progressbar" aria-label="Resume score" aria-valuenow={score} aria-valuemin="0" aria-valuemax="100">
        <span style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
      </div>
    </article>}
    {entries.map(([key, value]) => (
      <article className={/skills/i.test(key) ? 'result-skills-card' : ''} key={key}>
        <h3>{formatResultLabel(key)}</h3>
        <StructuredResultValue value={value} skillMode={/skills/i.test(key)} />
      </article>
    ))}
  </div>;
}

function ResumeAnalysisDashboard({ data }) {
  const [activeSection, setActiveSection] = useState(null);
  if (!data) return null;
  const score = Number(data.atsScore ?? data.resumeQualityScore ?? data.score);
  const validScore = Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : null;
  const strengths = data.strengths ?? data.keyStrengths ?? [];
  const improvements = data.recommendedImprovements ?? data.improvements ?? data.weaknesses ?? [];
  const educationHistory = Array.isArray(data.educationHistory) ? data.educationHistory : [];
  const workExperience = Array.isArray(data.workExperience) ? data.workExperience : [];
  const hasProfileDetails = Boolean(data.phone || data.location || (data.experienceYears != null && data.experienceYears !== '') || data.professionalSummary);

  const sections = [
    { id: 'strengths', label: 'Strengths', hint: 'Click to view', icon: 'bi-check2-circle', show: true },
    { id: 'improvements', label: 'Improvements', hint: 'Click to view', icon: 'bi-lightbulb', show: true },
    { id: 'skills', label: 'Skills found', hint: 'Click to view', icon: 'bi-tags', show: true },
    { id: 'profile', label: 'Profile details found', hint: 'Click to view', icon: 'bi-person-lines-fill', show: hasProfileDetails },
    { id: 'education', label: 'Education found', hint: 'Click to view', icon: 'bi-mortarboard', show: educationHistory.length > 0 },
    { id: 'experience', label: 'Experience found', hint: 'Click to view', icon: 'bi-briefcase', show: workExperience.length > 0 },
  ].filter((item) => item.show);

  return <section className="resume-analysis-dashboard">
    <div className="resume-analysis-hero">
      <div><span className="eyebrow">RESUME HEALTH</span><h3>ATS compatibility</h3><p>Score reflects structure, readability, skills and ATS readiness.</p></div>
      <div className="ats-chart-wrap" role="img" aria-label={validScore == null ? 'Resume score is not available yet' : `Resume score: ${validScore} out of 100`}>
        {validScore == null ? <div className="ats-score-empty">—<small>Run analysis</small></div> : <><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{value:validScore},{value:100-validScore}]} dataKey="value" innerRadius="76%" outerRadius="100%" startAngle={90} endAngle={-270} stroke="none" cornerRadius={8}><Cell fill="#F38C2B"/><Cell fill="rgba(231, 215, 186, 0.24)"/></Pie></PieChart></ResponsiveContainer><div className="ats-score-center"><small>RESUME SCORE</small><strong>{validScore}</strong><span>out of 100</span></div></>}
      </div>
    </div>

    <div className="sh-field-grid" style={{ marginTop: 16 }}>
      {sections.map((section) => (
        <button
          key={section.id}
          type="button"
          className={`sh-field-card${activeSection === section.id ? ' is-active' : ''}`}
          onClick={() => setActiveSection((current) => (current === section.id ? null : section.id))}
        >
          <span className="sh-field-card-icon"><i className={`bi ${section.icon}`} aria-hidden="true" /></span>
          <span className="sh-field-card-copy">
            <span>RESUME INSIGHT</span>
            <strong>{section.label}</strong>
            <small>{activeSection === section.id ? 'Open below · Click to close' : section.hint}</small>
          </span>
        </button>
      ))}
    </div>

    {activeSection && (
      <div className="resume-analysis-cards" style={{ marginTop: 16, gridTemplateColumns: '1fr' }}>
        {activeSection === 'profile' && hasProfileDetails && <article><h4>Profile details found</h4>
          {data.phone && <p><strong>Phone:</strong> {data.phone}</p>}
          {data.location && <p><strong>Location:</strong> {data.location}</p>}
          {data.experienceYears != null && data.experienceYears !== '' && <p><strong>Experience:</strong> {data.experienceYears} years</p>}
          {data.professionalSummary && <p>{data.professionalSummary}</p>}
        </article>}
        {activeSection === 'education' && educationHistory.length > 0 && <article><h4>Education found</h4><StructuredResultValue value={educationHistory}/></article>}
        {activeSection === 'experience' && workExperience.length > 0 && <article><h4>Experience found</h4><StructuredResultValue value={workExperience}/></article>}
        {activeSection === 'strengths' && <article><h4>Strengths</h4><StructuredResultValue value={strengths}/></article>}
        {activeSection === 'improvements' && <article><h4>Improvements</h4><StructuredResultValue value={improvements}/></article>}
        {activeSection === 'skills' && <article><h4>Skills found</h4><StructuredResultValue value={data.technicalSkills ?? data.skills} skillMode/></article>}
      </div>
    )}
  </section>;
}

function LatexResumeEditor({ latexResume, setLatexResume, template }) {
  const [saved, setSaved] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [exportError, setExportError] = useState('');
  const lineNumbersRef = useRef(null);
  const previewBlocks = useMemo(() => parseLatexResume(latexResume.latex), [latexResume.latex]);
  const codeLineCount = latexResume.latex.split(/\r\n?|\n/).length;

  function saveSource() {
    localStorage.setItem('smarthire_latex_resume', JSON.stringify({ template, latex: latexResume.latex, savedAt: new Date().toISOString() }));
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  }

  function savePdf() {
    try {
      printResumePdf(latexResume.latex);
      setExportError('');
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Could not prepare the PDF.');
    }
  }

  async function downloadDocx() {
    setExportingDocx(true);
    setExportError('');
    try {
      const blob = await createResumeDocx(latexResume.latex);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'resume.docx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Could not create the DOCX file.');
    } finally {
      setExportingDocx(false);
    }
  }

  return <section className="latex-result">
    <div className="latex-editor-toolbar"><div><span className="latex-live-dot" /> OVERLEAF STYLE EDITOR <span className="latex-template-tag">{template}</span></div><div className="latex-editor-actions">
      <button type="button" className="secondary-button compact-button" onClick={()=>setLatexResume({...latexResume,latex:formatLatexSource(latexResume.latex)})}>Format code</button>
      <button type="button" className="secondary-button compact-button" onClick={()=>navigator.clipboard.writeText(latexResume.latex)}>Copy code</button>
      <button type="button" className="secondary-button compact-button" onClick={savePdf}>Save as PDF</button>
      <button type="button" className="secondary-button compact-button" onClick={downloadDocx} disabled={exportingDocx}>{exportingDocx ? 'Creating DOCX…' : 'Download DOCX'}</button>
      <button type="button" className="primary-button compact-button" onClick={saveSource}>{saved ? 'Saved' : 'Save edits'}</button>
      <a className="secondary-button compact-button latex-overleaf-link" href="https://www.overleaf.com/project" target="_blank" rel="noreferrer">Open Overleaf</a>
    </div></div>
    {exportError && <p className="latex-export-error" role="alert">{exportError}</p>}
    <div className="latex-workspace">
      <div className="latex-code-pane"><div className="latex-pane-title"><span>resume.tex</span><span>{codeLineCount} lines · editable</span></div><div className="latex-code-editor"><pre className="latex-line-numbers" ref={lineNumbersRef} aria-hidden="true">{Array.from({ length: codeLineCount }, (_, index) => index + 1).join('\n')}</pre><textarea className="latex-source-input" aria-label="Editable LaTeX source" value={latexResume.latex} onChange={e=>setLatexResume({...latexResume,latex:e.target.value})} onScroll={e=>{if(lineNumbersRef.current)lineNumbersRef.current.scrollTop=e.currentTarget.scrollTop;}} spellCheck="false" /></div></div>
      <div className="latex-preview-pane"><div className="latex-pane-title"><span>Resume preview</span><span>Live preview</span></div>
        <div className="latex-preview-scroll">
          {previewBlocks.length ? <article className="resume-paper" aria-label="Generated resume preview">
            {previewBlocks.map((block, index) => {
              const key = `${block.type}-${index}`;
              if (block.type === 'heading') {
                return block.level === 1 ? <h2 key={key}>{block.text}</h2> : <h3 key={key}>{block.text}</h3>;
              }
              if (block.type === 'bullet') return <p className="resume-preview-bullet" key={key}>{block.text}</p>;
              return index === 0 ? <h1 key={key}>{block.text}</h1> : <p key={key}>{block.text}</p>;
            })}
          </article> : <p className="latex-preview-message">Resume preview will appear here when the source contains readable content.</p>}
        </div>
      </div>
    </div>
    {latexResume.improvements && <JsonResult data={{ improvements: latexResume.improvements }} />}
  </section>;
}

function StructuredResultValue({ value, skillMode = false }) {
  const parsed = parseStructuredResult(value);
  if (parsed == null) return <p>Not provided</p>;
  if (Array.isArray(parsed)) {
    if (skillMode && parsed.every((item) => item == null || typeof item !== 'object') &&
        parsed.every((item) => !String(item ?? '').includes(':'))) {
      return <div className="result-skill-tags">{parsed.filter((item) => item != null).map((item, index) => <span key={index}>{String(item)}</span>)}</div>;
    }
    if (skillMode) return <div className="result-skill-groups">
      {parsed.map((item, index) => {
        if (item && typeof item === 'object') return <div className="result-skill-group" key={index}><StructuredResultValue value={item} skillMode /></div>;
        const text = String(item);
        const separator = text.indexOf(':');
        if (separator > 0) return <div className="result-skill-group" key={index}>
          <strong>{text.slice(0, separator).trim()}</strong>
          <SkillTags items={text.slice(separator + 1)} />
        </div>;
        return <span className="result-skill-tag" key={index}>{text}</span>;
      })}
    </div>;
    return <ul className="result-bullet-list">{parsed.map((item, index) => <li key={index}><StructuredResultValue value={item} /></li>)}</ul>;
  }
  if (typeof parsed === 'object') return <div className="result-object-groups">
    {Object.entries(parsed).map(([key, item]) => <div className="result-object-group" key={key}>
      <strong>{formatResultLabel(key)}</strong>
      <StructuredResultValue value={item} skillMode={skillMode} />
    </div>)}
  </div>;
  if (skillMode) return <SkillTags items={parsed} />;
  return <p>{String(parsed)}</p>;
}

function parseStructuredResult(value) {
  if (typeof value !== 'string') return value;
  const text = value.trim();
  if (!(text.startsWith('{') && text.endsWith('}')) && !(text.startsWith('[') && text.endsWith(']'))) return value;
  try { return JSON.parse(text); }
  catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return value;
  }
}

function formatResultLabel(key) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase());
}

function parseFeedback(feedback) {
  try { return JSON.parse(feedback); }
  catch { return { feedback }; }
}

function displayScreeningItems(value) {
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.join(', ');
  } catch {}
  return typeof value === 'string' ? value.trim() : '';
}

function RecruiterWorkspace({ initialView = 'overview' }) {
  const user = JSON.parse(localStorage.getItem('smarthire_user') || '{}');
  const [view, setView] = useState(initialView);
  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState({});
  const [applications, setApplications] = useState([]);
  const [screeningResults, setScreeningResults] = useState([]);
  const [screeningLoading, setScreeningLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [scheduleApplication, setScheduleApplication] = useState(null);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [selectedApplicantPhotoUrl, setSelectedApplicantPhotoUrl] = useState('');
  const [scheduleForm, setScheduleForm] = useState({ scheduledAt: '', timeZone: '', details: '', message: '' });
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState('');
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [notice, setNotice] = useState('');
  const [locationLoading, setLocationLoading] = useState(false);
  const [selectedJobIds, setSelectedJobIds] = useState(() => new Set());
  const [deletingJobs, setDeletingJobs] = useState(false);
  const [form, setForm] = useState(emptyJobForm());
  const [cmdOpen, setCmdOpen] = useState(false);
  const [recruiterPhotoUrl, setRecruiterPhotoUrl] = useState('');
  const [recruiterOverviewField, setRecruiterOverviewField] = useState(null);
  const [fieldsMenuOpen, setFieldsMenuOpen] = useState(true);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCmdOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    api('/api/recruiters/profile')
      .then((profile) => {
        if (!active || !profile?.photoPath) return null;
        return authorizedFetch('/api/recruiters/photo').then(photoResponse);
      })
      .then((blob) => {
        if (!blob || !active) return;
        objectUrl = URL.createObjectURL(blob);
        setRecruiterPhotoUrl(objectUrl);
      })
      .catch(() => {});
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, []);

  function emptyJobForm() {
    return { title: '', description: '', requiredSkills: '', qualification: 'Any qualification', experience: '0 years',
      location: '', employmentType: 'Full time', salaryRange: 'Not disclosed', applicationDeadline: '' };
  }

  async function loadJobs() {
    const data = await api('/api/jobs/mine');
    setJobs(data);
    setSelectedJobIds((current) => new Set([...current].filter((id) => data.some((job) => job.id === id))));
  }

  function useCurrentJobLocation() {
    if (!navigator.geolocation) { setError('Location is not supported by this browser.'); return; }
    setLocationLoading(true); setError('');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}`);
        const place = response.ok ? await response.json() : null;
        const address = place?.address || {};
        const location = [address.city || address.town || address.village || address.county, address.state, address.country]
          .filter(Boolean).join(', ') || `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
        setForm((current) => ({ ...current, location }));
        setNotice('Current job location added. You can edit it before publishing.');
      } catch { setError('Could not identify your current location. Enter it manually.'); }
      finally { setLocationLoading(false); }
    }, (locationError) => {
      setLocationLoading(false);
      setError(locationError.code === 1 ? 'Allow browser location access, then try again.' : 'Could not get your current location.');
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  useEffect(() => {
    Promise.all([loadJobs(), api('/api/analytics/recruiter')])
      .then(([, analytics]) => setStats(analytics))
      .catch((e) => setError(e.message));
  }, []);

  async function openApplicants(job) {
    setSelectedJob(job);
    setView('applicants');
    setError('');
    setNotice('');
    setScreeningResults([]);
    try {
      setApplications(await api(`/api/applications/job/${job.id}`));
    } catch (e) {
      setError(e.message);
    }
  }

  function startEdit(job) {
    setEditingId(job.id);
    setForm({
      title: job.title || '', description: job.description || '',
      requiredSkills: job.requiredSkills || '',
      experience: job.experience || '0 years', location: job.location || '',
      employmentType: job.employmentType || 'Full time',
      qualification: job.qualification || 'Any qualification', salaryRange: job.salaryRange || 'Not disclosed', applicationDeadline: job.applicationDeadline || ''
    });
    setShowForm(true);
    setView('jobs');
  }

  async function saveJob(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      await api(editingId ? `/api/jobs/${editingId}` : '/api/jobs', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify({ ...form, applicationDeadline: form.applicationDeadline || null })
      });
      setNotice(editingId ? 'Job posting updated.' : 'Job posted successfully.');
      setEditingId(null);
      setForm(emptyJobForm());
      setShowForm(false);
      await loadJobs();
      setStats(await api('/api/analytics/recruiter'));
    } catch (e) {
      setError(e.message);
    }
  }

  async function publishChatJobDraft(draft) {
    if (!draft?.readyToPost || !draft.title?.trim() || !draft.description?.trim()) {
      throw new Error('The job needs a title and description before it can be posted.');
    }

    setWarning('');
    const posted = await api('/api/jobs', {
      method: 'POST',
      body: JSON.stringify({
        title: draft.title.trim(),
        description: draft.description.trim(),
        requiredSkills: draft.requiredSkills || '',
        qualification: draft.qualification || 'Any qualification',
        experience: draft.experience || '0 years',
        location: draft.location || '',
        employmentType: draft.employmentType || 'Full time',
        salaryRange: draft.salaryRange || 'Not disclosed',
        applicationDeadline: draft.applicationDeadline || null
      })
    });

    setEditingId(null);
    setShowForm(false);
    setForm(emptyJobForm());
    setView('jobs');
    setNotice(`${posted.title} was posted. You can edit or manage it below.`);
    setError('');
    try {
      await loadJobs();
      setStats(await api('/api/analytics/recruiter'));
    } catch (refreshError) {
      setWarning(`The job was posted, but the list could not refresh: ${refreshError.message}`);
    }
    return posted;
  }

  async function toggleJob(job) {
    try {
      await api(`/api/jobs/${job.id}/status?active=${!job.active}`, { method: 'PATCH' });
      await loadJobs();
    } catch (e) { setError(e.message); }
  }

  async function downloadApplicantResume(application) {
    try {
      const response = await authorizedFetch(`/api/applications/${application.id}/resume`);
      if (!response.ok) throw new Error('Could not download this resume.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a'); link.href = url; link.download = `${application.candidateName}-resume.pdf`; link.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e.message); }
  }

  async function openApplicantDetails(application) {
    setSelectedApplicant(application);
    setSelectedApplicantPhotoUrl('');
    if (!application.candidatePhotoAttached) return;
    try {
      const response = await authorizedFetch(`/api/applications/${application.id}/candidate-photo`);
      if (!response.ok) throw new Error('Could not load the candidate photo.');
      setSelectedApplicantPhotoUrl(URL.createObjectURL(await response.blob()));
    } catch (e) { setError(e.message); }
  }

  function closeApplicantDetails() {
    if (selectedApplicantPhotoUrl) URL.revokeObjectURL(selectedApplicantPhotoUrl);
    setSelectedApplicantPhotoUrl('');
    setSelectedApplicant(null);
  }

  async function deleteJob(job) {
    if (!window.confirm(`Delete "${job.title}"?`)) return;
    setError(''); setNotice('');
    try {
      await api(`/api/jobs/${job.id}`, { method: 'DELETE' });
      setJobs((current) => current.filter((item) => item.id !== job.id));
      setSelectedJobIds((current) => { const next = new Set(current); next.delete(job.id); return next; });
      setNotice('Job posting deleted.');
      setStats(await api('/api/analytics/recruiter'));
    } catch (e) { setError(e.message); }
  }

  function toggleJobSelection(jobId) {
    setSelectedJobIds((current) => {
      const next = new Set(current);
      if (next.has(jobId)) next.delete(jobId); else next.add(jobId);
      return next;
    });
  }

  function selectAllJobs() {
    setSelectedJobIds((current) => current.size === jobs.length ? new Set() : new Set(jobs.map((job) => job.id)));
  }

  async function deleteSelectedJobs() {
    if (!selectedJobIds.size || !window.confirm(`Delete ${selectedJobIds.size} selected job posting${selectedJobIds.size === 1 ? '' : 's'}?`)) return;
    setDeletingJobs(true); setError(''); setNotice('');
    const ids = [...selectedJobIds];
    const results = await Promise.allSettled(ids.map((id) => api(`/api/jobs/${id}`, { method: 'DELETE' })));
    const failed = results.filter((result) => result.status === 'rejected');
    const deletedIds = ids.filter((_, index) => results[index].status === 'fulfilled');
    setJobs((current) => current.filter((job) => !deletedIds.includes(job.id)));
    setSelectedJobIds(new Set());
    if (failed.length) setError(`${failed.length} selected job posting${failed.length === 1 ? '' : 's'} could not be deleted. Refresh and try again.`);
    else setNotice(`${deletedIds.length} job posting${deletedIds.length === 1 ? '' : 's'} deleted successfully.`);
    try { setStats(await api('/api/analytics/recruiter')); } catch {}
    finally { setDeletingJobs(false); }
  }

  async function changeApplicationStatus(applicationId, status) {
    try {
      await api(`/api/applications/${applicationId}/status?status=${status}`, { method: 'PATCH' });
      setApplications(await api(`/api/applications/job/${selectedJob.id}`));
      setError('');
      setWarning('');
      setNotice(status === 'SHORTLISTED' ? 'Candidate shortlisted.' : 'Applicant status updated.');
    } catch (e) { setError(e.message); }
  }

  async function screenApplicants() {
    if (!selectedJob) return;
    setScreeningLoading(true);
    setError('');
    setWarning('');
    setNotice('');
    try {
      const results = await api(`/api/applications/job/${selectedJob.id}/screen`, { method: 'POST' });
      setScreeningResults(results);
      setApplications((current) => current.map((application) => {
        const screening = results.find((result) => result.applicationId === application.id);
        return screening ? { ...application, status: screening.status } : application;
      }));
      const topCandidates = results.filter((result) => result.topRanked);
      const emailFailures = topCandidates.filter((result) => !result.emailSent);
      setNotice(topCandidates.length
        ? `AI screening complete. Automatically shortlisted ${topCandidates.length} top-scoring applicant${topCandidates.length === 1 ? '' : 's'}.`
        : 'AI screening complete. No applicant had enough information to receive a score.');
      setWarning(emailFailures.length
        ? emailFailures[0].emailMessage || 'The top-scoring applicant was shortlisted, but the email could not be sent.'
        : '');
    } catch (e) { setError(e.message); }
    finally { setScreeningLoading(false); }
  }

  function openInterviewScheduler(application) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    setScheduleApplication(application);
    setScheduleForm({
      scheduledAt: application.interviewScheduledAt?.slice(0, 16) || `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}T${String(tomorrow.getHours()).padStart(2, '0')}:${String(tomorrow.getMinutes()).padStart(2, '0')}`,
      timeZone: application.interviewTimeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      details: application.interviewDetails || '',
      message: ''
    });
    setScheduleError('');
    setError('');
    setWarning('');
    setNotice('');
  }

  async function submitInterviewSchedule(event) {
    event.preventDefault();
    if (!scheduleApplication) return;
    setScheduling(true);
    setScheduleError('');
    setNotice('');
    try {
      const scheduleResult = await api(`/api/applications/${scheduleApplication.id}/schedule-interview`, {
        method: 'POST',
        body: JSON.stringify(scheduleForm)
      });
      const updatedApplication = scheduleResult.application;
      setApplications((current) => current.map((application) =>
        application.id === updatedApplication.id ? updatedApplication : application));
      setScheduleApplication(null);
      setNotice(scheduleResult.emailSent
        ? `Interview invitation sent to ${updatedApplication.candidateEmail}.`
        : 'Interview schedule saved and candidate shortlisted.');
      setError('');
      setWarning(scheduleResult.emailSent ? '' : scheduleResult.emailMessage);
    } catch (e) { setScheduleError(e.message); }
    finally { setScheduling(false); }
  }

  const logout = () => { endSession(); };
  const screeningByApplicationId = new Map(screeningResults.map((result) => [result.applicationId, result]));
  const rankedApplications = screeningResults.length
    ? [...applications].sort((a, b) => {
        const scoreA = screeningByApplicationId.get(a.id)?.matchScore;
        const scoreB = screeningByApplicationId.get(b.id)?.matchScore;
        return (scoreB ?? -1) - (scoreA ?? -1);
      })
    : applications;

  const recruiterCommands = [
    { id: 'overview', label: 'Overview', icon: 'bi-speedometer2', hint: 'Dashboard', run: () => setView('overview') },
    { id: 'jobs', label: 'Manage jobs', icon: 'bi-briefcase', hint: 'Jobs', run: () => { setView('jobs'); setShowForm(false); } },
    { id: 'post', label: 'Post a job', icon: 'bi-plus-circle', hint: 'Action', run: () => { setShowForm(true); setEditingId(null); setForm(emptyJobForm()); setView('jobs'); } },
    { id: 'chat', label: 'AI hiring assistant', icon: 'bi-chat-dots', hint: 'AI', run: () => setView('chat') },
    { id: 'profile', label: 'Company profile', icon: 'bi-building', hint: 'Profile', run: () => window.location.assign('/recruiter/profile') },
    { id: 'password', label: 'Change password', icon: 'bi-shield-lock', hint: 'Security', run: () => window.location.assign('/account/password') },
  ];

  return (
    <main className="dashboard recruiter-layout">
      <aside className="dashboard-sidebar">
        <strong className="brand"><span className="brand-symbol" style={{ width: 28, height: 28, fontSize: '0.82rem', borderRadius: 9 }}>S</span>SmartHire</strong>
        <nav>
          <button className={view === 'overview' ? 'active' : ''} onClick={() => setView('overview')}><i className="bi bi-speedometer2" aria-hidden="true" /> Overview</button>
          <button type="button" className="sh-sidebar-group-btn" onClick={() => setFieldsMenuOpen((open) => !open)} aria-expanded={fieldsMenuOpen}>
            <span>Recruiter Fields</span>
            <i className={`bi ${fieldsMenuOpen ? 'bi-chevron-up' : 'bi-chevron-down'}`} aria-hidden="true" />
          </button>
          {fieldsMenuOpen && <>
            <button className={view === 'jobs' && !showForm ? 'active' : ''} onClick={() => { setView('jobs'); setShowForm(false); }}><i className="bi bi-briefcase" aria-hidden="true" /> Manage jobs</button>
            <button className={view === 'jobs' && showForm ? 'active' : ''} onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyJobForm()); setView('jobs'); }}><i className="bi bi-plus-circle" aria-hidden="true" /> Post a job</button>
            <button className={view === 'chat' ? 'active' : ''} onClick={() => setView('chat')}><i className="bi bi-chat-dots" aria-hidden="true" /> AI hiring assistant</button>
            <Link to="/recruiter/profile"><i className="bi bi-building" aria-hidden="true" /> My profile</Link>
          </>}
          <Link to="/account/password"><i className="bi bi-shield-lock" aria-hidden="true" /> Change password</Link>
        </nav>
        <div className="sidebar-account">
          <span>Signed in as</span>
          <strong>{user.name || user.email || 'Recruiter'}</strong>
          <small>Recruiter</small>
        </div>
        <button className="signout-button" onClick={logout}><i className="bi bi-box-arrow-right" aria-hidden="true" /> Sign out</button>
      </aside>
      <section className="dashboard-main recruiter-main">
        <header>
          <div>
            <p>Recruiter workspace</p>
            <h1>{view === 'applicants' ? `Applicants · ${selectedJob?.title || ''}` : view === 'jobs' ? 'Manage job postings' : view === 'chat' ? 'Hiring assistant' : 'Overview'}</h1>
          </div>
          <div className="dashboard-header-actions">
            <ThemeToggle compact />
            <button type="button" className="sh-cmd-trigger" onClick={() => setCmdOpen(true)} aria-label="Open command palette">
              <i className="bi bi-search" aria-hidden="true" /> Search <kbd>⌘K</kbd>
            </button>
            <ConnectionBadge />
            <Link to="/recruiter/profile" className={`avatar profile-avatar-button recruiter-profile-avatar${recruiterPhotoUrl ? ' has-photo' : ''}`} aria-label="Open my profile" title="Open my profile">
              {recruiterPhotoUrl ? <img src={recruiterPhotoUrl} alt={`${user.name || 'Recruiter'} profile`} /> : (user.name?.[0] || 'R')}
            </Link>
          </div>
        </header>
        <ToastIsland message={notice} tone={warning ? 'error' : 'success'} onClose={() => setNotice('')} />
        {error && <div className="notice error-notice" role="alert">{error}</div>}
        {warning && <div className="notice warning-notice" role="status">{warning}</div>}
        {notice && <div className={`notice ${warning ? 'warning-notice' : 'success-notice'}`} role="status">{notice}</div>}

        {view === 'overview' && <>
          <section className="dashboard-welcome">
            <div><p className="eyebrow">HIRING COMMAND CENTER</p><h2>Welcome back, {(user.name || 'Recruiter').trim().split(/\s+/)[0]}</h2><p>Click any metric field below to inspect recent postings or jump directly into a workflow.</p></div>
            <button className="primary-button compact-button" onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyJobForm()); setView('jobs'); }}>+ Post a job</button>
          </section>
          <div className="sh-field-grid">
            {[
              ['postings', 'Your job postings', stats.totalJobs ?? 0, 'Click to view postings', 'bi-briefcase'],
              ['applications', 'Applications received', stats.totalApplications ?? 0, 'Click to open jobs & applicants', 'bi-people'],
              ['shortlisted', 'Shortlisted', stats.shortlistedCandidates ?? 0, 'Click to review candidates', 'bi-person-check'],
              ['rejected', 'Rejected', stats.rejectedCandidates ?? 0, 'Click to view postings', 'bi-person-x']
            ].map(([key, label, value, hint, icon]) => (
              <button
                key={key}
                type="button"
                className={`sh-field-card${recruiterOverviewField === key ? ' is-active' : ''}`}
                onClick={() => setRecruiterOverviewField((current) => (current === key ? null : key))}
              >
                <span className="sh-field-card-icon"><i className={`bi ${icon}`} aria-hidden="true" /></span>
                <span className="sh-field-card-copy">
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>{recruiterOverviewField === key ? 'Showing below · Click to hide' : hint}</small>
                </span>
              </button>
            ))}
          </div>
          {recruiterOverviewField && (
            <section className="panel">
              <div className="section-heading"><h2>Recent job postings</h2><button className="text-button" onClick={() => setView('jobs')}>View all</button></div>
              {jobs.length ? jobs.slice(0, 5).map((job) => (
                <JobRow key={job.id} job={job} onApplicants={openApplicants} onEdit={startEdit} onToggle={toggleJob} onDelete={deleteJob} />
              )) : <p className="empty-state">You haven’t posted any jobs yet. Create your first job posting to get started.</p>}
            </section>
          )}
        </>}

        {view === 'jobs' && <>
          <div className="section-heading page-actions">
            <p>Review and update your openings and applicants.</p>
            {!showForm && <button className="primary-button compact-button" onClick={() => { setEditingId(null); setForm(emptyJobForm()); setShowForm(true); }}>+ Post a job</button>}
          </div>
          {showForm && <form className="panel job-form recruiter-posting-form" onSubmit={saveJob}>
            <div className="posting-form-heading"><div><p className="eyebrow">OPENING DETAILS</p><h2>{editingId ? 'Edit job posting' : 'Create a job posting'}</h2><p>Clear fields help candidates find and match with your role.</p></div><span className="posting-form-badge">{editingId ? 'Editing' : 'New opening'}</span></div>
            <div className="form-grid">
              <label>Job title<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Java Full Stack Developer" required /></label>
              <label>Job location<input value={form.location} onChange={e=>setForm({...form,location:e.target.value})} placeholder="City, state, country or Remote" /></label>
              <div className="location-action-field job-location-action"><span>Live location</span><button type="button" className="secondary-button compact-button" onClick={useCurrentJobLocation} disabled={locationLoading}>{locationLoading ? 'Finding location…' : 'Use my current location'}</button><small>Your browser asks permission before sharing the location.</small></div>
              <label>Employment type<select value={form.employmentType} onChange={e=>setForm({...form,employmentType:e.target.value})}><option>Full time</option><option>Part time</option><option>Contract</option><option>Internship</option><option>Freelance</option></select></label>
              <label>Experience level
                <input list="experience-level-options" value={form.experience} onChange={e=>setForm({...form,experience:e.target.value})} placeholder="e.g. 2–4 years" />
                <datalist id="experience-level-options">
                  <option value="0 years" />
                  <option value="1 year" />
                  <option value="2 years" />
                  <option value="3 years" />
                  <option value="4 to 6 years" />
                  <option value="7+ years" />
                </datalist>
              </label>
              <label>Required skills<input value={form.requiredSkills} onChange={e=>setForm({...form,requiredSkills:e.target.value})} placeholder="Java, Spring Boot, SQL" /></label>
              <label>Qualifications<select value={form.qualification} onChange={e=>setForm({...form,qualification:e.target.value})}><option>Any qualification</option><option>10th / High school</option><option>Diploma</option><option>ITI</option><option>BCA</option><option>B.Sc</option><option>B.Tech / BE</option><option>MCA</option><option>M.Tech / ME</option><option>MBA</option><option>Any bachelor’s degree</option><option>Any master’s degree</option></select></label>
              <label>Salary range<select value={form.salaryRange} onChange={e=>setForm({...form,salaryRange:e.target.value})}><option>Not disclosed</option><option>₹2–3 LPA</option><option>₹3–5 LPA</option><option>₹5–8 LPA</option><option>₹8–12 LPA</option><option>₹12–18 LPA</option><option>₹18+ LPA</option><option>Hourly / negotiable</option></select></label>
              <label>Application deadline<input type="date" value={form.applicationDeadline} onChange={e=>setForm({...form,applicationDeadline:e.target.value})} /></label>
              <label className="full-width">Job description<textarea rows="5" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Describe responsibilities, the role, and what candidates will work on." required /></label>
            </div>
            <div className="form-actions">
              <button className="primary-button compact-button" type="submit">{editingId ? 'Save job changes' : 'Publish opening'}</button>
              <button className="secondary-button compact-button" type="button" onClick={()=>{setShowForm(false);setEditingId(null);setForm(emptyJobForm());}}>Cancel</button>
            </div>
          </form>}
          <section className="panel recruiter-job-list">
            <div className="recruiter-job-list-heading"><div><h2>Your postings <span className="count-badge">{jobs.length}</span></h2><p>Select openings to delete multiple postings at once.</p></div>{jobs.length > 0 && <div className="bulk-job-actions"><select className="bulk-job-picker" multiple value={[...selectedJobIds].map(String)} onChange={event => setSelectedJobIds(new Set([...event.target.selectedOptions].map((option) => Number(option.value))))} aria-label="Select job postings to delete">{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select><button type="button" className="secondary-button compact-button" onClick={selectAllJobs}>{selectedJobIds.size === jobs.length ? 'Clear selection' : 'Select all'}</button><button type="button" className="danger-button compact-button" disabled={!selectedJobIds.size || deletingJobs} onClick={deleteSelectedJobs}>{deletingJobs ? 'Deleting…' : `Delete selected${selectedJobIds.size ? ` (${selectedJobIds.size})` : ''}`}</button></div>}</div>
            {jobs.length ? jobs.map((job) => <JobRow key={job.id} job={job} onApplicants={openApplicants} onEdit={startEdit} onToggle={toggleJob} onDelete={deleteJob} />) : <p className="empty-state">No job postings yet. Use “Post a job” to add your first opening.</p>}
          </section>
        </>}

        {view === 'applicants' && <section className="panel">
          <div className="section-heading applicant-screening-heading">
            <div><h2>Applicants <span className="count-badge">{applications.length}</span></h2><p className="muted-copy">AI screening automatically shortlists and emails the highest-scoring applicant(s); HR can schedule interview times afterward.</p></div>
            <div className="applicant-screening-actions">
              <button className="primary-button compact-button" disabled={!applications.length || screeningLoading} onClick={screenApplicants}>{screeningLoading ? 'Screening resumes…' : screeningResults.length ? 'Run screening again' : 'Screen, shortlist & email top match'}</button>
              <button className="text-button" onClick={()=>setView('jobs')}>Back to jobs</button>
            </div>
          </div>
          {screeningResults.length > 0 && <p className="screening-advisory">AI scores are recommendations, not hiring decisions. Applicants with unreadable resumes or insufficient profile details are flagged for manual review.</p>}
          {applications.length ? <div className="applicant-list">{rankedApplications.map((application) => {
            const screening = screeningByApplicationId.get(application.id);
            return (
            <article className="applicant-row" key={application.id}>
              <div className="applicant-details"><strong>{application.candidateName}</strong><p>{application.candidateEmail}</p><small>{application.candidateSkills || 'No skills listed'} · Applied {new Date(application.appliedAt).toLocaleDateString()}</small><p className="application-note">{application.method === 'WITH_RESUME' ? 'Applied with resume' : 'Applied manually'}{application.coverLetter ? ` · ${application.coverLetter}` : ''}</p>
                {screening && <div className="applicant-screening-result">
                  <strong>{screening.matchScore == null ? 'Match score unavailable' : `${screening.matchScore}% job match`}</strong>
                  <span>Based on: {screening.screeningBasis}</span>
                  <span><b>Matched skills:</b> {displayScreeningItems(screening.matchingSkills) || 'No matching required skills identified'}</span>
                  <span><b>Missing skills:</b> {displayScreeningItems(screening.missingSkills) || 'No missing required skills identified'}</span>
                  {screening.recommendations && <span><b>Recommendation:</b> {screening.recommendations}</span>}
                  {screening.topRanked && <span className="top-ranked-notice"><b>Top score:</b> {screening.emailSent ? 'shortlisted email sent' : `shortlisted; ${screening.emailMessage || 'email not sent'}`}</span>}
                </div>}
                {application.interviewScheduledAt && <p className="scheduled-interview-note"><strong>Interview scheduled</strong><span>{application.interviewScheduledAt.replace('T', ' ')} ({application.interviewTimeZone})</span><span>{application.interviewDetails}</span></p>}
              </div>
              <div className="applicant-controls">
                <button className="text-button" onClick={()=>openApplicantDetails(application)}>View profile</button>
                {application.resumeAttached && <button className="text-button" onClick={()=>downloadApplicantResume(application)}>Download resume</button>}
                {screening?.matchScore != null && application.status !== 'SHORTLISTED' && <button className="text-button" onClick={()=>changeApplicationStatus(application.id,'SHORTLISTED')}>Shortlist</button>}
                <select aria-label={`Status for ${application.candidateName}`} value={application.status} onChange={e=>changeApplicationStatus(application.id,e.target.value)}>
                  <option value="APPLIED">Applied</option><option value="UNDER_REVIEW">Under review</option><option value="SHORTLISTED">Shortlisted</option><option value="REJECTED">Rejected</option><option value="SELECTED">Selected</option>
                </select>
                {application.status === 'SHORTLISTED' && <button className="text-button schedule-interview-action" onClick={()=>openInterviewScheduler(application)}>{application.interviewScheduledAt ? 'Reschedule & send email' : 'Schedule interview'}</button>}
              </div>
            </article>
          );})}</div> : <p className="empty-state">No applications received for this job yet.</p>}
        </section>}

        {view === 'chat' && <ChatDesk role="RECRUITER" onPublishJobDraft={publishChatJobDraft} />}
      </section>
      {scheduleApplication && <div className="modal-backdrop" role="presentation" onClick={(event)=>{if(event.target===event.currentTarget && !scheduling)setScheduleApplication(null);}}>
        <form className="apply-modal interview-schedule-modal" role="dialog" aria-modal="true" aria-labelledby="schedule-interview-title" onSubmit={submitInterviewSchedule}>
          <button type="button" className="modal-close" aria-label="Close" disabled={scheduling} onClick={()=>setScheduleApplication(null)}>×</button>
          <p className="eyebrow">SHORTLISTED CANDIDATE</p>
          <h2 id="schedule-interview-title">{scheduleApplication.interviewScheduledAt ? 'Reschedule interview' : 'Schedule an interview'}</h2>
          <p className="muted-copy">This saves the interview details and shortlists the candidate. If SMTP is configured, an invitation will also be emailed to <strong>{scheduleApplication.candidateEmail}</strong>.</p>
          {scheduleError && <p className="notice error-notice schedule-error" role="alert">{scheduleError}</p>}
          <label className="schedule-form-field">Date and time<input type="datetime-local" value={scheduleForm.scheduledAt} onChange={e=>setScheduleForm({...scheduleForm,scheduledAt:e.target.value})} required /></label>
          <label className="schedule-form-field">Time zone<input value={scheduleForm.timeZone} onChange={e=>setScheduleForm({...scheduleForm,timeZone:e.target.value})} placeholder="e.g. Asia/Kolkata" required /></label>
          <label className="schedule-form-field">Meeting location or link<textarea rows="2" value={scheduleForm.details} onChange={e=>setScheduleForm({...scheduleForm,details:e.target.value})} placeholder="Office address, video meeting link, or phone details" maxLength="1000" required /></label>
          <label className="schedule-form-field">Message to candidate <span className="optional-label">Optional</span><textarea rows="3" value={scheduleForm.message} onChange={e=>setScheduleForm({...scheduleForm,message:e.target.value})} placeholder="Add any preparation details or a note" maxLength="2000" /></label>
          <div className="form-actions"><button className="primary-button compact-button" disabled={scheduling}>{scheduling ? 'Sending invitation…' : 'Send interview invitation'}</button><button type="button" className="secondary-button compact-button" disabled={scheduling} onClick={()=>setScheduleApplication(null)}>Cancel</button></div>
        </form>
      </div>}
      {selectedApplicant && <div className="modal-backdrop" role="presentation" onClick={(event)=>{if(event.target===event.currentTarget)closeApplicantDetails();}}>
        <section className="apply-modal applicant-profile-modal" role="dialog" aria-modal="true" aria-labelledby="candidate-profile-title">
          <button type="button" className="modal-close" aria-label="Close" onClick={closeApplicantDetails}>×</button>
          <p className="eyebrow">CANDIDATE PROFILE</p>
          <div className="candidate-profile-heading"><div className="profile-photo-preview">{selectedApplicantPhotoUrl ? <img src={selectedApplicantPhotoUrl} alt={`${selectedApplicant.candidateName} profile`} /> : <span>{selectedApplicant.candidateName?.[0] || 'C'}</span>}</div><div><h2 id="candidate-profile-title">{selectedApplicant.candidateName}</h2><p>{selectedApplicant.candidateEmail}</p></div></div>
          <div className="candidate-profile-details">
            <p><b>Phone:</b> {selectedApplicant.candidatePhone || 'Not provided'}</p><p><b>Location:</b> {selectedApplicant.candidateLocation || 'Not provided'}</p><p><b>Education:</b> {selectedApplicant.candidateEducation || 'Not provided'}</p><p><b>Skills:</b> {selectedApplicant.candidateSkills || 'Not provided'}</p><p><b>Experience:</b> {selectedApplicant.candidateExperience || 'Not provided'}</p><p><b>Professional summary:</b> {selectedApplicant.candidateProfessionalSummary || 'Not provided'}</p>
          </div>
          <div className="form-actions">{selectedApplicant.resumeAttached && <button className="secondary-button compact-button" onClick={()=>downloadApplicantResume(selectedApplicant)}>Download resume</button>}<button className="primary-button compact-button" onClick={closeApplicantDetails}>Close</button></div>
        </section>
      </div>}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} actions={recruiterCommands} />
      <RadialContextDial actions={[
        { id: 'post', label: 'Post a job', icon: 'bi-plus-circle', run: () => { setShowForm(true); setEditingId(null); setForm(emptyJobForm()); setView('jobs'); } },
        { id: 'chat', label: 'AI Assistant', icon: 'bi-chat-dots', run: () => setView('chat') },
        { id: 'jobs', label: 'Manage Jobs', icon: 'bi-briefcase', run: () => setView('jobs') },
      ]} />
      <nav className="sh-notch-dock" aria-label="Mobile quick navigation">
        <button type="button" className={view === 'overview' ? 'active' : ''} onClick={() => setView('overview')}><i className="bi bi-speedometer2" />Home</button>
        <button type="button" className={view === 'jobs' ? 'active' : ''} onClick={() => { setView('jobs'); setShowForm(false); }}><i className="bi bi-briefcase" />Jobs</button>
        <button type="button" className={view === 'chat' ? 'active' : ''} onClick={() => setView('chat')}><i className="bi bi-chat-dots" />AI</button>
        <Link to="/recruiter/profile"><i className="bi bi-building" />Company</Link>
      </nav>
    </main>
  );
}

function JobRow({ job, selected = false, onSelect, onApplicants, onEdit, onToggle, onDelete }) {
  return (
    <article className={`managed-job-row${selected ? ' selected' : ''}`}>
      {onSelect && <label className="job-select-control"><input type="checkbox" checked={selected} onChange={() => onSelect(job.id)} aria-label={`Select ${job.title}`} /><span>Select</span></label>}
      <div className="managed-job-info">
        <strong>{job.title}</strong>
        <p>{job.location || 'Location not specified'} · {job.employmentType || 'Employment type not specified'} · {job.experience || 'Experience not specified'}</p>
        <span className={job.active ? 'status-pill active-pill' : 'status-pill inactive-pill'}>{job.active ? 'Active' : 'Inactive'}</span>
      </div>
      <div className="job-actions">
        <button className="text-button" onClick={() => onApplicants(job)}>Applicants</button>
        <button className="text-button" onClick={() => onEdit(job)}>Edit</button>
        <button className="text-button" onClick={() => onToggle(job)}>{job.active ? 'Deactivate' : 'Activate'}</button>
        <button className="text-button delete-action" onClick={() => onDelete(job)}>Delete</button>
      </div>
    </article>
  );
}

function Protected({ role, children }) {
  const user=JSON.parse(localStorage.getItem('smarthire_user')||'null');
  if(!localStorage.getItem('smarthire_token')||!user) return <Navigate to="/login" replace />;
  return user.role===role?children:<Navigate to="/login?reason=role" replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/account/password" element={<ChangePasswordPage />} />
        <Route path="/candidate" element={
          <Protected role="CANDIDATE"><CandidateWorkspace /></Protected>
        } />
        <Route path="/candidate/jobs" element={
          <Protected role="CANDIDATE"><CandidateWorkspace initialView="jobs" /></Protected>
        } />
        <Route path="/candidate/profile" element={<Protected role="CANDIDATE"><CandidateWorkspace initialView="profile" /></Protected>} />
        <Route path="/candidate/resume" element={<Protected role="CANDIDATE"><CandidateWorkspace initialView="resume" /></Protected>} />
        <Route path="/candidate/applications" element={<Protected role="CANDIDATE"><CandidateWorkspace initialView="applications" /></Protected>} />
        <Route path="/candidate/ai/job-matching" element={<Protected role="CANDIDATE"><CandidateWorkspace initialView="matching" /></Protected>} />
        <Route path="/candidate/interview-prep" element={<Protected role="CANDIDATE"><CandidateWorkspace initialView="questions" /></Protected>} />
        <Route path="/candidate/resume-improvement" element={<Protected role="CANDIDATE"><CandidateWorkspace initialView="improve" /></Protected>} />
        <Route path="/candidate/mock-interviews" element={<Protected role="CANDIDATE"><CandidateWorkspace initialView="mock" /></Protected>} />
        <Route path="/candidate/interview-history" element={<Protected role="CANDIDATE"><CandidateWorkspace initialView="history" /></Protected>} />
        <Route path="/candidate/chat" element={<Protected role="CANDIDATE"><CandidateWorkspace initialView="chat" /></Protected>} />
        <Route path="/recruiter" element={
          <Protected role="RECRUITER"><RecruiterWorkspace /></Protected>
        } />
        <Route path="/recruiter/jobs" element={
          <Protected role="RECRUITER"><RecruiterWorkspace initialView="jobs" /></Protected>
        } />
        <Route path="/recruiter/applicants" element={
          <Protected role="RECRUITER"><RecruiterWorkspace initialView="jobs" /></Protected>
        } />
        <Route path="/recruiter/profile" element={<Protected role="RECRUITER"><RecruiterProfilePage /></Protected>} />
        <Route path="/recruiter/chat" element={<Protected role="RECRUITER"><RecruiterWorkspace initialView="chat" /></Protected>} />
        <Route path="/admin" element={
          <Protected role="ADMIN"><Dashboard role="ADMIN" /></Protected>
        } />
        <Route path="/admin/users" element={
          <Protected role="ADMIN"><Dashboard role="ADMIN" /></Protected>
        } />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Routes>
    </BrowserRouter>
    </ThemeProvider>
  );
}
