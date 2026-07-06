const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const logoPath = path.join(root, 'logo.svg');
const buildDir = path.join(root, 'build');
const iconPngPath = path.join(buildDir, 'icon.png');
const iconIcoPath = path.join(buildDir, 'icon.ico');
const iconBackground = '#e3185d';

const pngsToIco = (pngBuffers) => {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngBuffers.length, 4);

  const entries = [];
  let offset = 6 + pngBuffers.length * 16;

  for (const { size, buffer } of pngBuffers) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += buffer.length;
  }

  return Buffer.concat([header, ...entries, ...pngBuffers.map((item) => item.buffer)]);
};

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  fs.mkdirSync(buildDir, { recursive: true });
  const svg = fs.readFileSync(logoPath, 'utf8');

  const window = new BrowserWindow({
    width: 256,
    height: 256,
    show: false,
    transparent: true,
    frame: false,
    webPreferences: {
      backgroundThrottling: false,
      offscreen: true,
    },
  });

  const html = `
    <!doctype html>
    <html>
      <head>
        <style>
          html, body { margin: 0; width: 256px; height: 256px; background: ${iconBackground}; overflow: hidden; }
          body { display: flex; align-items: center; justify-content: center; }
          svg { width: 210px; height: 210px; display: block; }
          svg, svg * { fill: #ffffff !important; color: #ffffff !important; }
        </style>
      </head>
      <body>
        ${svg}
      </body>
    </html>
  `;

  await window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  await new Promise((resolve) => setTimeout(resolve, 300));
  const image = await window.webContents.capturePage();
  const sizes = [256, 128, 64, 48, 32, 16];
  const pngBuffers = sizes.map((size) => ({
    size,
    buffer: image.resize({ width: size, height: size }).toPNG(),
  }));

  fs.writeFileSync(iconPngPath, pngBuffers[0].buffer);
  fs.writeFileSync(iconIcoPath, pngsToIco(pngBuffers));
  window.close();
  app.quit();
});
