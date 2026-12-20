'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { AI_WRITING_MODE_LABELS, AI_WRITING_MODES, type AiWritingMode } from '@/utils/constants/AiWritingConfig';

export interface EditorSelection {
    start: number;
    end: number;
    text: string;
}

interface AiWritingAssistantProps {
    getSource: () => string;
    getSelection: () => EditorSelection;
    // Replace [start, end) in the editor with text
    applyText: (text: string, range: { start: number; end: number }) => void;
}

type Status = 'idle' | 'streaming' | 'done' | 'error';

const MODES = Object.keys(AI_WRITING_MODES) as AiWritingMode[];

// Sidebar panel that drafts and edits MDX with Claude (admin only; see /api/admin/assist).
// Output is shown for review first and only enters the editor when the author applies it.
export default function AiWritingAssistant({ getSource, getSelection, applyText }: AiWritingAssistantProps): React.JSX.Element {
    const [mode, setMode] = useState<AiWritingMode>('improve');
    const [instruction, setInstruction] = useState<string>('');
    const [output, setOutput] = useState<string>('');
    const [status, setStatus] = useState<Status>('idle');
    const [errorMessage, setErrorMessage] = useState<string>('');
    const abortRef = useRef<AbortController | null>(null);
    // Selection captured when generation started, so applying targets the text that was sent
    const [target, setTarget] = useState<EditorSelection>({ start: 0, end: 0, text: '' });

    useEffect(() => () => abortRef.current?.abort(), []);

    const generate = async (): Promise<void> => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        const selection = getSelection();
        setTarget(selection);
        setOutput('');
        setErrorMessage('');
        setStatus('streaming');

        try {
            const res = await fetch('/api/admin/assist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode, instruction, source: getSource(), selection: selection.text }),
                signal: controller.signal,
            });

            if (!res.ok || !res.body) {
                setErrorMessage((await res.text()) || `Request failed (${res.status}).`);
                setStatus('error');
                return;
            }

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let received = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                received += decoder.decode(value, { stream: true });
                setOutput(received);
            }

            setStatus(received.trim().length > 0 ? 'done' : 'error');
            if (received.trim().length === 0) setErrorMessage('The assistant returned an empty response.');
        } catch (error: unknown) {
            if ((error as Error).name === 'AbortError') {
                setStatus((current) => (current === 'streaming' ? 'done' : current));
                return;
            }
            setErrorMessage('Could not reach the writing assistant.');
            setStatus('error');
        } finally {
            if (abortRef.current === controller) abortRef.current = null;
        }
    };

    const stop = (): void => abortRef.current?.abort();

    const hasTargetSelection = target.end > target.start;
    const canApply = status === 'done' && output.trim().length > 0;

    return (
        <div className="flex h-full flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-green-800 dark:text-green-200">
                Task
                <select
                    value={mode}
                    onChange={(event) => setMode(event.target.value as AiWritingMode)}
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                >
                    {MODES.map((value) => (
                        <option key={value} value={value}>{AI_WRITING_MODE_LABELS[value]}</option>
                    ))}
                </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-green-800 dark:text-green-200">
                Instruction {mode === 'custom' ? '(required)' : '(optional)'}
                <Textarea
                    value={instruction}
                    onChange={(event) => setInstruction(event.target.value)}
                    maxLength={2000}
                    rows={3}
                    placeholder="e.g. Add a section comparing useMemo and useCallback"
                />
            </label>

            <p className="text-xs text-green-700/70 dark:text-green-300/70">
                Select text in the editor to work on just that passage. Nothing changes until you apply the result.
            </p>

            <div className="flex gap-2">
                {status === 'streaming' ? (
                    <Button type="button" variant="outline" size="sm" onClick={stop}>
                        <Square className="h-4 w-4" aria-hidden="true" /> Stop
                    </Button>
                ) : (
                    <Button type="button" size="sm" onClick={() => void generate()} className="bg-green-600 text-white hover:bg-green-700">
                        <Sparkles className="h-4 w-4" aria-hidden="true" /> Generate
                    </Button>
                )}
                {status === 'streaming' && <Loader2 className="h-5 w-5 animate-spin self-center text-green-600" aria-label="Generating" />}
            </div>

            {status === 'error' && (
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
            )}

            {output && (
                <div className="flex min-h-0 flex-1 flex-col gap-2">
                    <pre
                        aria-live="polite"
                        className="min-h-32 flex-1 overflow-auto whitespace-pre-wrap rounded-md border border-green-500/30 bg-green-50/60 p-3 text-xs leading-relaxed text-green-950 dark:bg-black/40 dark:text-green-100 matrix-scrollbar"
                    >
                        {output}
                    </pre>
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" size="sm" variant="outline" disabled={!canApply || !hasTargetSelection} onClick={() => applyText(output, target)}>
                            Replace selection
                        </Button>
                        <Button type="button" size="sm" variant="outline" disabled={!canApply} onClick={() => applyText(output, { start: target.end, end: target.end })}>
                            Insert at cursor
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={!canApply}
                            onClick={() => void navigator.clipboard.writeText(output).catch(() => undefined)}
                        >
                            Copy
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
