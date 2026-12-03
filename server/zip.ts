import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosTime = ((hours & 0x1f) << 11) | ((minutes & 0x3f) << 5) | (seconds & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | ((month & 0x0f) << 5) | (day & 0x1f);
  return { dosTime, dosDate };
}

export interface ZipEntryInput {
  archivePath: string;
  data: Buffer;
  mtime?: Date;
}

export function createZipBuffer(entries: ZipEntryInput[]): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const cleanName = entry.archivePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const nameBuf = Buffer.from(cleanName, 'utf8');
    const compressed = zlib.deflateRawSync(entry.data);
    const crc = crc32(entry.data);
    const { dosTime, dosDate } = toDosDateTime(entry.mtime || new Date());

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // Version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // Deflate
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(entry.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, compressed);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // Deflate
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(entry.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDirBuf, eocd]);
}

const ALLOWED_ROOT_FILES = [
  '.env.example',
  '.gitignore',
  'package.json',
  'index.html',
  'metadata.json',
  'tsconfig.json',
  'vite.config.ts',
  'server.ts',
  'bun.lock',
];

const ALLOWED_ROOT_DIRS = ['src', 'server', 'db', 'docs', 'deploy', 'public'];

function isExcludedName(name: string): boolean {
  const lower = name.toLowerCase();
  if (lower === '.env.example') return false;
  if (
    lower === 'node_modules' ||
    lower === '.git' ||
    lower === 'dist' ||
    lower === 'data' ||
    lower === '.aistudio' ||
    lower === '.env' ||
    lower.startsWith('.env.')
  ) {
    return true;
  }
  return (
    lower.endsWith('.sqlite') ||
    lower.endsWith('.sqlite-wal') ||
    lower.endsWith('.sqlite-shm') ||
    lower.endsWith('.log') ||
    lower.endsWith('.key') ||
    lower.endsWith('.pem')
  );
}

function collectDirectoryEntries(rootDir: string, dirPath: string, entries: ZipEntryInput[]) {
  const resolvedDir = path.resolve(dirPath);
  if (!resolvedDir.startsWith(rootDir + path.sep)) return;

  const items = fs.readdirSync(resolvedDir, { withFileTypes: true });
  for (const item of items) {
    if (isExcludedName(item.name) || item.isSymbolicLink()) continue;
    const fullPath = path.resolve(resolvedDir, item.name);
    if (!fullPath.startsWith(rootDir + path.sep)) continue;

    if (item.isDirectory()) {
      collectDirectoryEntries(rootDir, fullPath, entries);
    } else if (item.isFile()) {
      const stat = fs.statSync(fullPath);
      if (stat.size > 15 * 1024 * 1024) continue; // Safety guard
      const rel = path.relative(rootDir, fullPath).replace(/\\/g, '/');
      entries.push({
        archivePath: `enterprise-crm/${rel}`,
        data: fs.readFileSync(fullPath),
        mtime: stat.mtime,
      });
    }
  }
}

export function buildDeploymentBundleZip(rootDir = process.cwd()): { buffer: Buffer; fileCount: number } {
  const normalizedRoot = path.resolve(rootDir);
  const entries: ZipEntryInput[] = [];

  for (const fileName of ALLOWED_ROOT_FILES) {
    if (isExcludedName(fileName)) continue;
    const fullPath = path.resolve(normalizedRoot, fileName);
    if (!fullPath.startsWith(normalizedRoot + path.sep)) continue;
    if (!fs.existsSync(fullPath)) continue;
    const stat = fs.lstatSync(fullPath);
    if (stat.isSymbolicLink() || !stat.isFile()) continue;
    entries.push({
      archivePath: `enterprise-crm/${fileName}`,
      data: fs.readFileSync(fullPath),
      mtime: stat.mtime,
    });
  }

  for (const dirName of ALLOWED_ROOT_DIRS) {
    const fullDir = path.resolve(normalizedRoot, dirName);
    if (!fullDir.startsWith(normalizedRoot + path.sep)) continue;
    if (!fs.existsSync(fullDir)) continue;
    const stat = fs.lstatSync(fullDir);
    if (stat.isSymbolicLink() || !stat.isDirectory()) continue;
    collectDirectoryEntries(normalizedRoot, fullDir, entries);
  }

  return {
    buffer: createZipBuffer(entries),
    fileCount: entries.length,
  };
}
