import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { loginRequest } from '@/api/auth';
import { getErrorMessage } from '@/api/client';
import { useAuthStore } from '@/store/authStore';
import { AuthLayout } from '@/components/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

// رسائل الـ validation مفاتيح ترجمة، بنترجمها وقت العرض
const schema = z.object({
  email: z.string().email('auth.errors.email'),
  password: z.string().min(1, 'auth.errors.passwordRequired'),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const { t } = useTranslation();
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
      toast.success(t('auth.toastWelcome', { name: data.user.name }));
      navigate('/');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <AuthLayout>
      <h1 className="text-3xl font-bold text-white">{t('auth.welcomeBack')}</h1>
      <p className="mb-8 mt-1 text-slate-400">{t('auth.signInSubtitle')}</p>

      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
        <Input
          label={t('auth.email')}
          type="email"
          placeholder="you@company.com"
          {...register('email')}
          error={errors.email?.message && t(errors.email.message)}
        />
        <Input
          label={t('auth.password')}
          type="password"
          placeholder="••••••••"
          {...register('password')}
          error={errors.password?.message && t(errors.password.message)}
        />
        <Button type="submit" loading={mutation.isPending} className="w-full">
          {t('auth.signIn')}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="font-semibold text-indigo-400 hover:underline">
          {t('auth.register')}
        </Link>
      </p>
    </AuthLayout>
  );
}