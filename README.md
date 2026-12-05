# Retani page builder (`local_retanipage_builder`)

Build site pages from blocks in a drag-and-drop editor, publish them, decide who can see them, and add them to the
site menu.

## Requirements

- Moodle 5.3 (version 2026100200 or later)
- Theme `theme_retani_studio` 2026112404 or later
- Optional: `local_retani_pro`, which adds Pro blocks, templates and features (custom CSS, revisions, import/export,
  audiences, mega menus and multiple menus)

## Installation

1. Copy this folder to `public/local/retanipage_builder`.
2. Run the upgrade, either in **Site administration › Notifications** or on the command line:

   ```bash
   php admin/cli/upgrade.php --non-interactive
   ```

3. Purge caches (`php admin/cli/purge_caches.php`).

## Usage

- **Pages:** go to **Site administration › Appearance › Pages** (`/local/retanipage_builder/index.php`) to create, edit,
  publish and archive pages.
- **Navigation:** use the **Navigation** tab on the same screen to manage the site menu.

Capabilities:

| Capability | Allows |
|---|---|
| `local/retanipage_builder:managepages` | Creating, editing, publishing and deleting pages |
| `local/retanipage_builder:managenavigation` | Editing the site menu |

## Page URLs

A published page is reachable at any of these addresses:

| URL | Notes |
|---|---|
| `/r.php/local_retanipage_builder/pages/{slug}` | Moodle router; always works |
| `/local_retanipage_builder/pages/{slug}` | When the web server sends unknown paths to `r.php` (`$CFG->routerconfigured`) |
| `/local/retanipage_builder/view.php?slug={slug}` | Also `view.php/{slug}` or `view.php?id={id}` |
| `/pages/{slug}` | Short URL; needs the rewrite rule below |

## Short URLs

The plugin can link pages as `/pages/{slug}`. The web server has to rewrite that path to the page, so set up the rule
**before** you turn on the setting. Otherwise page links will return 404.

### 1. Apache (`.htaccess`)

Put this in `public/.htaccess`, the web root where `public/config.php` lives:

```apache
# Short URLs for pages built with local_retanipage_builder.
#   /pages/{slug}  ->  /local/retanipage_builder/view.php?slug={slug}
<IfModule mod_rewrite.c>
    RewriteEngine On

    RewriteRule ^pages/([A-Za-z0-9_-]+)/?$ local/retanipage_builder/view.php?slug=$1 [L,QSA]
</IfModule>
```

- The address in the browser stays `/pages/{slug}`.
- `QSA` passes query strings such as `?preview=1` on to the page.
- The rule points at `view.php` and not at `r.php`, because Moodle's router matches the path the browser requested,
  and that would still be `/pages/{slug}`.

Apache must have `mod_rewrite` enabled and allow `.htaccess` overrides for the web root, or the file is ignored:

```bash
sudo a2enmod rewrite
```

```apache
<Directory /var/www/html/moodle/public>
    AllowOverride FileInfo
</Directory>
```

Reload Apache afterwards (`sudo systemctl reload apache2`).

### 2. nginx

nginx does not read `.htaccess`. Add this rule to the `server` block instead:

```nginx
rewrite ^/pages/([A-Za-z0-9_-]+)/?$ /local/retanipage_builder/view.php?slug=$1 last;
```

### 3. Turn on the setting

1. Go to **Site administration › Plugins › Local plugins › Retani page builder**.
2. Tick **Short page URLs**.
3. Check that a published page opens at `https://your.site/pages/{slug}`.

## Development

```bash
# React builder (TypeScript, esbuild)
cd public/local/retanipage_builder/js/esm && npx grunt esm

# AMD modules
cd public/local/retanipage_builder/amd && npx grunt amd

# Tests (inside the webserver container)
vendor/bin/phpunit public/local/retanipage_builder/tests

# Coding style
phpcs --standard=moodle public/local/retanipage_builder
```

## License

2026 Okeowo Aderemi. GNU GPL v3 or later.
