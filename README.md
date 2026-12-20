# Linknest

Public link directory with password-protected editing. No build dependencies.

## Deploy on Vercel

1. Import the GitHub repository into Vercel. Use Other as the framework and leave build settings at defaults.
2. Connect an Upstash Redis database through Vercel Marketplace under Storage. Ensure the project has UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL and KV_REST_API_TOKEN). Use a dedicated database with eviction disabled.
3. In Settings → Environment Variables, set ADMIN_PASSWORD to a long random password from a password manager for Production. Keep secrets out of Git and use separate storage for previews.
4. Deploy or redeploy after setting variables. Open the production URL, select Admin, sign in and add a category and links. Sign out when finished. Verify the URL in a private window.

Visitors see saved links on page load or refresh. All names and URLs are public. Avoid secrets and signed URLs. The directory starts empty. Links in an earlier standalone HTML file stay in that browser and must be added separately. The admin password remains in page memory until sign-out or reload.

The API stores a single versioned document up to 500 KB. Concurrent edits from stale tabs are rejected. Run tests with Node 22+ using node --test.

## Organize links

Groups and folders start collapsed on every page load. Click a group heading or folder row to expand or collapse it. Search reveals matching links even in collapsed folders. Standalone rows open their destination in a new tab.

In Admin mode, Add link defaults to Standalone link. Use the plus beside a folder to add directly to it. Edit a link through its three-dot menu to change its location. All links use a chain icon. Colors cycle automatically by position within each group or folder. Existing categories and links need no migration.

## Team groups and ordering

Sign in as Admin and choose New group. Assign a group when creating or editing a category or standalone link. Existing items start in Ungrouped. Removing a group preserves its contents in Ungrouped.

Clear search to show the drag handles. Drag a handle to the top or bottom half of a row to place it before or after that row. Drop on a group heading or an empty group to append. With a handle focused, use Up or Down to reorder in the group. Changes save automatically and everyone sees the saved order on refresh. Groups organize the public directory and do not restrict access.
