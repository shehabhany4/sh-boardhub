import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { registerRequest } from '@/api/auth';
import { getErrorMessage } from '@/api/client';
import { useAuthStore } from '@/store/authStore';
import { AuthLayout } from '@/components/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const schema = z.object({
  name: z.string().min(2, 'auth.errors.nameShort'),
  email: z.string().email('auth.errors.email'),
  password: z.string().min(6, 'auth.errors.passwordShort'),
});
type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: registerRequest,
    onSuccess: (data) => {
      setAuth(data.token, data.user);
      toast.success(t('auth.toastCreated'));
      navigate('/');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <AuthLayout>
      <h1 className="text-3xl font-bold text-white">{t('auth.createTitle')}</h1>
      <p className="mb-8 mt-1 text-slate-400">{t('auth.createSubtitle')}</p>

      <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
        <Input
          label={t('auth.name')}
          placeholder={t('auth.namePlaceholder')}
          {...register('name')}
          error={errors.name?.message && t(errors.name.message)}
        />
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
          placeholder={t('auth.passwordPlaceholder')}
          {...register('password')}
          error={errors.password?.message && t(errors.password.message)}
        />
        <Button type="submit" loading={mutation.isPending} className="w-full">
          {t('auth.createAccount')}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-indigo-400 hover:underline">
          {t('auth.signInLink')}
        </Link>
      </p>
    </AuthLayout>
  );
}