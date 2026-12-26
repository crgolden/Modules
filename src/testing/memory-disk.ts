import { dirname, basename } from 'node:path';
import type { Disk } from '../disk';

export class MemoryDisk implements Disk {
  private readonly files = new Map<string, string>();
  private readonly directories = new Set<string>();
  private readonly links = new Map<string, string>();

  addDirectory(path: string): void {
    for (let current = path; !this.directories.has(current); current = dirname(current)) {
      this.directories.add(current);
    }
  }

  addFile(path: string, text: string): void {
    this.addDirectory(dirname(path));
    this.files.set(path, text);
  }

  addLink(path: string, target: string): void {
    this.links.set(path, target);
  }

  exists(path: string): boolean {
    return this.files.has(path) || this.isDirectory(path);
  }

  isDirectory(path: string): boolean {
    return this.directories.has(path);
  }

  entriesOf(directory: string): string[] {
    return [...this.directories, ...this.files.keys()]
      .filter((path) => path !== directory && dirname(path) === directory)
      .map((path) => basename(path));
  }

  readText(path: string): string {
    const text = this.files.get(path);
    if (text === undefined) {
      throw new Error(`${path} is not a file on this disk.`);
    }
    return text;
  }

  realPath(path: string): string {
    return this.links.get(path) ?? path;
  }
}
