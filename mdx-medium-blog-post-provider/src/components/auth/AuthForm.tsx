'use client';

import { useActionState, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { signIn, signUp, type AuthFormState } from '@/app/login/actions';

const INITIAL_STATE: AuthFormState = { status: 'idle', message: '' };

type Mode = 'sign-in' | 'sign-up';

// Sign-in / sign-up form backed by Server Actions (works without JavaScript too)
export default function AuthForm({ next }: { next: string }): React.JSX.Element {
    const [mode, setMode] = useState<Mode>('sign-in');
    const [signInState, signInAction, signInPending] = useActionState(signIn, INITIAL_STATE);
    const [signUpState, signUpAction, signUpPending] = useActionState(signUp, INITIAL_STATE);

    const state = mode === 'sign-in' ? signInState : signUpState;
    const pending = signInPending || signUpPending;

    return (
        <div className="glass-card p-6 sm:p-8">
            <div role="tablist" aria-label="Account" className="mb-6 grid grid-cols-2 gap-2">
                {(['sign-in', 'sign-up'] as const).map((value) => (
                    <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={mode === value}
                        onClick={() => setMode(value)}
                        className="rounded-md border border-green-500/40 px-3 py-2 text-sm font-medium text-green-700 aria-selected:bg-green-600 aria-selected:text-white dark:text-green-300 dark:aria-selected:bg-green-500 dark:aria-selected:text-black"
                    >
                        {value === 'sign-in' ? 'Sign in' : 'Create account'}
                    </button>
                ))}
            </div>

            <form action={mode === 'sign-in' ? signInAction : signUpAction} className="flex flex-col gap-4" noValidate>
                <input type="hidden" name="next" value={next} />
                <label className="flex flex-col gap-1.5 text-sm font-medium text-green-800 dark:text-green-200">
                    Email
                    <Input name="email" type="email" autoComplete="email" required maxLength={254} />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium text-green-800 dark:text-green-200">
                    Password
                    <Input
                        name="password"
                        type="password"
                        autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                        required
                        minLength={8}
                        maxLength={72}
                    />
                </label>

                {state.status !== 'idle' && (
                    <p
                        role={state.status === 'error' ? 'alert' : 'status'}
                        className={state.status === 'error' ? 'text-sm text-red-600 dark:text-red-400' : 'text-sm text-green-700 dark:text-green-300'}
                    >
                        {state.message}
                    </p>
                )}

                <Button type="submit" disabled={pending} className="bg-green-600 hover:bg-green-700 text-white">
                    {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    {mode === 'sign-in' ? 'Sign in' : 'Create account'}
                </Button>
            </form>
        </div>
    );
}
