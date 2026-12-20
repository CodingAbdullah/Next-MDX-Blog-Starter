'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { restoreVersionAction } from '@/app/admin/actions';

// Rolls the article back to a stored snapshot (the current state is itself snapshotted first)
export default function RestoreVersionButton({ versionId }: { versionId: number }): React.JSX.Element {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const restore = (): void => {
        if (!window.confirm('Restore this version? The current version will be kept in history.')) return;

        startTransition(async () => {
            const result = await restoreVersionAction(versionId);
            if (result.ok) {
                toast.success('Version restored');
                router.refresh();
            } else {
                toast.error(result.message);
            }
        });
    };

    return (
        <Button type="button" variant="outline" size="sm" onClick={restore} disabled={isPending}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> {isPending ? 'Restoring…' : 'Restore'}
        </Button>
    );
}
