import RegisterForm from '@/components/auth/RegisterForm'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Register',
  description: 'Create your LDSP Alumni Association account and join our growing Lasallian community.',
}

export default async function RegisterPage({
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
          Create Your Account
        </h1>
        <RegisterForm next={next ?? null} />
        <p className="text-center mt-4 text-gray-600">
          Already have an account?{' '}
          <a href={`/login${nextParam}`} className="hover:underline" style={{ color: 'var(--primary-color)' }}>
            Login here
          </a>
        </p>
      </div>
    </div>
  )
}
