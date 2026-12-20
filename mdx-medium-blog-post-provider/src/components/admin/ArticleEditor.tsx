'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { AlertTriangle, Eye, History, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { renderPreviewAction, saveArticleAction, type PreviewResult } from '@/app/admin/actions';
import slugifyTitle from '@/utils/functions/content/slugifyTitle';
import AiWritingAssistant, { type EditorSelection } from './AiWritingAssistant';

interface ArticleEditorProps {
    // null when creating a new article
    originalSlug: string | null;
    initialSource: string;
    initialPublished: boolean;
    initialPublishAt: string | null;
}

type RightPane = 'preview' | 'assistant';

const PREVIEW_DEBOUNCE_MS = 700;

// ISO instant -> value for <input type="datetime-local"> in the author's time zone
function toLocalInputValue(iso: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
}

// <input type="datetime-local"> value (author's time zone) -> ISO instant
function fromLocalInputValue(value: string): string | null {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function isInFuture(localValue: string): boolean {
    const iso = fromLocalInputValue(localValue);
    return iso !== null && new Date(iso).getTime() > Date.now();
}

// Cheap client-side read of the frontmatter title, only used to suggest a slug
function readTitle(source: string): string {
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)?.[1] ?? '';
    const match = /^title:\s*(["']?)(.*)\1\s*$/m.exec(frontmatter);
    return match?.[2]?.trim() ?? '';
}

// In-browser split-pane MDX editor: write on the left, see the server-rendered result on the right
export default function ArticleEditor({ originalSlug, initialSource, initialPublished, initialPublishAt }: ArticleEditorProps): React.JSX.Element {
    const router = useRouter();
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [source, setSource] = useState<string>(initialSource);
    const [savedSource, setSavedSource] = useState<string>(initialSource);
    const [slugInput, setSlugInput] = useState<string>(originalSlug ?? '');
    const [slugTouched, setSlugTouched] = useState<boolean>(originalSlug !== null);
    const [published, setPublished] = useState<boolean>(initialPublished);
    const [publishAtLocal, setPublishAtLocal] = useState<string>(() => toLocalInputValue(initialPublishAt));
    const [rightPane, setRightPane] = useState<RightPane>('preview');
    const [preview, setPreview] = useState<PreviewResult | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [isRendering, startRendering] = useTransition();
    const [isSaving, startSaving] = useTransition();
    const previewRequestRef = useRef<number>(0);

    const slug = slugTouched ? slugInput : slugifyTitle(readTitle(source));
    const isDirty = source !== savedSource;

    // Debounced server-side render of the live preview; stale responses are discarded
    useEffect(() => {
        const requestId = ++previewRequestRef.current;
        const timer = setTimeout(() => {
            startRendering(async () => {
                const result = await renderPreviewAction(source);
                if (requestId !== previewRequestRef.current) return;
                if (result.ok) {
                    setPreview(result.data);
                    setPreviewError(null);
                } else {
                    setPreviewError(result.message);
                }
            });
        }, PREVIEW_DEBOUNCE_MS);

        return () => clearTimeout(timer);
    }, [source]);

    // Warn before leaving with unsaved changes
    useEffect(() => {
        if (!isDirty) return;
        const onBeforeUnload = (event: BeforeUnloadEvent): void => {
            event.preventDefault();
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [isDirty]);

    const save = useCallback((): void => {
        startSaving(async () => {
            const result = await saveArticleAction({
                originalSlug,
                slug,
                source,
                published,
                publishAt: fromLocalInputValue(publishAtLocal),
            });

            if (!result.ok) {
                toast.error(result.message, { duration: 10_000 });
                return;
            }

            setSavedSource(source);
            toast.success('Article saved');

            if (originalSlug === null) {
                router.replace(`/admin/articles/${encodeURIComponent(result.data.slug)}/edit`);
            } else {
                router.refresh();
            }
        });
    }, [originalSlug, slug, source, published, publishAtLocal, router]);

    // Ctrl/Cmd + S saves
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent): void => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
                event.preventDefault();
                if (!isSaving) save();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [save, isSaving]);

    const getSelection = useCallback((): EditorSelection => {
        const textarea = textareaRef.current;
        if (!textarea) return { start: source.length, end: source.length, text: '' };
        const { selectionStart, selectionEnd } = textarea;
        return { start: selectionStart, end: selectionEnd, text: source.slice(selectionStart, selectionEnd) };
    }, [source]);

    const applyText = useCallback((text: string, range: { start: number; end: number }): void => {
        setSource((current) => {
            const start = Math.min(range.start, current.length);
            const end = Math.min(Math.max(range.end, start), current.length);
            return `${current.slice(0, start)}${text}${current.slice(end)}`;
        });
        toast.success('Applied to the editor');
    }, []);

    const scheduledInFuture = isInFuture(publishAtLocal);

    return (
        <div className="flex flex-col gap-4">
            {/* Toolbar */}
            <div className="glass-card flex flex-wrap items-end gap-4 p-4">
                <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-medium text-green-800 dark:text-green-200">
                    Slug {originalSlug === null && <span className="font-normal opacity-70">(auto-generated from the title until edited)</span>}
                    <Input
                        value={slug}
                        onChange={(event) => {
                            setSlugTouched(true);
                            setSlugInput(event.target.value);
                        }}
                        disabled={originalSlug !== null}
                        maxLength={200}
                        pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
                        aria-describedby="slug-help"
                    />
                    <span id="slug-help" className="sr-only">Letters, numbers, hyphens and underscores. Becomes the article URL.</span>
                </label>

                <label className="flex items-center gap-2 text-sm text-green-800 dark:text-green-200">
                    <input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} className="h-4 w-4 accent-green-600" />
                    Published
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-green-800 dark:text-green-200">
                    Schedule (your local time)
                    <Input type="datetime-local" value={publishAtLocal} onChange={(event) => setPublishAtLocal(event.target.value)} className="w-56" />
                </label>

                <div className="ml-auto flex flex-wrap items-center gap-2">
                    {originalSlug && (
                        <>
                            <Button asChild variant="outline" size="sm">
                                <a href={`/api/preview/${encodeURIComponent(originalSlug)}`} target="_blank" rel="noopener">
                                    <Eye className="h-4 w-4" aria-hidden="true" /> Open preview
                                </a>
                            </Button>
                            <Button asChild variant="outline" size="sm">
                                <Link href={`/admin/articles/${encodeURIComponent(originalSlug)}/history`}>
                                    <History className="h-4 w-4" aria-hidden="true" /> History
                                </Link>
                            </Button>
                        </>
                    )}
                    <Button type="button" onClick={save} disabled={isSaving} className="bg-green-600 text-white hover:bg-green-700">
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
                        {isDirty ? 'Save' : 'Saved'}
                    </Button>
                </div>

                <p className="w-full text-xs text-green-700/70 dark:text-green-300/70" role="status">
                    {!published
                        ? 'Draft — only admins can see it (use Open preview).'
                        : scheduledInFuture
                          ? 'Scheduled — goes live automatically at the time above.'
                          : 'Live — visible to everyone once saved.'}
                    {' '}These controls override <code>published</code>/<code>publishAt</code> in the frontmatter. Ctrl/⌘ + S saves.
                </p>
            </div>

            {/* Split pane */}
            <div className="grid min-h-[70vh] grid-cols-1 gap-4 lg:grid-cols-2">
                <label className="flex flex-col gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-green-700 dark:text-green-400">MDX source</span>
                    <textarea
                        ref={textareaRef}
                        value={source}
                        onChange={(event) => setSource(event.target.value)}
                        spellCheck
                        className="code-font min-h-[70vh] flex-1 resize-y rounded-lg border border-green-500/30 bg-white p-4 text-sm leading-relaxed text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-black/60 dark:text-green-100 matrix-scrollbar"
                    />
                </label>

                <section aria-label="Preview and assistant" className="flex min-h-0 flex-col gap-2">
                    <div role="tablist" aria-label="Right pane" className="flex gap-2">
                        {(['preview', 'assistant'] as const).map((pane) => (
                            <button
                                key={pane}
                                type="button"
                                role="tab"
                                aria-selected={rightPane === pane}
                                onClick={() => setRightPane(pane)}
                                className="rounded-md border border-green-500/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-green-700 aria-selected:bg-green-600 aria-selected:text-white dark:text-green-300 dark:aria-selected:bg-green-500 dark:aria-selected:text-black"
                            >
                                {pane === 'preview' ? 'Live preview' : 'AI assistant'}
                            </button>
                        ))}
                        {isRendering && rightPane === 'preview' && <Loader2 className="h-4 w-4 animate-spin self-center text-green-600" aria-label="Rendering preview" />}
                    </div>

                    <div className={cn('glass-card min-h-[70vh] flex-1 overflow-auto p-6 matrix-scrollbar', rightPane !== 'preview' && 'hidden')}>
                        {previewError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{previewError}</p>}
                        {preview?.validationError && (
                            <div role="alert" className="mb-4 rounded-md border border-amber-500/50 bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                                <p className="mb-1 flex items-center gap-1 font-semibold"><AlertTriangle className="h-4 w-4" aria-hidden="true" /> Frontmatter needs attention before saving</p>
                                <pre className="whitespace-pre-wrap">{preview.validationError}</pre>
                            </div>
                        )}
                        {preview?.compileError ? (
                            <div role="alert" className="rounded-md border border-red-500/50 p-3 text-xs text-red-700 dark:text-red-300">
                                <p className="mb-1 font-semibold">MDX could not be compiled</p>
                                <pre className="whitespace-pre-wrap">{preview.compileError}</pre>
                            </div>
                        ) : (
                            <div className="article-body">{preview?.rendered}</div>
                        )}
                        {!preview && !previewError && <p className="text-sm text-green-700/70 dark:text-green-300/70">Rendering preview…</p>}
                    </div>

                    <div className={cn('glass-card min-h-[70vh] flex-1 p-4', rightPane !== 'assistant' && 'hidden')}>
                        <AiWritingAssistant getSource={() => source} getSelection={getSelection} applyText={applyText} />
                    </div>
                </section>
            </div>
        </div>
    );
}
