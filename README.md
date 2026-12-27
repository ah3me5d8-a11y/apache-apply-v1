# Apache static site

Arabic RTL recruitment landing page for delivery riders in Cairo and Giza. The HTML and CSS are in `index.html`; local behavior and zone data are in `src/app.js` and `src/zones.js`.

## Run locally

Serve this directory with any static web server. For example, from this directory run `python3 -m http.server 8000`, then open `http://localhost:8000`.

## Form storage

`src/config.js` is loaded before the app code. Leave `url` and `anonKey` blank for demo mode. Successful test applications are stored in that browser's localStorage only and are not sent anywhere. To use Supabase, add the project URL and anon/publishable key to `src/config.js`, then apply `src/supabase.sql` in that project's SQL editor. Do not use a service-role key in browser code. Configured submissions use the `applications` table.

The Supabase-enabled path still loads `@supabase/supabase-js` v2 from esm.sh when an application is submitted, so that path needs internet access. The static page itself has no Perchance dependency; the previous remote Cairo font was removed and system Arabic fonts are used.

## Notes

No deployment or account changes have been made. The footer preserves the page's statement that Apache is an independent recruitment platform and not Rabbit's official site.
