'use client'

import { useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toTitleCase, LOCATION_DATA, REGIONS, getProvincesByRegion, formatLocation } from '@/lib/utils'
import { getSafeNextPath } from '@/lib/safe-redirect'
import { UserRole } from '@/types/database'

export default function RegisterForm({ next }: { next?: string | null }) {
  const [memberType, setMemberType] = useState<'alumni' | 'teacher'>('alumni')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [batchYear, setBatchYear] = useState('')
  const [subject, setSubject] = useState('')
  const [currentCompany, setCurrentCompany] = useState('')
  const [region, setRegion] = useState('')
  const [province, setProvince] = useState('')
  const [city, setCity] = useState('')
  const [mobileNumber, setMobileNumber] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [facebookUrl, setFacebookUrl] = useState('')
  const [linkedinUrl, setLinkedinUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const provincesInRegion = useMemo(() => {
    if (!region) return []
    return getProvincesByRegion(region)
  }, [region])

  const selectedProvince = useMemo(() => {
    return LOCATION_DATA.find(p => p.name === province)
  }, [province])

  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setRegion(e.target.value)
    setProvince('')
    setCity('')
  }

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setProvince(e.target.value)
    setCity('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const supabase = createClient()

    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
    })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    if (data.user) {
      if (!data.session) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (signInError) {
          setError('Account created but login failed. Please check your email to confirm, then log in.')
          setLoading(false)
          return
        }
      }

      const locationValue = formatLocation(province, city)
      const role: UserRole = memberType === 'teacher' ? 'teacher' : 'alumni'

      const { error: profileError } = await supabase.from('users').insert({
        id: data.user.id,
        email,
        first_name: toTitleCase(firstName),
        last_name: toTitleCase(lastName),
        batch_year: memberType === 'alumni' ? parseInt(batchYear) : 0,
        subject: memberType === 'teacher' ? toTitleCase(subject) : null,
        current_company: currentCompany || null,
        location: locationValue || null,
        mobile_number: mobileNumber || null,
        job_title: jobTitle || null,
        facebook_url: facebookUrl || null,
        linkedin_url: linkedinUrl || null,
        role,
        status: 'approved',
      })

      if (profileError) {
        console.error('Profile insert error:', profileError)
        setError(`Failed to create profile: ${profileError.message}`)
        setLoading(false)
        return
      }

      router.push(getSafeNextPath(next))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md mx-auto">
      {error && (
        <div className="bg-red-100 text-red-700 p-3 rounded">{error}</div>
      )}

      <div>
        <label className="block text-sm font-medium mb-2">I am a *</label>
        <div className="flex gap-4">
          <label className="flex items-center space-x-2">
            <input
              type="radio"
              name="memberType"
              value="alumni"
              checked={memberType === 'alumni'}
              onChange={() => setMemberType('alumni')}
              className="rounded"
            />
            <span>Alumni</span>
          </label>
          <label className="flex items-center space-x-2">
            <input
              type="radio"
              name="memberType"
              value="teacher"
              checked={memberType === 'teacher'}
              onChange={() => setMemberType('teacher')}
              className="rounded"
            />
            <span>Teacher</span>
          </label>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">First Name *</label>
        <input
          type="text"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          required
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Last Name *</label>
        <input
          type="text"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          required
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Email *</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Password *</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          className="w-full border rounded px-3 py-2"
        />
      </div>

      {memberType === 'alumni' ? (
        <div>
          <label className="block text-sm font-medium mb-1">Batch Year *</label>
          <input
            type="number"
            value={batchYear}
            onChange={(e) => setBatchYear(e.target.value)}
            required
            min="1970"
            max={new Date().getFullYear().toString()}
            className="w-full border rounded px-3 py-2"
          />
        </div>
      ) : (
        <div>
          <label className="block text-sm font-medium mb-1">Subject / Department *</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            placeholder="e.g., Mathematics, English, Science"
            className="w-full border rounded px-3 py-2"
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium mb-1">Current Company</label>
        <input
          type="text"
          value={currentCompany}
          onChange={(e) => setCurrentCompany(e.target.value)}
          className="w-full border rounded px-3 py-2"
        />
      </div>

      {/* 3-Level Location Cascading */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">Location</label>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <select
              value={region}
              onChange={handleRegionChange}
              className="w-full border rounded px-3 py-2 text-sm"
            >
              <option value="">Region</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={province}
              onChange={handleProvinceChange}
              disabled={!region}
              className="w-full border rounded px-3 py-2 text-sm disabled:bg-gray-100"
            >
              <option value="">{!region ? 'Region first' : 'Province'}</option>
              {provincesInRegion.map((p) => (
                <option key={p.name} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              disabled={!province || !selectedProvince?.cities.length}
              className="w-full border rounded px-3 py-2 text-sm disabled:bg-gray-100"
            >
              <option value="">
                {!province ? 'Province first' : !selectedProvince?.cities.length ? 'N/A' : 'City'}
              </option>
              {selectedProvince?.cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              {selectedProvince?.cities.length === 0 && province !== 'Overseas' && (
                <option value="Other">Other</option>
              )}
            </select>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Mobile Number</label>
        <input
          type="tel"
          value={mobileNumber}
          onChange={(e) => setMobileNumber(e.target.value)}
          placeholder="09XX XXX XXXX"
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Job Title</label>
        <input
          type="text"
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
          placeholder="e.g., Software Engineer"
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Facebook URL</label>
        <input
          type="url"
          value={facebookUrl}
          onChange={(e) => setFacebookUrl(e.target.value)}
          placeholder="https://facebook.com/yourprofile"
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">LinkedIn URL</label>
        <input
          type="url"
          value={linkedinUrl}
          onChange={(e) => setLinkedinUrl(e.target.value)}
          placeholder="https://linkedin.com/in/yourprofile"
          className="w-full border rounded px-3 py-2"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full text-white py-2 rounded disabled:opacity-50"
        style={{ backgroundColor: 'var(--primary-color)' }}
      >
        {loading ? 'Registering...' : 'Register'}
      </button>
    </form>
  )
}
