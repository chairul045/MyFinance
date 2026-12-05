'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Wallet, Lock, Loader2 } from 'lucide-react';
import { resetPasswordSchema, type ResetPasswordInput } from '@/schemas/auth';
import { resetPasswordAction } from '@/actions/auth';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function initRecoverySession() {
      try {
        const supabase = createClient();
        const code = searchParams.get('code');
        const tokenHash = searchParams.get('token_hash');
        const type = searchParams.get('type');

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error && active) {
            setServerError(`Tautan reset tidak valid atau kedaluwarsa (${error.message}). Silakan minta tautan baru di halaman Lupa Password.`);
            setIsCheckingSession(false);
            return;
          }
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as 'recovery' | 'email',
          });
          if (error && active) {
            setServerError(`Tautan reset tidak valid atau kedaluwarsa (${error.message}). Silakan minta tautan baru di halaman Lupa Password.`);
            setIsCheckingSession(false);
            return;
          }
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!active) return;

        if (!session) {
          setServerError('Sesi reset password tidak ditemukan atau tautan sudah kedaluwarsa. Silakan kirim ulang tautan dari halaman Lupa Password.');
          setSessionReady(false);
        } else {
          setSessionReady(true);
        }
      } catch {
        if (active) {
          setServerError('Gagal memverifikasi tautan reset password. Silakan coba lagi.');
        }
      } finally {
        if (active) setIsCheckingSession(false);
      }
    }

    initRecoverySession();
    return () => {
      active = false;
    };
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (data: ResetPasswordInput) => {
    setServerError(null);
    try {
      const result = await resetPasswordAction(data);
      if (!result.success) {
        setServerError(result.error || 'Gagal memperbarui password.');
        return;
      }
      window.location.assign(result.redirectTo || '/dashboard');
    } catch {
      setServerError('Terjadi kesalahan koneksi ke server. Silakan coba lagi.');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Atur Ulang Password</CardTitle>
        <CardDescription>
          Masukkan password baru Anda untuk mengamankan akun Fintrack.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isCheckingSession ? (
          <div className="py-6 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Memverifikasi tautan reset...
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-2">
                <p>{serverError}</p>
                <Link href="/forgot-password" className="inline-block font-semibold text-blue-600 hover:underline">
                  → Minta tautan reset password baru
                </Link>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="password">Password Baru</Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Minimal 6 karakter"
                  className="pl-9"
                  disabled={!sessionReady || isSubmitting}
                  {...register('password')}
                />
              </div>
              {errors.password && (
                <p className="text-xs text-rose-600">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Konfirmasi Password Baru</Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Ulangi password baru"
                  className="pl-9"
                  disabled={!sessionReady || isSubmitting}
                  {...register('confirmPassword')}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-rose-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={!sessionReady || isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
                </>
              ) : (
                'Simpan Password Baru'
              )}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Fintrack
          </span>
        </div>

        <Suspense
          fallback={
            <div className="p-8 text-center text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" /> Memuat...
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
