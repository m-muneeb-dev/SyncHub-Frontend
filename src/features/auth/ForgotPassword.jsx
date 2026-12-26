import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { forgotPasswordAPI } from '../../store/authAPI'
import BrandLogo from '../../components/common/BrandLogo'
import FormField from '../../components/common/FormField'
import Button from '../../components/common/Button'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState(null)
  const [apiError, setApiError] = useState(null)
  const [submittedMessage, setSubmittedMessage] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  function validate() {
    const trimmed = email.trim()
    if (!trimmed) {
      setFieldError('Email address is required')
      return false
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setFieldError('Please enter a valid email address')
      return false
    }
    setFieldError(null)
    return true
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setApiError(null)

    if (!validate()) return

    setIsLoading(true)
    try {
      const response = await forgotPasswordAPI(email.trim().toLowerCase())
      setSubmittedMessage(
        response?.message ||
          'If an account with that email exists, a password reset link has been sent.'
      )
    } catch (error) {
      setApiError(
        error.response?.data?.message ||
          'Something went wrong. Please try again later.'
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
            Forgot your password?
          </h1>
          <p className="mt-1 !text-xs !text-[#41454d]">
            Enter your email and we&apos;ll send you a link to reset it
          </p>
        </header>

        {submittedMessage ? (
          <div className="space-y-5">
            <div className="flex items-start gap-2.5 rounded-[6px] border border-[#39bf45]/40 bg-[#006400]/5 p-3.5 !text-xs !text-[#006400]">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="!font-medium">{submittedMessage}</p>
                <p className="!text-[#41454d]">
                  Check your inbox (and spam folder). The link will expire in 15
                  minutes.
                </p>
              </div>
            </div>

            <Link
              to="/login"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-[#dddddd] bg-white px-4 !text-sm !font-medium !text-[#181d26] transition hover:bg-[#f8fafc]"
            >
              <ArrowLeft size={15} />
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {apiError && (
              <div className="rounded-[6px] border border-[#aa2d00]/30 bg-[#aa2d00]/10 p-3 !text-xs !text-[#aa2d00]">
                {apiError}
              </div>
            )}

            <FormField
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (fieldError) setFieldError(null)
              }}
              placeholder="name@example.com"
              error={fieldError}
              required
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                fullWidth
                isLoading={isLoading}
              >
                Send Reset Link
              </Button>
            </div>
          </form>
        )}

        {!submittedMessage && (
          <p className="mt-6 !text-center !text-xs !text-[#41454d]">
            Remember your password?{' '}
            <Link
              to="/login"
              className="!font-medium !text-[#1b61c9] transition hover:!text-[#1a3866]"
            >
              Back to Sign In
            </Link>
          </p>
        )}
      </section>
    </main>
  )
}
