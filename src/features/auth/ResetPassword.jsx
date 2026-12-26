import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { resetPasswordAPI } from '../../store/authAPI'
import BrandLogo from '../../components/common/BrandLogo'
import FormField from '../../components/common/FormField'
import Button from '../../components/common/Button'

const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/
const textEncoder = new TextEncoder()

export default function ResetPassword() {
  const { token } = useParams()
  const navigate = useNavigate()
  const redirectTimerRef = useRef(null)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current)
      }
    }
  }, [])

  function validate() {
    const newErrors = {}
    const byteLength = textEncoder.encode(newPassword).length

    if (!newPassword) {
      newErrors.newPassword = 'New password is required'
    } else if (byteLength < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters'
    } else if (byteLength > 72) {
      newErrors.newPassword = 'Password must not exceed 72 bytes'
    } else if (!PASSWORD_COMPLEXITY_REGEX.test(newPassword)) {
      newErrors.newPassword =
        'Must include an uppercase letter, a lowercase letter, and a number'
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password'
    } else if (newPassword && confirmPassword !== newPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setApiError(null)

    if (!token) {
      setApiError('Reset link is invalid or has expired.')
      return
    }

    if (!validate()) return

    setIsLoading(true)
    try {
      const response = await resetPasswordAPI(token, {
        newPassword,
        confirmPassword,
      })
      const message =
        response?.message ||
        'Password reset successful. Please log in with your new password.'
      setSuccessMessage(message)

      redirectTimerRef.current = setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: { message },
        })
      }, 2000)
    } catch (error) {
      setApiError(
        error.response?.data?.message || 'Reset link is invalid or has expired.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 py-12">
      <section className="w-full max-w-[400px] rounded-[12px] border border-[#dddddd] bg-white p-7 shadow-xs sm:p-8">
        <div className="flex w-full justify-center">
          <BrandLogo />
        </div>

        <header className="mb-6 mt-6 !text-center">
          <h1 className="!text-xl !font-semibold !tracking-tight !text-[#181d26]">
            Set a new password
          </h1>
          <p className="mt-1 !text-xs !text-[#41454d]">
            Choose a strong password for your SyncHub account
          </p>
        </header>

        {successMessage ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-[6px] border border-[#39bf45]/40 bg-[#006400]/5 p-3.5 !text-xs !text-[#006400]">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="!font-medium">{successMessage}</p>
                <p className="!text-[#41454d]">
                  Redirecting you to the login page...
                </p>
              </div>
            </div>

            <Link
              to="/login"
              className="inline-flex h-10 w-full items-center justify-center rounded-[10px] bg-[#181d26] px-4 !text-sm !font-medium !text-white transition hover:bg-[#0d1218]"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {apiError && (
              <div className="rounded-[6px] border border-[#aa2d00]/30 bg-[#aa2d00]/10 p-3 !text-xs !text-[#aa2d00]">
                <p>{apiError}</p>
                <Link
                  to="/forgot-password"
                  className="mt-1.5 inline-block !font-medium underline"
                >
                  Request a new password reset link
                </Link>
              </div>
            )}

            <FormField
              label="New password"
              type="password"
              name="newPassword"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value)
                if (errors.newPassword) {
                  setErrors((prev) => ({ ...prev, newPassword: null }))
                }
              }}
              placeholder="At least 8 characters"
              hint="Include uppercase, lowercase, and at least one number"
              error={errors.newPassword}
              isPassword
              showPassword={showNewPassword}
              onTogglePassword={() => setShowNewPassword((prev) => !prev)}
              required
            />

            <FormField
              label="Confirm password"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: null }))
                }
              }}
              placeholder="Re-enter your new password"
              error={errors.confirmPassword}
              isPassword
              showPassword={showConfirmPassword}
              onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
              required
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                fullWidth
                isLoading={isLoading}
              >
                Reset Password
              </Button>
            </div>
          </form>
        )}

        {!successMessage && (
          <p className="mt-6 !text-center !text-xs !text-[#41454d]">
            Back to{' '}
            <Link
              to="/login"
              className="!font-medium !text-[#1b61c9] transition hover:!text-[#1a3866]"
            >
              Sign in
            </Link>
          </p>
        )}
      </section>
    </main>
  )
}
