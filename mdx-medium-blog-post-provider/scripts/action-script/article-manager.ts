import deleteArticle from '../../src/utils/functions/crud/deleteArticle';
import fetchArticle from '../../src/utils/functions/crud/fetchArticle';
import fetchAllArticles from '../../src/utils/functions/crud/fetchAllArticles';
import insertArticle from '../../src/utils/functions/crud/insertArticle';
import updateArticle from '../../src/utils/functions/crud/updateArticle';

// Instructions to run this script
/*
    # Insert an article (slug = filename, or the frontmatter `slug` if present)
    npx tsx article-manager.ts insert article-file

    # Insert an article with the slug auto-derived from its title
    npx tsx article-manager.ts insert article-file --slug-from-title

    # Delete an article
    npx tsx article-manager.ts delete article-slug

    # Update an article
    npx tsx article-manager.ts update article-slug new-article-file

    # Fetch a single article
    npx tsx article-manager.ts fetch article-slug

    # Fetch all articles
    npx tsx article-manager.ts fetchAll
*/

type Operation = 'insert' | 'delete' | 'update' | 'fetch' | 'fetchAll';

const OPERATIONS: readonly Operation[] = ['insert', 'delete', 'update', 'fetch', 'fetchAll'];
const KNOWN_FLAGS = new Set<string>(['--slug-from-title']);

const USAGE = [
    'Usage: npx tsx article-manager.ts <operation> [args] [--slug-from-title]',
    '  insert   <fileName> [--slug-from-title]',
    '  delete   <articleSlug>',
    '  update   <articleSlug> <fileName>',
    '  fetch    <articleSlug>',
    '  fetchAll',
].join('\n');

function exitWithUsage(message: string): never {
    console.error(message);
    console.error(USAGE);
    process.exit(1);
}

// Split CLI arguments into positionals and --flags, rejecting unknown flags
const rawArgs = process.argv.slice(2).map((arg) => arg.trim()).filter((arg) => arg.length > 0);
const flags = new Set(rawArgs.filter((arg) => arg.startsWith('--')));
const [operationArg, articleName, newArticleFile] = rawArgs.filter((arg) => !arg.startsWith('--'));

for (const flag of flags) {
    if (!KNOWN_FLAGS.has(flag)) {
        exitWithUsage(`Unknown option: ${flag}`);
    }
}

if (!operationArg) {
    exitWithUsage('Please provide an operation');
}

if (!(OPERATIONS as readonly string[]).includes(operationArg)) {
    exitWithUsage(`Invalid operation: ${operationArg}`);
}

const operation = operationArg as Operation;

// Article action function for working with blog articles
async function articleActionHandler(): Promise<void> {
    switch (operation) {
        case 'insert': {
            if (!articleName) {
                exitWithUsage('Please provide a filename for insert operation');
            }

            console.log(`Inserting article with filename: ${articleName}`);
            const slug = await insertArticle(articleName, { slugFromTitle: flags.has('--slug-from-title') });
            console.log(`Article successfully inserted with slug "${slug}"!`);
            break;
        }

        case 'delete': {
            if (!articleName) {
                exitWithUsage('Please provide an article name for delete operation');
            }

            console.log(`Deleting article: ${articleName}`);
            await deleteArticle(articleName);
            console.log('Article successfully deleted!');
            break;
        }

        case 'update': {
            if (!articleName || !newArticleFile) {
                exitWithUsage('Please provide both the article slug and the filename for update operation');
            }

            console.log(`Updating article ${articleName} with content from ${newArticleFile}`);
            await updateArticle(articleName, newArticleFile);
            console.log('Article successfully updated!');
            break;
        }

        case 'fetch': {
            if (!articleName) {
                exitWithUsage('Please provide an article name for fetch operation');
            }

            console.log(`Fetching article: ${articleName}`);
            const article = await fetchArticle(articleName);

            if (!article) {
                throw new Error(`Article not found: ${articleName}`);
            }

            console.log('Article fetched:', article);
            break;
        }

        case 'fetchAll': {
            console.log('Fetching all articles...');
            const articles = await fetchAllArticles();
            console.log(`All articles (${articles.length}):`, articles);
            break;
        }
    }
}

articleActionHandler().catch((error: unknown) => {
    console.error('Error:', error instanceof Error ? error.message : error);
    process.exit(1);
});
