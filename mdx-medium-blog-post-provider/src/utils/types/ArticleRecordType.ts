// Full row of the Supabase Article table (see scripts/sql/DDL/createTable.sql)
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
}
