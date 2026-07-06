import { BrowserWindow, clipboard, globalShortcut, ipcMain } from 'electron';
import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';

export type HotkeySettings = {
  enabled: boolean;
  accelerator: string;
};

const DEFAULT_SETTINGS: HotkeySettings = {
  enabled: true,
  accelerator: 'Alt+F',
};

let settingsPath = '';
let currentSettings: HotkeySettings = DEFAULT_SETTINGS;
let mainWindowProvider: () => BrowserWindow | null = () => null;
let lastSelectedText = '';
let currentRegistered = false;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeSettings = (value: Partial<HotkeySettings> | null | undefined): HotkeySettings => ({
  enabled: value?.enabled ?? DEFAULT_SETTINGS.enabled,
  accelerator: value?.accelerator?.trim() || DEFAULT_SETTINGS.accelerator,
});

const readSettings = () => {
  try {
    if (!settingsPath || !fs.existsSync(settingsPath)) return DEFAULT_SETTINGS;
    return normalizeSettings(JSON.parse(fs.readFileSync(settingsPath, 'utf8')));
  } catch {
    return DEFAULT_SETTINGS;
  }
};

const saveSettings = (settings: HotkeySettings) => {
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf8');
};

const sendCopyShortcut = () =>
  new Promise<void>((resolve) => {
    const command = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Keyboard {
  [DllImport("user32.dll")]
  public static extern void keybd_event(byte bVk, byte bScan, int dwFlags, UIntPtr dwExtraInfo);
}
"@
$KEYUP = 0x0002
$ALT = 0x12
$CTRL = 0x11
$F = 0x46
$C = 0x43
[Keyboard]::keybd_event($ALT, 0, $KEYUP, [UIntPtr]::Zero)
[Keyboard]::keybd_event($F, 0, $KEYUP, [UIntPtr]::Zero)
Start-Sleep -Milliseconds 80
[Keyboard]::keybd_event($CTRL, 0, 0, [UIntPtr]::Zero)
[Keyboard]::keybd_event($C, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Milliseconds 30
[Keyboard]::keybd_event($C, 0, $KEYUP, [UIntPtr]::Zero)
[Keyboard]::keybd_event($CTRL, 0, $KEYUP, [UIntPtr]::Zero)
`;

    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-STA',
        '-WindowStyle',
        'Hidden',
        '-Command',
        command,
      ],
      { windowsHide: true },
      () => resolve()
    );
  });

const captureSelectedText = async () => {
  const previousText = clipboard.readText();
  clipboard.writeText('');
  await sendCopyShortcut();

  for (let attempt = 0; attempt < 12; attempt += 1) {
    await delay(100);
    const text = clipboard.readText().trim();
    if (text) {
      return text;
    }
  }

  clipboard.writeText(previousText);
  throw new Error('未读取到选中文本，请先选中文字后再按快捷键');
};

const focusMainWindow = async () => {
  const window = mainWindowProvider();
  if (!window) return null;

  if (window.isMinimized()) window.restore();
  window.show();
  window.moveTop();
  window.setAlwaysOnTop(true, 'screen-saver');
  window.focus();
  setTimeout(() => {
    if (!window.isDestroyed()) {
      window.setAlwaysOnTop(false);
    }
  }, 600);

  if (!window.webContents.isLoadingMainFrame()) return window;

  await new Promise<void>((resolve) => {
    window.webContents.once('did-finish-load', () => resolve());
    setTimeout(resolve, 1200);
  });
  return window;
};

const handleGlobalSearch = async () => {
  try {
    const text = await captureSelectedText();
    if (!text) return;

    lastSelectedText = text;
    const window = await focusMainWindow();
    window?.webContents.send('hotkey:search', text);
  } catch (error) {
    const window = await focusMainWindow();
    window?.webContents.send('hotkey:error', error instanceof Error ? error.message : String(error));
  }
};

const registerCurrentShortcut = () => {
  globalShortcut.unregisterAll();
  currentRegistered = false;
  if (!currentSettings.enabled) return currentRegistered;
  currentRegistered = globalShortcut.register(currentSettings.accelerator, () => {
    void handleGlobalSearch();
  });
  return currentRegistered;
};

export const registerHotkeyHandlers = (userDataPath: string, getMainWindow: () => BrowserWindow | null) => {
  settingsPath = path.join(userDataPath, 'hotkey-settings.json');
  mainWindowProvider = getMainWindow;
  currentSettings = readSettings();
  registerCurrentShortcut();

  ipcMain.handle('hotkey:getSettings', () => ({
    ...currentSettings,
    registered: currentRegistered,
    lastSelectedText,
  }));

  ipcMain.handle('hotkey:updateSettings', (_event, value: Partial<HotkeySettings>) => {
    const next = normalizeSettings(value);
    globalShortcut.unregisterAll();
    currentSettings = next;
    registerCurrentShortcut();
    saveSettings(currentSettings);
    return {
      ...currentSettings,
      registered: currentRegistered,
    };
  });

  ipcMain.handle('hotkey:triggerSearch', async () => {
    await handleGlobalSearch();
    return { success: true, text: lastSelectedText };
  });
};

export const unregisterHotkeys = () => {
  globalShortcut.unregisterAll();
};
