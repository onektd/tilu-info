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