# S2 Backend Mini Project

## PostgreSQL setup

The API connects to PostgreSQL using `DATABASE_URL`. Create the database, then run
[`sql/init.sql`](./sql/init.sql) to create the `users` and `event_registrations` tables.
The role used by the API must have privileges on those tables and their sequences.

If `sql/init.sql` was run by a different database role, the API can start while queries
fail with errors such as `permission denied for table users`. To repair the privileges:

1. Identify the username (database role) in the API's `DATABASE_URL`. Do not share the
   full connection string because it contains a password.
2. Connect to the same database using its owner or a PostgreSQL administrator.
3. Run this from the repository root, replacing `app_user` with the API's database role:

   ```sh
   psql "$DATABASE_ADMIN_URL" -v app_role=app_user -f sql/grant_app_permissions.sql
   ```

   `DATABASE_ADMIN_URL` must be set in your shell to the administrator/owner connection
   string for this database. The script grants only the table and sequence privileges
   required by the API; it does not change table ownership or grant database-wide access.

Then restart the API and try the request again. `GET /health` only confirms that the
HTTP server is running; it does not check database access.

## API access

- `POST /api/auth/register` and `POST /api/auth/login` are public, but require working
  access to the `users` table.
- `/api/registrations` requires a bearer token. A `user` can read registrations; creating,
  updating, and deleting registrations require an `admin` token. Missing authentication
  returns `401`, and insufficient permissions return `403`.
- Registration create/update requests must also pass the request validation rules and
  database constraints.

After registering an account, configure or seed an admin account before testing the
registration write endpoints.
