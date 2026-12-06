import { useId, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { draft, services, site } from '../content/site';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { PageHead } from '../components/sections/PageHead';
import { Mark3D } from '../components/three/Mark3D';
import { Eyebrow, Socials } from '../components/ui/Primitives';
import '../styles/pages.css';

type Fields = { name: string; email: string; company: string; service: string; message: string };
type Errors = Partial<Record<keyof Fields, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = 'Please tell us your name.';
  if (!EMAIL.test(f.email.trim())) e.email = 'Please enter a valid email address.';
  if (f.message.trim().length < 10) e.message = 'A few more words, please (at least 10 characters).';
  return e;
}

/*
 * No backend and no paid API: the validated form composes an email in the visitor's own mail app.
 * The address is a placeholder until Studio81 confirms the real one (content/site.ts).
 */
export function Contact() {
  const root = useRef<HTMLDivElement>(null);
  const [params] = useSearchParams();
  const pre = services.find((s) => s.slug === params.get('service'))?.slug ?? '';
  const [f, setF] = useState<Fields>({ name: '', email: '', company: '', service: pre, message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);
  const id = useId();
  usePageMeta('Contact', 'Start a project with Studio81 Marketing. Tell us where your brand is today and where you want it to go.');
  useReveals(root);

  const set = (k: keyof Fields) => (v: string) => {
    const next = { ...f, [k]: v };
    setF(next);
    if (touched) setErrors(validate(next));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validate(f);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    const svc = services.find((s) => s.slug === f.service)?.name || 'Not sure yet';
    const subject = `New project enquiry — ${f.name.trim()}${f.company.trim() ? ` (${f.company.trim()})` : ''}`;
    const lines = [`Name: ${f.name.trim()}`, `Email: ${f.email.trim()}`];
    if (f.company.trim()) lines.push(`Company: ${f.company.trim()}`);
    lines.push(`Interested in: ${svc}`, '', f.message.trim());
    const body = lines.join('\n');
    const to = site.email.href.replace(/^mailto:/, '');
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const field = (k: keyof Fields, label: string, opts: { type?: string; textarea?: boolean; required?: boolean; auto?: string } = {}) => {
    const err = errors[k];
    const fid = `${id}-${k}`;
    const common = {
      id: fid,
      name: k,
      value: f[k],
      onChange: (ev: { target: { value: string } }) => set(k)(ev.target.value),
      'aria-invalid': err ? true : undefined,
      'aria-describedby': err ? `${fid}-err` : undefined,
      required: opts.required,
      autoComplete: opts.auto,
      placeholder: ' ',
    };
    return (
      <div className={`field${err ? ' has-error' : ''}${opts.textarea ? ' field--area' : ''}`} data-reveal>
        {opts.textarea ? <textarea rows={5} {...common} /> : <input type={opts.type ?? 'text'} {...common} />}
        <label htmlFor={fid}>
          {label}
          {opts.required && <span aria-hidden="true"> *</span>}
        </label>
        <span className="field__line" aria-hidden="true" />
        {err && (
          <p id={`${fid}-err`} className="field__err" role="alert">
            {err}
          </p>
        )}
      </div>
    );
  };

  return (
    <div ref={root} className="page page--contact">
      <PageHead
        index="04"
        eyebrow="Contact"
        title={
          <>
            Let’s <em>talk.</em>
          </>
        }
        lead={draft.contactLead}
        leadPlaceholder
        art={<Mark3D text="hello." />}
      />

      <section className="contact section theme-light" data-theme="light" aria-label="Contact form and details">
        <div className="container contact__grid">
          <form className="contact__form" noValidate onSubmit={submit} aria-describedby={`${id}-note`}>
            <Eyebrow index="01">Start a project</Eyebrow>
            <div className="contact__row">
              {field('name', 'Your name', { required: true, auto: 'name' })}
              {field('email', 'Email', { type: 'email', required: true, auto: 'email' })}
            </div>
            <div className="contact__row">
              {field('company', 'Company', { auto: 'organization' })}
              <div className="field field--select" data-reveal>
                <select id={`${id}-service`} name="service" value={f.service} onChange={(e) => set('service')(e.target.value)}>
                  <option value="">Not sure yet</option>
                  {services.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <label htmlFor={`${id}-service`} className="is-up">
                  Interested in
                </label>
                <span className="field__line" aria-hidden="true" />
              </div>
            </div>
            {field('message', 'Tell us about your brand and your goals', { textarea: true, required: true })}
            <div className="contact__submit" data-reveal>
              <button type="submit" className="pill pill--solid pill--lg">
                Compose email <span className="arrow">→</span>
              </button>
              <p id={`${id}-note`} className="contact__note">
                Opens your email app with your message filled in. Nothing is stored on this site.
              </p>
            </div>
            <p className="contact__status" role="status" aria-live="polite">
              {sent && (
                <>
                  Your email app should open now. If it doesn’t, write to{' '}
                  <a className="link-line" href={site.email.href} data-placeholder>
                    {site.email.label}
                  </a>
                  .
                </>
              )}
            </p>
          </form>

          <aside className="contact__info" aria-label="Contact details">
            <Eyebrow index="02">Direct</Eyebrow>
            <dl className="contact__dl">
              <div data-reveal>
                <dt className="label label--muted">Email</dt>
                <dd>
                  <a className="link-line" href={site.email.href} data-placeholder>
                    {site.email.label}
                  </a>
                </dd>
              </div>
              <div data-reveal>
                <dt className="label label--muted">Phone</dt>
                <dd>
                  <a className="link-line" href={site.phone.href} data-placeholder>
                    {site.phone.label}
                  </a>
                </dd>
              </div>
              <div data-reveal>
                <dt className="label label--muted">Studio</dt>
                <dd data-placeholder>{site.location.label}</dd>
              </div>
              <div data-reveal>
                <dt className="label label--muted">Hours</dt>
                <dd data-placeholder>{site.hours.label}</dd>
              </div>
              <div data-reveal>
                <dt className="label label--muted">Follow</dt>
                <dd>
                  <Socials className="contact__social" />
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>
    </div>
  );
}
