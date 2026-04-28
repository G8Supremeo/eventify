import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { updateProfile } from '../store/authSlice'
import { apiFetch } from '../utils/api'

const COLORS = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6']

export default function ProfilePage({ addToast }) {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.auth.user)
  const [name, setName] = useState(user?.name || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || '#7c3aed')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  if (!user) return null

  const initial = (name || user.name)[0]?.toUpperCase() || 'U'

  const saveProfile = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      await dispatch(updateProfile({ name, bio, avatarColor })).unwrap()
      addToast?.('Profile saved', 'success')
    } catch (err) {
      addToast?.(err.message || 'Could not save profile', 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    if (newPassword !== confirm) {
      addToast?.('Passwords do not match', 'error')
      return
    }
    setSavingPassword(true)
    try {
      await apiFetch('/me/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      addToast?.('Password updated', 'success')
      setCurrentPassword('')
      setNewPassword('')
      setConfirm('')
    } catch (err) {
      addToast?.(err.message || 'Could not change password', 'error')
    } finally {
      setSavingPassword(false)
    }
  }

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })
    : '—'

  return (
    <div className="page page-profile">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Account</p>
          <h1>Profile settings</h1>
        </div>
      </header>

      <div className="profile-grid">
        <section className="profile-card">
          <div className="profile-hero">
            <div
              className="profile-avatar-large"
              style={{ background: `linear-gradient(135deg, ${avatarColor}, ${avatarColor}cc)` }}
            >
              {initial}
            </div>
            <div>
              <h2>{name || user.name}</h2>
              <p>{user.email}</p>
              <small>Member since {memberSince}</small>
            </div>
          </div>
        </section>

        <section className="profile-card">
          <h3>Identity</h3>
          <form onSubmit={saveProfile}>
            <label className="form-field">
              <span>Display name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label className="form-field">
              <span>Short bio</span>
              <textarea
                rows="3"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="What do you build / research / teach?"
              />
            </label>
            <div className="form-field">
              <span>Avatar color</span>
              <div className="color-swatches">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Pick ${c}`}
                    className={`color-swatch${avatarColor === c ? ' selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setAvatarColor(c)}
                  />
                ))}
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save profile'}
            </button>
          </form>
        </section>

        <section className="profile-card">
          <h3>Change password</h3>
          <form onSubmit={savePassword}>
            <label className="form-field">
              <span>Current password</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            <label className="form-field">
              <span>New password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>
            <label className="form-field">
              <span>Confirm new password</span>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={savingPassword}>
              {savingPassword ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
