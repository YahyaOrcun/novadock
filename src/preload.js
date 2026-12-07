const { contextBridge, ipcRenderer, webUtils } = require('electron');

const on = (channel) => (cb) => {
  const fn = (_e, data) => cb(data);
  ipcRenderer.on(channel, fn);
  return () => ipcRenderer.removeListener(channel, fn);
};

contextBridge.exposeInMainWorld('nova', {
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (patch) => ipcRenderer.invoke('settings:update', patch),
    setSecret: (key, value) => ipcRenderer.invoke('settings:setSecret', key, value),
    onChange: on('settings:changed'),
    onSection: on('settings:section')
  },
  dock: {
    setIgnoreMouse: (v) => ipcRenderer.invoke('dock:setIgnoreMouse', v),
    onLayout: on('dock:layout')
  },
  quit: () => ipcRenderer.invoke('app:quit'),
  audio: {
    get: () => ipcRenderer.invoke('audio:get'),
    set: (pct) => ipcRenderer.invoke('audio:set', pct),
    mute: (m) => ipcRenderer.invoke('audio:mute', m)
  },
  net: { status: (force) => ipcRenderer.invoke('net:status', force) },
  shortcut: (name) => ipcRenderer.invoke('sys:shortcut', name),
  openMs: (uri) => ipcRenderer.invoke('open:ms', uri),
  power: (action) => ipcRenderer.invoke('power:action', action),
  openSettings: (section) => ipcRenderer.invoke('open:settings', section),
  openUrl: (url) => ipcRenderer.invoke('open:url', url),
  spotify: {
    now: () => ipcRenderer.invoke('spotify:now'),
    control: (a) => ipcRenderer.invoke('spotify:control', a),
    connect: () => ipcRenderer.invoke('spotify:connect'),
    disconnect: () => ipcRenderer.invoke('spotify:disconnect'),
    redirectUri: () => ipcRenderer.invoke('spotify:redirectUri')
  },
  ai: { usage: (force) => ipcRenderer.invoke('ai:usage', force) },
  system: { stats: () => ipcRenderer.invoke('system:stats') },
  apps: {
    list: () => ipcRenderer.invoke('apps:list'),
    launch: (p) => ipcRenderer.invoke('apps:launch', p),
    add: () => ipcRenderer.invoke('apps:add'),
    importTaskbar: () => ipcRenderer.invoke('apps:importTaskbar'),
    context: (exe) => ipcRenderer.invoke('apps:context', exe),
    task: (exe, id) => ipcRenderer.invoke('apps:task', exe, id),
    launchExe: (exe) => ipcRenderer.invoke('apps:launchExe', exe),
    openRecent: (p) => ipcRenderer.invoke('apps:openRecent', p),
    pinExe: (exe) => ipcRenderer.invoke('apps:pinExe', exe),
    unpin: (p) => ipcRenderer.invoke('apps:unpin', p),
    set: (list) => ipcRenderer.invoke('apps:set', list),
    rename: (p, name) => ipcRenderer.invoke('apps:rename', p, name),
    pickIcon: (p) => ipcRenderer.invoke('apps:pickIcon', p),
    resetIcon: (p) => ipcRenderer.invoke('apps:resetIcon', p),
    openWith: (exe, files) => ipcRenderer.invoke('apps:openWith', exe, files),
    pinPaths: (paths) => ipcRenderer.invoke('apps:pinPaths', paths)
  },
  // Sürüklenen dosyanın diskteki yolu (Electron 32+ File.path yerine)
  filePath: (file) => { try { return webUtils.getPathForFile(file); } catch { return ''; } },
  windows: {
    onChanged: on('windows:changed'),
    list: () => ipcRenderer.invoke('windows:list'),
    activate: (hwnd, toggle = true) => ipcRenderer.invoke('windows:activate', hwnd, toggle),
    close: (hwnd) => ipcRenderer.invoke('windows:close', hwnd),
    thumbs: (hwnds) => ipcRenderer.invoke('windows:thumbs', hwnds)
  },
  pet: {
    config: () => ipcRenderer.invoke('pet:config'),
    onConfig: on('pet:config'),
    setIgnore: (v) => ipcRenderer.invoke('pet:setIgnore', v),
    move: (x, y) => ipcRenderer.invoke('pet:move', x, y),
    save: () => ipcRenderer.invoke('pet:save')
  },
  notify: (title, body) => ipcRenderer.invoke('notify', title, body),
  cmd: (c) => ipcRenderer.invoke('cmd:run', c),
  spot: {
    onOpen: on('spot:open'),
    query: (q) => ipcRenderer.invoke('spot:query', q),
    run: (id, reveal) => ipcRenderer.invoke('spot:run', id, !!reveal),
    hide: () => ipcRenderer.invoke('spot:hide')
  },
  stack: {
    list: () => ipcRenderer.invoke('stack:list'),
    open: (p) => ipcRenderer.invoke('stack:open', p),
    reveal: (p) => ipcRenderer.invoke('stack:reveal', p),
    openFolder: () => ipcRenderer.invoke('stack:openFolder'),
    pickFolder: () => ipcRenderer.invoke('stack:pickFolder'),
    drag: (p) => ipcRenderer.send('stack:drag', p),
    onChanged: on('stack:changed')
  },
  trash: {
    info: () => ipcRenderer.invoke('trash:info'),
    open: () => ipcRenderer.invoke('trash:open'),
    empty: () => ipcRenderer.invoke('trash:empty'),
    put: (paths) => ipcRenderer.invoke('trash:put', paths),
    onChanged: on('trash:changed')
  }
});
