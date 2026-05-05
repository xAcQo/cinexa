import { ChildProcess, spawn } from 'child_process'
import * as net from 'net'
import * as path from 'path'
import { app } from 'electron'

const IPC_PIPE = '\\\\.\\pipe\\mpv-iptv-ipc'

let mpvProcess: ChildProcess | null = null
let ipcClient: net.Socket | null = null
let currentWid: string | null = null
let pendingUrl: string | null = null

function getMpvPath(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'mpv', 'mpv.exe')
  }
  return path.join(app.getAppPath(), 'resources', 'mpv', 'mpv.exe')
}

function connectIpc(onReady: () => void): void {
  const client = new net.Socket()

  const tryConnect = (): void => {
    client.connect(IPC_PIPE, () => {
      ipcClient = client
      onReady()
    })
  }

  client.on('error', () => {
    setTimeout(tryConnect, 200)
  })

  client.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean)
    for (const line of lines) {
      try {
        JSON.parse(line) // handle events if needed
      } catch {
        // ignore
      }
    }
  })

  client.on('close', () => {
    ipcClient = null
  })

  setTimeout(tryConnect, 500)
}

function sendCommand(args: unknown[]): void {
  if (!ipcClient) return
  const cmd = JSON.stringify({ command: args }) + '\n'
  ipcClient.write(cmd)
}

export function startMpv(wid: string): void {
  currentWid = wid

  if (mpvProcess) {
    mpvProcess.kill()
    mpvProcess = null
    ipcClient = null
  }

  const mpvPath = getMpvPath()
  const args = [
    `--wid=${wid}`,
    '--no-border',
    '--no-osc',
    '--keep-open=yes',
    '--idle=yes',
    `--input-ipc-server=${IPC_PIPE}`,
    '--no-terminal'
  ]

  mpvProcess = spawn(mpvPath, args, { detached: false })

  mpvProcess.on('error', (err) => {
    console.error('mpv error:', err)
  })

  mpvProcess.on('exit', () => {
    mpvProcess = null
    ipcClient = null
  })

  connectIpc(() => {
    if (pendingUrl) {
      sendCommand(['loadfile', pendingUrl])
      pendingUrl = null
    }
  })
}

export function playUrl(url: string): void {
  if (!ipcClient) {
    pendingUrl = url
    return
  }
  sendCommand(['loadfile', url])
}

export function pauseToggle(): void {
  sendCommand(['cycle', 'pause'])
}

export function setVolume(vol: number): void {
  sendCommand(['set_property', 'volume', vol])
}

export function stopMpv(): void {
  if (mpvProcess) {
    mpvProcess.kill()
    mpvProcess = null
  }
  ipcClient = null
}

export function isRunning(): boolean {
  return mpvProcess !== null
}
