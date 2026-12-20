// Full row of the Supabase Article table (see scripts/sql/DDL/createTable.sql).
// Columns added by the feature migrations are optional so the app keeps working
// against databases where those migrations have not been run yet.
export default interface ArticleRecordType {
    slug: string;
    title: string;
    description: string;
    cover_image_url: string;
    date: string;
    reading_time: string;
    content: string;
    tags: string[] | null;
    github_gists: string[] | null;
    articleAuthorName: string;
    articleAuthorDescription: string;
    articleAuthorProfileImageURL: string;
    updated_at: string;
    // createAdminAndPublishingWorkflow.sql
    published?: boolean;
    publish_at?: string | null;
    // createAuthorsTable.sql
    author_id?: string | null;
    // createSeriesTable.sql
    series_id?: string | null;
    series_order?: number | null;
}
