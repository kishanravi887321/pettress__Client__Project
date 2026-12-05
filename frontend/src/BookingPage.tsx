import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './BookingPage.css'

type Passenger = {
  id: number
  name: string
  age: string
  gender: string
  berthPreference: string
  foodPreference: string
}

type BookingSummary = {
  from: string
  to: string
  journeyDate: string
  travelClass: string
  bookingQuota: string
  passengers: Passenger[]
}

const maximumPassengers = 6

function getLocalDateValue() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function createPassenger(id: number): Passenger {
  return {
    id,
    name: '',
    age: '',
    gender: '',
    berthPreference: 'no-preference',
    foodPreference: 'no-preference',
  }
}

function BookingPage() {
  const navigate = useNavigate()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [journeyDate, setJourneyDate] = useState(getLocalDateValue)
  const [travelClass, setTravelClass] = useState('Sleeper')
  const [bookingQuota, setBookingQuota] = useState('normal')
  const [passengers, setPassengers] = useState([createPassenger(1)])
  const [notice, setNotice] = useState('')
  const [summary, setSummary] = useState<BookingSummary | null>(null)

  function updatePassenger<K extends keyof Passenger>(
    id: number,
    field: K,
    value: Passenger[K],
  ) {
    setPassengers((currentPassengers) =>
      currentPassengers.map((passenger) =>
        passenger.id === id ? { ...passenger, [field]: value } : passenger,
      ),
    )
    setSummary(null)
  }

  function addPassenger() {
    setPassengers((currentPassengers) => {
      if (currentPassengers.length >= maximumPassengers) {
        return currentPassengers
      }

      const nextId = Math.max(...currentPassengers.map((passenger) => passenger.id)) + 1
      return [...currentPassengers, createPassenger(nextId)]
    })
    setSummary(null)
    setNotice('')
  }

  function removePassenger(id: number) {
    setPassengers((currentPassengers) =>
      currentPassengers.filter((passenger) => passenger.id !== id),
    )
    setSummary(null)
    setNotice('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (from.trim().toLocaleLowerCase() === to.trim().toLocaleLowerCase()) {
      setNotice('Choose different departure and destination locations.')
      setSummary(null)
      return
    }

    setNotice('')
    setSummary({
      from: from.trim(),
      to: to.trim(),
      journeyDate,
      travelClass,
      bookingQuota,
      passengers: passengers.map((passenger) => ({
        ...passenger,
        name: passenger.name.trim(),
      })),
    })
  }

  return (
    <main className="booking-page">
      <header className="booking-header">
        <Link aria-label="Train Info home" className="booking-brand" to="/">
          <span className="booking-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M16 3.5c-5.8 0-9.5 2.2-9.5 7v9c0 3.3 2.6 5.5 6 5.5h7c3.4 0 6-2.2 6-5.5v-9c0-4.8-3.7-7-9.5-7Z" stroke="currentColor" strokeWidth="1.8" />
              <path d="M9 12h14M11 20h.1m9.8 0h.1M11 28l3-3m7 3-3-3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
              <path d="M10 7.5h12" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
            </svg>
          </span>
          <span className="booking-brand-name">Train<span>Info</span></span>
        </Link>
        <button className="sign-out-button" onClick={() => navigate('/')} type="button">
          Sign out
        </button>
      </header>

      <div className="booking-content">
        <div className="booking-heading">
          <p className="booking-eyebrow">JOURNEY DETAILS</p>
          <h1>Plan your train journey</h1>
          <p>Enter your route and passenger details to review your trip.</p>
        </div>

        <form className="booking-form" onSubmit={handleSubmit}>
          <section aria-labelledby="route-heading" className="booking-section">
            <div className="section-heading">
              <span className="section-step">01</span>
              <div>
                <h2 id="route-heading">Where are you going?</h2>
                <p>Add your departure, destination, travel date, class, and quota.</p>
              </div>
            </div>

            <div className="route-fields">
              <div className="location-fields">
                <label className="booking-field">
                  <span>From</span>
                  <input
                    autoComplete="address-level2"
                    name="from"
                    onChange={(event) => {
                      setFrom(event.target.value)
                      setSummary(null)
                    }}
                    placeholder="Departure city or station"
                    required
                    value={from}
                  />
                </label>
                <span aria-hidden="true" className="route-arrow">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M5 12h14m-5-5 5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
                  </svg>
                </span>
                <label className="booking-field">
                  <span>To</span>
                  <input
                    autoComplete="address-level2"
                    name="to"
                    onChange={(event) => {
                      setTo(event.target.value)
                      setSummary(null)
                    }}
                    placeholder="Arrival city or station"
                    required
                    value={to}
                  />
                </label>
              </div>

              <div className="journey-options">
                <label className="booking-field">
                  <span>Journey date</span>
                  <input
                    min={getLocalDateValue()}
                    name="journeyDate"
                    onChange={(event) => {
                      setJourneyDate(event.target.value)
                      setSummary(null)
                    }}
                    required
                    type="date"
                    value={journeyDate}
                  />
                </label>
                <label className="booking-field">
                  <span>Travel class</span>
                  <select
                    name="travelClass"
                    onChange={(event) => {
                      setTravelClass(event.target.value)
                      setSummary(null)
                    }}
                    value={travelClass}
                  >
                    <option value="Sleeper">Sleeper (SL)</option>
                    <option value="AC 3 Tier (3A)">AC 3 Tier (3A)</option>
                    <option value="AC 3 Economy (3E)">AC 3 Economy (3E)</option>
                    <option value="AC 2 Tier (2A)">AC 2 Tier (2A)</option>
                    <option value="AC First Class (1A)">AC First Class (1A)</option>
                  </select>
                </label>
                <label className="booking-field">
                  <span>Booking quota</span>
                  <select
                    name="bookingQuota"
                    onChange={(event) => {
                      setBookingQuota(event.target.value)
                      setSummary(null)
                    }}
                    value={bookingQuota}
                  >
                    <option value="normal">Normal (General quota)</option>
                    <option value="tatkal">Tatkal</option>
                  </select>
                </label>
              </div>
            </div>
          </section>

          <section aria-labelledby="passenger-heading" className="booking-section passenger-section">
            <div className="section-heading passenger-section-heading">
              <span className="section-step">02</span>
              <div>
                <h2 id="passenger-heading">Passenger details</h2>
                <p>Add the details and preferences for each passenger.</p>
              </div>
              <span className="passenger-count">{passengers.length} of {maximumPassengers}</span>
            </div>

            <div className="passenger-list">
              {passengers.map((passenger, index) => (
                <fieldset className="passenger-card" key={passenger.id}>
                  <legend className="visually-hidden">Passenger {index + 1}</legend>
                  <div className="passenger-card-heading">
                    <span className="passenger-number">{String(index + 1).padStart(2, '0')}</span>
                    <h3>Passenger {index + 1}</h3>
                    {passengers.length > 1 && (
                      <button
                        aria-label={`Remove passenger ${index + 1}`}
                        className="remove-passenger"
                        onClick={() => removePassenger(passenger.id)}
                        type="button"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="passenger-fields">
                    <label className="booking-field name-field">
                      <span>Full name</span>
                      <input
                        autoComplete="name"
                        maxLength={100}
                        name={`passengers[${index}][name]`}
                        onChange={(event) => updatePassenger(passenger.id, 'name', event.target.value)}
                        placeholder="As on identity document"
                        required
                        value={passenger.name}
                      />
                    </label>
                    <label className="booking-field age-field">
                      <span>Age</span>
                      <input
                        inputMode="numeric"
                        max="120"
                        min="1"
                        name={`passengers[${index}][age]`}
                        onChange={(event) => updatePassenger(passenger.id, 'age', event.target.value)}
                        placeholder="Age"
                        required
                        type="number"
                        value={passenger.age}
                      />
                    </label>
                    <label className="booking-field">
                      <span>Gender</span>
                      <select
                        name={`passengers[${index}][gender]`}
                        onChange={(event) => updatePassenger(passenger.id, 'gender', event.target.value)}
                        required
                        value={passenger.gender}
                      >
                        <option disabled value="">Select</option>
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="other">Other</option>
                        <option value="prefer-not-to-say">Prefer not to say</option>
                      </select>
                    </label>
                    <label className="booking-field">
                      <span>Berth preference</span>
                      <select
                        name={`passengers[${index}][berthPreference]`}
                        onChange={(event) => updatePassenger(passenger.id, 'berthPreference', event.target.value)}
                        value={passenger.berthPreference}
                      >
                        <option value="no-preference">No preference</option>
                        <option value="lower">Lower</option>
                        <option value="middle">Middle</option>
                        <option value="upper">Upper</option>
                        <option value="side-lower">Side lower</option>
                        <option value="side-upper">Side upper</option>
                      </select>
                    </label>
                    <label className="booking-field">
                      <span>Food preference</span>
                      <select
                        name={`passengers[${index}][foodPreference]`}
                        onChange={(event) => updatePassenger(passenger.id, 'foodPreference', event.target.value)}
                        value={passenger.foodPreference}
                      >
                        <option value="no-preference">No preference</option>
                        <option value="vegetarian">Vegetarian</option>
                        <option value="non-vegetarian">Non-vegetarian</option>
                        <option value="vegan">Vegan</option>
                        <option value="jain">Jain</option>
                      </select>
                    </label>
                  </div>
                </fieldset>
              ))}
            </div>

            <button
              className="add-passenger-button"
              disabled={passengers.length >= maximumPassengers}
              onClick={addPassenger}
              type="button"
            >
              <span aria-hidden="true">+</span>
              Add another passenger
            </button>
          </section>

          <div className="booking-actions">
            <p aria-live="polite" className="booking-notice" role="status">{notice}</p>
            <button className="review-button" type="submit">
              Review journey
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
              </svg>
            </button>
          </div>
        </form>

        {summary && (
          <section aria-labelledby="summary-heading" className="journey-summary">
            <div className="summary-heading">
              <span className="summary-check" aria-hidden="true">✓</span>
              <div>
                <h2 id="summary-heading">Journey details ready to review</h2>
                <p>This preview is not saved or sent to a booking service.</p>
              </div>
            </div>
            <div className="summary-route">
              <span>{summary.from}</span>
              <span aria-hidden="true" className="summary-route-line" />
              <span>{summary.to}</span>
              <time dateTime={summary.journeyDate}>{summary.journeyDate}</time>
            </div>
            <div className="summary-options">
              <span>{summary.travelClass}</span>
              <span>{summary.bookingQuota === 'normal' ? 'Normal (General quota)' : 'Tatkal'}</span>
            </div>
            <div className="summary-passengers">
              {summary.passengers.map((passenger, index) => (
                <div className="summary-passenger" key={passenger.id}>
                  <strong>{index + 1}. {passenger.name}</strong>
                  <span>{passenger.age} years · {passenger.gender}</span>
                  <span>
                    {passenger.berthPreference.replaceAll('-', ' ')} berth ·{' '}
                    {passenger.foodPreference.replaceAll('-', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <footer className="booking-footer">
        Passenger preferences are requests and are not guaranteed.
      </footer>
    </main>
  )
}

export default BookingPage
