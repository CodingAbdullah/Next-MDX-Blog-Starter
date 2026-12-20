import fs from 'fs';
import path from 'path';
import getSupabaseClient from '../../src/utils/functions/supabase_client/SupabaseClient';
import buildArticleRow from '../../src/utils/functions/crud/buildArticleRow';
import slugifyTitle from '../../src/utils/functions/content/slugifyTitle';
import { articleSlugSchema } from '../../src/utils/functions/validation/articleFrontmatterSchema';
import { loadArticleFromPath } from '../../src/utils/functions/validation/loadArticleFile';
import type { ParsedArticleSource } from '../../src/utils/functions/validation/parseArticleSource';

// Bulk import a directory of .md / .mdx files into the Supabase Article table in one command.
//
//   npx tsx scripts/action-script/bulk-import.ts <directory> [--dry-run] [--update-existing] [--recursive]
//
//   --dry-run          Validate every file and print the plan; write nothing
//   --update-existing  Update articles whose slug already exists (default: skip them)
//   --recursive        Also import files from sub-directories
//
// Every file is validated (frontmatter schema, slug) BEFORE anything is written: if any file
// is invalid the import aborts and lists every problem, so a batch never lands half-imported.
// Slugs come from the frontmatter `slug`, otherwise they are auto-derived from the title.
// Exit codes: 0 success, 1 validation/usage error, 2 one or more writes failed.

const USAGE = 'Usage: npx tsx scripts/action-script/bulk-import.ts <directory> [--dry-run] [--update-existing] [--recursive]';
const KNOWN_FLAGS = new Set<string>(['--dry-run', '--update-existing', '--recursive']);
const ARTICLE_EXTENSIONS = new Set<string>(['.md', '.mdx']);

interface PlannedArticle {
    filePath: string;
    slug: string;
    parsed: ParsedArticleSource;
}

function collectFiles(directory: string, recursive: boolean): string[] {
    const files: string[] = [];

    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            if (recursive && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
                files.push(...collectFiles(fullPath, recursive));
            }
        } else if (entry.isFile() && ARTICLE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
            files.push(fullPath);
        }
    }

    return files.sort();
}

function planImport(files: string[]): { planned: PlannedArticle[]; errors: string[] } {
    const planned: PlannedArticle[] = [];
    const errors: string[] = [];
    const seenSlugs = new Map<string, string>();

    for (const filePath of files) {
        try {
            const parsed = loadArticleFromPath(filePath);
            const slugResult = articleSlugSchema.safeParse(parsed.frontmatter.slug ?? slugifyTitle(parsed.frontmatter.title));

            if (!slugResult.success) {
                errors.push(`${filePath}: could not derive a valid slug from the title; add a \`slug\` to the frontmatter.`);
                continue;
            }

            const duplicateOf = seenSlugs.get(slugResult.data);

            if (duplicateOf) {
                errors.push(`${filePath}: slug "${slugResult.data}" is also produced by ${duplicateOf}.`);
                continue;
            }

            seenSlugs.set(slugResult.data, filePath);
            planned.push({ filePath, slug: slugResult.data, parsed });
        } catch (error: unknown) {
            errors.push(error instanceof Error ? error.message : `${filePath}: ${String(error)}`);
        }
    }

    return { planned, errors };
}

async function fetchExistingSlugs(slugs: string[]): Promise<Set<string>> {
    const existing = new Set<string>();
    const client = getSupabaseClient();

    for (let index = 0; index < slugs.length; index += 200) {
        const { data, error } = await client.from('Article').select('slug').in('slug', slugs.slice(index, index + 200));

        if (error) {
            throw new Error(`Could not check existing articles: ${error.message}`);
        }

        for (const row of (data ?? []) as { slug: string }[]) {
            existing.add(row.slug);
        }
    }

    return existing;
}

async function main(): Promise<number> {
    const args = process.argv.slice(2).map((arg) => arg.trim()).filter((arg) => arg.length > 0);
    const flags = new Set(args.filter((arg) => arg.startsWith('--')));
    const positionals = args.filter((arg) => !arg.startsWith('--'));

    const unknownFlag = [...flags].find((flag) => !KNOWN_FLAGS.has(flag));

    if (unknownFlag || positionals.length !== 1) {
        console.error(unknownFlag ? `Unknown option: ${unknownFlag}` : 'Please provide exactly one directory.');
        console.error(USAGE);
        return 1;
    }

    const directory = path.resolve(positionals[0]);

    if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
        console.error(`Not a directory: ${directory}`);
        return 1;
    }

    const files = collectFiles(directory, flags.has('--recursive'));

    if (files.length === 0) {
        console.error(`No .md or .mdx files found in ${directory}`);
        return 1;
    }

    console.log(`Validating ${files.length} file(s) from ${directory} ...`);
    const { planned, errors } = planImport(files);

    if (errors.length > 0) {
        console.error(`\n${errors.length} file(s) failed validation — nothing was imported:\n`);
        for (const message of errors) console.error(`  ✗ ${message}\n`);
        return 1;
    }

    const existing = await fetchExistingSlugs(planned.map((article) => article.slug));
    const updateExisting = flags.has('--update-existing');

    console.log('');
    for (const article of planned) {
        const action = existing.has(article.slug) ? (updateExisting ? 'update' : 'skip  ') : 'insert';
        console.log(`  ${action}  ${article.slug}  ←  ${path.relative(directory, article.filePath)}`);
    }

    if (flags.has('--dry-run')) {
        console.log('\nDry run: no changes written.');
        return 0;
    }

    const client = getSupabaseClient();
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const failures: string[] = [];

    for (const article of planned) {
        const exists = existing.has(article.slug);

        if (exists && !updateExisting) {
            skipped += 1;
            continue;
        }

        try {
            const row = await buildArticleRow(client, article.parsed);
            const { error } = exists
                ? await client.from('Article').update(row).eq('slug', article.slug)
                : await client.from('Article').insert([{ slug: article.slug, ...row }]);

            if (error) throw new Error(error.message);

            if (exists) updated += 1;
            else inserted += 1;
        } catch (error: unknown) {
            failures.push(`${article.slug}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    console.log(`\nDone: ${inserted} inserted, ${updated} updated, ${skipped} skipped, ${failures.length} failed.`);

    if (failures.length > 0) {
        for (const message of failures) console.error(`  ✗ ${message}`);
        return 2;
    }

    return 0;
}

main()
    .then((code) => process.exit(code))
    .catch((error: unknown) => {
        console.error('Error:', error instanceof Error ? error.message : error);
        process.exit(1);
    });
