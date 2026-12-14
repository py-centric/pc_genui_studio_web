# DirectAdmin Deployment Guide

## PyCentric GenUI Studio - Production Release

**Version:** 1.0  
**Target:** HostAfrica DirectAdmin Apache hosting  
**PHP Requirement:** 8.2 or newer  
**Last Updated:** 2026-12-14

## Overview

This document describes the production deployment of the PyCentric GenUI Studio web interface on
HostAfrica DirectAdmin. The setup uses Apache with a hardened `.htaccess` configuration, PHP 8.2+ via
php-fpm, and static asset serving through DirectAdmin's file manager or custom Apache directives.

## Prerequisites

- DirectAdmin control panel access (admin level)
- PHP 8.2+ with php-fpm enabled
- Apache 2.4+ with `.htaccess` support
- File transfer via FTP, SFTP, or DirectAdmin file manager

## Step 1: File Upload

1. Upload all project files to the DirectAdmin home directory, typically `/public_html/` or a
   subdomain document root.
2. Ensure the `.htaccess` file is placed in the **same directory** as the `index.html` and any PHP
   entry points.
3. Upload the `deploy/` directory if you wish to keep deployment scripts and future guides:
   ```
   /public_html/deploy/directadmin-deploy.md
   ```

> **Note:** DirectAdmin's default file manager preserves file permissions. If `.htaccess` appears
   to have no effect, check that `AllowOverride All` is set in the DirectAdmin Apache configuration
   for the domain's `httpd.conf` virtual host block.

## Step 2: PHP Configuration

DirectAdmin allows per-domain PHP version selection and php-fpm configuration.

1. Navigate to **Domain Setup** > select your domain > **PHP Configuration**.
2. Select **PHP 8.2** or **PHP 8.3** (or newer) from the dropdown.
3. Enable **php-fpm** if offered; otherwise, `suPHP` or `mod_php` are acceptable provided the
   `.htaccess` PHP value directives are honored.
4. Set the `open_basedir` path to include the project root, e.g.:
   ```
   /home/yourdirectadminuser/public_html:/tmp:/var/tmp
   ```
5. Disable the following dangerous PHP functions (already declared in `.htaccess`, but confirm
   via php.ini if using `suPHP`):
   - `exec`, `passthru`, `shell_exec`, `system`
   - `proc_open`, `proc_get_status`, `system`
   - `putenv`, `symlink`, `ini_alter`, `dl`

## Step 3: Verify `.htaccess` is Active

After uploading, test the following:

- **Directory listing should be disabled:** Browse to a folder lacking an `index.html`. The server
  should return a "403 Forbidden" or "404 Not Found" response, never a file listing.
- **Security headers present:** Use a tool like `curl -I https://yourdomain.com/` and verify:
  - `X-Frame-Options: SAMEORIGIN`
  - `X-Content-Type-Options: nosniff`
  - `X-XSS-Protection: 1; mode=block`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Content-Security-Policy: default-src 'self'; ...`
- **PHP syntax check:** Run `php -l` against any `.php` files in the tree. Example:
  ```
  php -l index.php
  ```
  Expected output: `No syntax errors detected in index.php`

## Step 4: Optional - HTTPS Redirect (Uncomment if SSL is active)

If your DirectAdmin domain has a valid Let's Encrypt or Comodo SSL certificate, you may uncomment
the following block in `.htaccess` to force HTTPS:

```
RewriteEngine on
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}$1 [R=301,L]
```

> **HostAfrica Note:** Some HostAfrica DirectAdmin plans require the SSL toggle to be flipped in
> the DirectAdmin dashboard *before* the `.htaccess` rewrite will function without causing infinite
> redirect loops. If in doubt, enable HTTPS via the DirectAdmin SSL manager first.

## Step 5: Production Checklist

- [ ] `.htaccess` uploaded and `Options -Indexes` active (no directory listing)
- [ ] PHP version set to 8.2+ in DirectAdmin PHP Configuration
- [ ] `open_basedir` set to project root + temp dirs
- [ ] Dangerous PHP functions disabled
- [ ] Security headers verified via `curl -I`
- [ ] `php -l` passes for all `.php` files (zero errors)
- [ ] No external CDN references in generated HTML/exports (verify `index.html` and export outputs)
- [ ] Interactive calculator/UI generation tested (load preset, run prompts, generate exports)
- [ ] Invalid schema handling: `validateSchema` fails closed on malformed input (see test suite)

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| `.htaccess` ignored | `AllowOverride All` not set in `httpd.conf` | Add/verify `AllowOverride All` in DirectAdmin Apache config, or move directives to `php.ini` |
| PHP files downloading instead of executing | `SetHandler` not matched, or `AddType` missing | Ensure `.htaccess` has `SetHandler application/x-httpd-php` for `.php` files, or add `AddHandler application/x-httpd-php .php` |
| HTTPS redirect loop | SSL not enabled in DirectAdmin dashboard | Enable SSL in DirectAdmin first, then uncomment the Rewrite block in `.htaccess` |
| `Content-Security-Policy` header missing | HostAfrica strips custom headers | Contact HostAfrica support; alternatively, set headers via PHP `header()` in entry scripts |

## Version History

| Date | Version | Change |
|---|---|---|
| 2026-12-14 | 1.0 | Initial release for HostAfrica DirectAdmin |

---
*Generated by PyCentric GenUI Studio deployment v1.0*