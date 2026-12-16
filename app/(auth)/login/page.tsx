import LoginForm from '@/components/auth/LoginForm'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Login',
  description: 'Login to your LDSP Alumni Association account.',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const nextParam = next ? `?next=${encodeURIComponent(next)}` : ''

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <h1 className="text-2xl font-bold text-center mb-8">
          Login to Your Account
        </h1>
        <LoginForm next={next ?? null} />
        <p className="text-center mt-4 text-gray-600">
          Don&apos;t have an account?{' '}
          <a href={`/register${nextParam}`} className="hover:underline" style={{ color: 'var(--primary-color)' }}>
            Register here
          </a>
        </p>
      </div>
    </div>
  )
}
