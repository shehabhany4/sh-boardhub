import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { loginRequest } from '@/api/auth';
import { getErrorMessage } from '@/api/client';
import { useAuthStore } from '@/store/authStore';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/components/AuthLayout';

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: loginRequest,
    onSuccess: (data) => {
      setAuth(data.token, data.user);
      toast.success(`Welcome back, ${data.user.name}`);
      navigate('/');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

    return (
    <AuthLayout>
      <h1 className="text-3xl font-bold text-white">Welcome back</h1>
      <p className="mt-1 mb-8 text-slate-400">Sign in to continue to your workspaces.</p>

      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
        <Input label="Email" type="email" placeholder="you@company.com" {...register('email')} error={errors.email?.message} />
        <Input label="Password" type="password" placeholder="••••••••" {...register('password')} error={errors.password?.message} />
        <Button type="submit" loading={mutation.isPending} className="w-full">
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        No account?{' '}
        <Link to="/register" className="font-semibold text-indigo-400 hover:underline">
          Register
        </Link>
      </p>
    </AuthLayout>
  );
}