// Builds index.html (fragment for Artifact hosting) and site/index.html (standalone for Vercel)
const fs = require('fs'), path = require('path');
const dir = __dirname;
const src = fs.readFileSync(path.join(dir, 'src.html'), 'utf8');
const data = fs.readFileSync(path.join(dir, 'data.js'), 'utf8') + fs.readFileSync(path.join(dir, 'logos.js'), 'utf8');
const frag = src.replace('/*__DATA__*/', data);
fs.writeFileSync(path.join(dir, 'index.html'), frag);
const cut = frag.indexOf('<svg width="0"');
const head = frag.slice(0, cut).replace(/<meta name="claude:[^>]*>\n?/, '').trim();
const page = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n${head}\n<meta name="description" content="Jobs, internships and scholarships for students and fresh graduates.">\n</head>\n<body>\n${frag.slice(cut).trim()}\n</body>\n</html>\n`;
fs.mkdirSync(path.join(dir, 'site'), { recursive: true });
fs.writeFileSync(path.join(dir, 'site', 'index.html'), page);
console.log('built');
