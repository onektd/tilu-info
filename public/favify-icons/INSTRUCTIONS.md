# Favify — Icon & Manifest Installation Guide

Generated with **Favify** (https://github.com/onektd/favify · Built by https://ktd.one).

## Bundle Contents
- `assets/` — Drop-in web favicons (`favicon.ico`, `favicon.svg`, `16x16`, `32x32`, `48x48`), `apple-touch-icon.png`, PWA icons (`192x192`, `512x512`, maskable), and `site.webmanifest`.
- `ios/AppIcon.appiconset/` — Xcode iOS app icon catalog (`Contents.json` + 12 standard sizes).
- `android/` — Play Store `512x512` icon and `mipmap-mdpi` through `mipmap-xxxhdpi` launcher icons.
- `snippets/` — Ready-to-paste integration files for HTML, React, Next.js, Ruby on Rails, Node, Node CLI, Gulp, Grunt, and ASP.NET Core.
- `favify.json` & `source/` — Upload this `.zip` back into Favify anytime to tweak and re-export your icons.

---

## HTML (`snippets/head-snippet.html`)

1. Extract the assets/ folder into the root of your website so files are accessible at /assets/favicon.ico, /assets/favicon.svg, etc.
2. Paste the following <link> and <meta> tags inside the <head> section of your HTML pages.

```
<link rel="icon" href="/assets/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="Tilu Info">
<link rel="manifest" href="/assets/site.webmanifest">
<meta name="theme-color" content="#fa423a">
```

---

## React (`snippets/FavifyHead.tsx`)

1. Copy the assets/ folder into your React project’s public/ directory (public/assets/).
2. Render <FavifyHead /> in your root App component (React 19 automatically hoists <link> and <meta> tags to <head>), or place the tags inside index.html.

```
export function FavifyHead() {
  return (
    <>
      <link rel="icon" href="/assets/favicon.ico" sizes="48x48" />
      <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml" />
      <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32x32.png" />
      <link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon-16x16.png" />
      <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png" />
      <meta name="apple-mobile-web-app-title" content="Tilu Info" />
      <link rel="manifest" href="/assets/site.webmanifest" />
      <meta name="theme-color" content="#fa423a" />
    </>
  );
}
```

---

## Next.js (`snippets/nextjs-metadata.ts`)

1. Copy the assets/ folder into your Next.js public/ directory (public/assets/).
2. Add the following viewport and metadata exports to your root src/app/layout.tsx (or app/layout.tsx).

```
import type { Metadata, Viewport } from 'next';

export const viewport: Viewport = {
  themeColor: '#fa423a',
};

export const metadata: Metadata = {
  title: 'Tilu Info',
  description: 'Adaptive Kiosk Display System',
  manifest: '/assets/site.webmanifest',
  appleWebApp: {
    title: 'Tilu Info',
  },
  icons: {
    icon: [
      { url: '/assets/favicon.ico', sizes: '48x48' },
      { url: '/assets/favicon.svg', type: 'image/svg+xml' },
      { url: '/assets/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/assets/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/assets/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};
```

---

## Ruby on Rails (`snippets/_favify_head.html.erb`)

1. Place the assets/ folder inside your Rails public/ directory (public/assets/).
2. Render these ERB helpers inside the <head> of app/views/layouts/application.html.erb.

```
<%= favicon_link_tag '/assets/favicon.ico', rel: 'icon', sizes: '48x48' %>
<%= favicon_link_tag '/assets/favicon.svg', rel: 'icon', type: 'image/svg+xml' %>
<%= favicon_link_tag '/assets/favicon-32x32.png', rel: 'icon', type: 'image/png', sizes: '32x32' %>
<%= favicon_link_tag '/assets/favicon-16x16.png', rel: 'icon', type: 'image/png', sizes: '16x16' %>
<%= favicon_link_tag '/assets/apple-touch-icon.png', rel: 'apple-touch-icon', type: 'image/png', sizes: '180x180' %>
<meta name="apple-mobile-web-app-title" content="Tilu Info">
<link rel="manifest" href="/assets/site.webmanifest">
<meta name="theme-color" content="#fa423a">
```

---

## Node (`snippets/node-express.js`)

1. Copy the assets/ folder into your project’s public/assets/ directory.
2. Serve /assets statically in Express/Fastify and include FAVIFY_HEAD_TAGS in your HTML layout or template engine.

```
import express from 'express';
import path from 'node:path';

const app = express();
app.use('/assets', express.static(path.join(process.cwd(), 'public/assets')));

export const FAVIFY_HEAD_TAGS = `
<link rel="icon" href="/assets/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="Tilu Info">
<link rel="manifest" href="/assets/site.webmanifest">
<meta name="theme-color" content="#fa423a">
`;
```

---

## Node CLI (`snippets/install-favify.sh`)

1. Save favify-icons.zip to your project root or Downloads folder.
2. Run the following CLI commands to extract assets/ into public/assets/ and copy the snippets.

```
# 1. Create public/assets directory and extract icons
mkdir -p public/assets
unzip -o favify-icons.zip "assets/*" -d public/

# 2. Verify extracted favicon and manifest files
ls -la public/assets
```

---

## Gulp (`snippets/gulpfile.favify.js`)

1. Place the extracted assets/ folder inside src/assets/.
2. Add this Gulp task to your gulpfile.js to copy all Favify icons and site.webmanifest into dist/assets/ during builds.

```
import gulp from 'gulp';

export function copyFavifyAssets() {
  return gulp
    .src('src/assets/{favicon*,apple-touch-icon.png,icon-*.png,site.webmanifest}', { encoding: false })
    .pipe(gulp.dest('dist/assets'));
}

export default gulp.series(copyFavifyAssets);
```

---

## Grunt (`snippets/Gruntfile.favify.js`)

1. Place the extracted assets/ folder inside src/assets/.
2. Configure grunt-contrib-copy in your Gruntfile.js to copy the Favify assets into dist/assets/.

```
module.exports = function (grunt) {
  grunt.initConfig({
    copy: {
      favify: {
        expand: true,
        cwd: 'src/assets/',
        src: ['favicon*', 'apple-touch-icon.png', 'icon-*.png', 'site.webmanifest'],
        dest: 'dist/assets/',
      },
    },
  });

  grunt.loadNpmTasks('grunt-contrib-copy');
  grunt.registerTask('icons', ['copy:favify']);
};
```

---

## ASP.NET Core (`snippets/_FavifyHead.cshtml`)

1. Copy the assets/ folder into your ASP.NET Core wwwroot/ directory (wwwroot/assets/).
2. Include the following Razor markup inside the <head> of Pages/Shared/_Layout.cshtml or Views/Shared/_Layout.cshtml.

```
<link rel="icon" href="~/assets/favicon.ico" sizes="48x48" />
<link rel="icon" href="~/assets/favicon.svg" type="image/svg+xml" />
<link rel="icon" type="image/png" sizes="32x32" href="~/assets/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="~/assets/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="~/assets/apple-touch-icon.png" />
<meta name="apple-mobile-web-app-title" content="Tilu Info" />
<link rel="manifest" href="~/assets/site.webmanifest" />
<meta name="theme-color" content="#fa423a" />
```

---
