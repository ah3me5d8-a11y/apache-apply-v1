# Extraction notes

Source: the published Perchance page linked in the request. The published HTML template, CSS, and public source-manifest files (`src/app.js`, `src/zones.js`, `src/config.js`, `src/supabase.sql`, and `README.md`) were retrieved. The page template contained the complete markup and CSS; the listed source files were all available.

Changes for the standalone copy: added a normal HTML document/head and viewport metadata; removed the Perchance wrapper's embedded template scripts and source paths; kept the app and zone scripts local under `src/`; made the config file load first; removed Perchance-specific hosting guidance; removed the remote Google Fonts link and use the system Arabic font stack instead. The form behavior, validation, review modal, localStorage demo mode, and reference generation remain in the original app script.

The original published config had empty Supabase URL and anon key. The standalone config is also blank; no credentials were accessed or added. The Supabase SQL is included for reference, not executed.
