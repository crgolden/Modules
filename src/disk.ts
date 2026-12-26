export interface Disk {
  exists(path: string): boolean;
  isDirectory(path: string): boolean;
  entriesOf(directory: string): string[];
  readText(path: string): string;
  realPath(path: string): string;
}
