import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash } from '@phosphor-icons/react'
import { Faceplate } from '../components/Faceplate'
import { CASE_BY_ID, MODULE_BY_SLUG, euro } from '../data/modules'
import { cartCount, nameOf, priceOf, useStore, type CartLine } from '../state/store'
import { PageHead } from '../components/PageHead'
import '../styles/order.css'

type Step = 'cart' | 'details' | 'review' | 'done'

interface Details {
  name: string
  email: string
  address: string
  city: string
  postcode: string
  country: string
  shipping: 'standard' | 'express'
}

const EMPTY: Details = { name: '', email: '', address: '', city: '', postcode: '', country: '', shipping: 'standard' }
const COUNTRIES = ['Austria', 'Belgium', 'Denmark', 'Finland', 'France', 'Germany', 'Ireland', 'Italy', 'Netherlands', 'Norway', 'Portugal', 'Spain', 'Sweden', 'Switzerland', 'United Kingdom']
const FREE_OVER = 600
const DRAFT = 'halyard:checkout'

const LABELS: Record<keyof Omit<Details, 'shipping'>, string> = {
  name: 'Full name',
  email: 'Email',
  address: 'Street address',
  city: 'Town or city',
  postcode: 'Postcode',
  country: 'Country',
}

function check(d: Details) {
  const e: Partial<Record<keyof Details, string>> = {}
  if (d.name.trim().length < 2) e.name = 'Enter the name the parcel should be addressed to.'
  if (!d.email.trim()) e.email = 'Enter an email so we can send tracking.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = 'That email is missing something, like the part after the @.'
  if (d.address.trim().length < 4) e.address = 'Enter a street and number.'
  if (!d.city.trim()) e.city = 'Enter a town or city.'
  if (d.postcode.trim().length < 3) e.postcode = 'Enter a postcode, at least three characters.'
  if (!d.country) e.country = 'Choose where to ship.'
  return e
}

const loadDraft = (): Details => {
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') }
  } catch {
    return EMPTY
  }
}

export default function Order() {
  const { state, dispatch } = useStore()
  const [step, setStep] = useState<Step>('cart')
  const [details, setDetails] = useState<Details>(loadDraft)
  const [placed, setPlaced] = useState<{ ref: string; lines: CartLine[]; total: number; details: Details } | null>(null)
  const head = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(details))
    } catch {
      /* draft stays in memory */
    }
  }, [details])

  // move focus to the step heading so screen readers and keyboards follow the flow
  useEffect(() => {
    head.current?.focus()
    window.scrollTo({ top: 0 })
  }, [step])

  const subtotal = state.cart.reduce((n, l) => n + priceOf(l.sku) * l.qty, 0)
  const shippingCost = details.shipping === 'express' ? 29 : subtotal >= FREE_OVER ? 0 : 12
  const total = subtotal + shippingCost

  if (step === 'done' && placed) return <Done placed={placed} headRef={head} />

  const steps: { id: Step; label: string }[] = [
    { id: 'cart', label: 'Your order' },
    { id: 'details', label: 'Shipping' },
    { id: 'review', label: 'Review' },
  ]
  const at = steps.findIndex((s) => s.id === step)

  return (
    <div className="order page-enter">
      <PageHead
        titleRef={head}
        title={step === 'cart' ? 'Your order' : step === 'details' ? 'Where should it go?' : 'Check and place'}
        lede={state.cart.length ? 'Three short steps. Nothing is charged; the shop is part of the concept.' : 'Your order is empty for now.'}
        fields={[
          ['Sheet', 'Order'],
          ['Items', `${cartCount(state.cart)}`],
          ['Subtotal', euro(subtotal)],
        ]}
      />
      <div className="wrap">
      <div className="order__head">
        {state.cart.length > 0 && (
          <ol className="stepper" aria-label="Checkout progress">
            {steps.map((s, i) => (
              <li key={s.id} data-state={i < at ? 'done' : i === at ? 'current' : 'todo'} aria-current={i === at ? 'step' : undefined}>
                {i < at ? (
                  <button className="stepper__btn" onClick={() => setStep(s.id)}>
                    {s.label}
                  </button>
                ) : (
                  <span>{s.label}</span>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      {state.cart.length === 0 ? (
        <div className="order__empty sheet-grid">
          <h2 className="display">Nothing to ship yet.</h2>
          <p>Build a case and send it here, or add single modules from their pages.</p>
          <div className="order__empty-actions">
            <Link to="/build" className="btn">
              Build a case
            </Link>
            <Link to="/modules" className="btn btn--ghost">
              Browse modules
            </Link>
          </div>
        </div>
      ) : (
        <div className="order__grid">
          <div className="order__main">
            {step === 'cart' && <Cart lines={state.cart} onQty={(sku, qty) => dispatch({ type: 'cart/set', sku, qty })} onRemove={(sku) => dispatch({ type: 'cart/remove', sku })} />}
            {step === 'details' && <DetailsForm value={details} onChange={setDetails} subtotal={subtotal} onDone={() => setStep('review')} />}
            {step === 'review' && (
              <Review
                details={details}
                lines={state.cart}
                total={total}
                onEdit={() => setStep('details')}
                onPlaced={(ref) => {
                  setPlaced({ ref, lines: state.cart, total, details })
                  dispatch({ type: 'cart/clear' })
                  try {
                    sessionStorage.removeItem(DRAFT)
                  } catch {
                    /* ignore */
                  }
                  setStep('done')
                }}
              />
            )}
          </div>
          <aside className="order__sum" aria-label="Order total">
            <dl>
              <div>
                <dt>Subtotal</dt>
                <dd className="num">{euro(subtotal)}</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd className="num">{step === 'cart' ? (subtotal >= FREE_OVER ? 'Free' : 'From €12') : shippingCost === 0 ? 'Free' : euro(shippingCost)}</dd>
              </div>
              <div className="order__total">
                <dt>Total</dt>
                <dd className="num">{euro(step === 'cart' ? subtotal + (subtotal >= FREE_OVER ? 0 : 12) : total)}</dd>
              </div>
            </dl>
            <p className="order__fine">Prices include VAT. Standard shipping is free over {euro(FREE_OVER)}.</p>
            {step === 'cart' && (
              <button className="btn" onClick={() => setStep('details')}>
                Continue to shipping
              </button>
            )}
          </aside>
        </div>
      )}
      </div>
    </div>
  )
}

function Thumb({ sku }: { sku: string }) {
  const m = MODULE_BY_SLUG[sku]
  if (m) return <Faceplate module={m} className="line__thumb" />
  const c = CASE_BY_ID[sku]
  return (
    <svg className="line__case" viewBox="0 0 56 40" aria-hidden>
      <rect x="1" y="1" width="54" height="38" fill="var(--paper-3)" stroke="var(--ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <rect x="5" y="5" width="46" height="30" fill="var(--paper-2)" stroke="var(--ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1={5 + i * 3.8} x2={5 + i * 3.8} y1="35" y2={i % 4 === 0 ? 30 : 32} stroke="var(--print)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      ))}
      <text x="28" y="23" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="9" fill="var(--ink)">
        {c?.hp} HP
      </text>
    </svg>
  )
}

function Cart({ lines, onQty, onRemove }: { lines: CartLine[]; onQty: (sku: string, q: number) => void; onRemove: (sku: string) => void }) {
  return (
    <ul className="lines">
      {lines.map((l) => (
        <li key={l.sku} className="line">
          <Thumb sku={l.sku} />
          <div className="line__text">
            <span className="line__name">{nameOf(l.sku)}</span>
            <span className="line__each mono">{euro(priceOf(l.sku))} each</span>
          </div>
          <div className="qty" role="group" aria-label={`Quantity of ${nameOf(l.sku)}`}>
            <button className="icon-btn" aria-label="One fewer" onClick={() => onQty(l.sku, l.qty - 1)} disabled={l.qty <= 1}>
              <Minus size={14} />
            </button>
            <span className="mono" aria-live="polite">
              {l.qty}
            </span>
            <button className="icon-btn" aria-label="One more" onClick={() => onQty(l.sku, l.qty + 1)} disabled={l.qty >= 9}>
              <Plus size={14} />
            </button>
          </div>
          <span className="line__price num">{euro(priceOf(l.sku) * l.qty)}</span>
          <button className="icon-btn" aria-label={`Remove ${nameOf(l.sku)}`} onClick={() => onRemove(l.sku)}>
            <Trash size={16} />
          </button>
        </li>
      ))}
    </ul>
  )
}

function DetailsForm({ value, onChange, subtotal, onDone }: { value: Details; onChange: (d: Details) => void; subtotal: number; onDone: () => void }) {
  const [touched, setTouched] = useState<Partial<Record<keyof Details, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const errors = useMemo(() => check(value), [value])
  const summary = useRef<HTMLDivElement>(null)
  const show = (k: keyof Details) => (touched[k] || submitted) && errors[k]

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    const first = (Object.keys(LABELS) as (keyof Details)[]).find((k) => errors[k])
    if (first) {
      requestAnimationFrame(() => summary.current?.focus())
      return
    }
    onDone()
  }

  const field = (k: keyof typeof LABELS, props: { type?: string; autoComplete: string; hint?: string; inputMode?: 'email' | 'text' }) => (
    <div className="field" data-span={k === 'address' || k === 'email' ? 'full' : undefined}>
      <label htmlFor={`f-${k}`}>{LABELS[k]}</label>
      {props.hint && (
        <span className="hint" id={`h-${k}`}>
          {props.hint}
        </span>
      )}
      <input
        id={`f-${k}`}
        className="input"
        type={props.type ?? 'text'}
        inputMode={props.inputMode}
        autoComplete={props.autoComplete}
        value={value[k]}
        aria-invalid={!!show(k)}
        aria-describedby={[props.hint ? `h-${k}` : '', show(k) ? `e-${k}` : ''].filter(Boolean).join(' ') || undefined}
        onChange={(e) => onChange({ ...value, [k]: e.target.value })}
        onBlur={() => setTouched((t) => ({ ...t, [k]: true }))}
      />
      {show(k) && (
        <span className="error" id={`e-${k}`}>
          {errors[k]}
        </span>
      )}
    </div>
  )

  const errorList = (Object.keys(LABELS) as (keyof typeof LABELS)[]).filter((k) => errors[k])

  return (
    <form className="form" onSubmit={submit} noValidate>
      {submitted && errorList.length > 0 && (
        <div className="form__summary" role="alert" tabIndex={-1} ref={summary}>
          <p>
            <strong>
              {errorList.length} thing{errorList.length === 1 ? '' : 's'} to fix before we can ship:
            </strong>
          </p>
          <ul>
            {errorList.map((k) => (
              <li key={k}>
                <a href={`#f-${k}`}>{errors[k]}</a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <fieldset className="form__grid">
        <legend className="sr-only">Shipping address</legend>
        {field('name', { autoComplete: 'name' })}
        {field('email', { type: 'email', autoComplete: 'email', inputMode: 'email', hint: 'Only used for order updates and tracking.' })}
        {field('address', { autoComplete: 'street-address' })}
        {field('city', { autoComplete: 'address-level2' })}
        {field('postcode', { autoComplete: 'postal-code' })}
        <div className="field">
          <label htmlFor="f-country">Country</label>
          <select
            id="f-country"
            className="select"
            autoComplete="country-name"
            value={value.country}
            aria-invalid={!!show('country')}
            aria-describedby={show('country') ? 'e-country' : undefined}
            onChange={(e) => onChange({ ...value, country: e.target.value })}
            onBlur={() => setTouched((t) => ({ ...t, country: true }))}
          >
            <option value="">Choose a country</option>
            {COUNTRIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {show('country') && (
            <span className="error" id="e-country">
              {errors.country}
            </span>
          )}
        </div>
      </fieldset>

      <fieldset className="ship">
        <legend>Delivery</legend>
        {(
          [
            { id: 'standard', name: 'Standard', time: '4 to 6 working days', cost: subtotal >= FREE_OVER ? 'Free' : euro(12) },
            { id: 'express', name: 'Express', time: '1 to 2 working days', cost: euro(29) },
          ] as const
        ).map((o) => (
          <label key={o.id} className="ship__opt" data-checked={value.shipping === o.id || undefined}>
            <input type="radio" name="shipping" value={o.id} checked={value.shipping === o.id} onChange={() => onChange({ ...value, shipping: o.id })} />
            <span className="ship__name">{o.name}</span>
            <span className="ship__time">{o.time}</span>
            <span className="ship__cost num">{o.cost}</span>
          </label>
        ))}
      </fieldset>

      <button className="btn" type="submit">
        Review order
      </button>
    </form>
  )
}

function Review({ details, lines, total, onEdit, onPlaced }: { details: Details; lines: CartLine[]; total: number; onEdit: () => void; onPlaced: (ref: string) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const place = () => {
    setError(null)
    if (!navigator.onLine) {
      setError('You are offline, so nothing was placed. Try again once you are connected.')
      return
    }
    setBusy(true)
    window.setTimeout(() => {
      const ref = `HLY-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`
      onPlaced(ref)
    }, 1400)
  }

  return (
    <div className="review">
      <section className="review__block">
        <div className="review__row">
          <h2>Shipping to</h2>
          <button className="btn btn--ghost btn--sm" onClick={onEdit} disabled={busy}>
            Edit
          </button>
        </div>
        <address>
          {details.name}
          <br />
          {details.address}
          <br />
          {details.postcode} {details.city}
          <br />
          {details.country}
        </address>
        <p className="review__muted">
          {details.shipping === 'express' ? 'Express, 1 to 2 working days' : 'Standard, 4 to 6 working days'}. Tracking goes to {details.email}.
        </p>
      </section>
      <section className="review__block">
        <h2>Items</h2>
        <ul className="review__items">
          {lines.map((l) => (
            <li key={l.sku}>
              <span>
                {l.qty} × {nameOf(l.sku)}
              </span>
              <span className="num">{euro(priceOf(l.sku) * l.qty)}</span>
            </li>
          ))}
        </ul>
      </section>
      {error && (
        <p className="review__error" role="alert">
          {error}
        </p>
      )}
      <button className="btn review__place" onClick={place} disabled={busy} aria-busy={busy}>
        {busy ? (
          <>
            <span className="placing" aria-hidden>
              <i />
              <i />
              <i />
              <i />
            </span>
            Placing order
          </>
        ) : (
          `Place order, ${euro(total)}`
        )}
      </button>
      <p className="review__muted">No payment is taken. Halyard is a design concept, so this order goes nowhere.</p>
    </div>
  )
}

function Done({ placed, headRef }: { placed: { ref: string; lines: CartLine[]; total: number; details: Details }; headRef: React.RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className="order wrap page-enter">
      <div className="done sheet-grid">
        <h1 className="display" ref={headRef} tabIndex={-1}>
          Patched and on its way.
        </h1>
        <p>
          Order <strong className="mono">{placed.ref}</strong> for {euro(placed.total)} is confirmed. A note would go to {placed.details.email} with tracking, if this shop were real.
        </p>
        <ul className="review__items">
          {placed.lines.map((l) => (
            <li key={l.sku}>
              <span>
                {l.qty} × {nameOf(l.sku)}
              </span>
              <span className="num">{euro(priceOf(l.sku) * l.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="order__empty-actions">
          <Link to="/" className="btn">
            Back to the case
          </Link>
          <Link to="/lab" className="btn btn--ghost">
            Open the patch lab
          </Link>
        </div>
      </div>
    </div>
  )
}
