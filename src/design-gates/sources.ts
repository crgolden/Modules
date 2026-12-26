import { join, relative } from 'node:path';

import type { Disk } from '../disk';
import { nodeDisk } from '../disk.io';
import type { SourceFile } from './utilities';

export interface DesignSourceRoots {
  readonly repoRoot: string;
  readonly sourceRoot: string;
  readonly builtRoot: string;
  readonly packageRoots?: readonly string[];
}

export interface DesignSources {
  readonly builtStylesheets: readonly SourceFile[];
  readonly templates: readonly SourceFile[];
  readonly hostSources: readonly SourceFile[];
}

const SKIPPED_DIRECTORIES: ReadonlySet<string> = new Set(['node_modules', '.angular']);
const UNIT_SPEC = /\.(?:spec|test)\.ts$/;
const COMPILED_SCRIPT_EXTENSION = '.js';
const STYLESHEET_EXTENSION = '.css';
const TEMPLATE_EXTENSION = '.html';
const HOST_SOURCE_EXTENSION = '.ts';

function filesUnder(disk: Disk, directory: string, keep: (path: string) => boolean): string[] {
  if (!disk.exists(directory)) return [];
  return disk.entriesOf(directory).flatMap((entry) => {
    const full = join(directory, entry);
    if (disk.isDirectory(full)) return SKIPPED_DIRECTORIES.has(entry) ? [] : filesUnder(disk, full, keep);
    return keep(full) ? [full] : [];
  });
}

export function readWithLineFeeds(disk: Disk, path: string): string {
  return disk.readText(path).replaceAll('\r\n', '\n');
}

function read(disk: Disk, repoRoot: string, paths: readonly string[]): SourceFile[] {
  return paths.map((path) => ({
    path: relative(repoRoot, path).replaceAll('\\', '/'),
    text: readWithLineFeeds(disk, path),
  }));
}

export function collectDesignSources(roots: DesignSourceRoots, disk: Disk = nodeDisk): DesignSources {
  const packageScripts = (roots.packageRoots ?? []).flatMap((root) => filesUnder(disk, root, (path) => path.endsWith(COMPILED_SCRIPT_EXTENSION)));
  return {
    builtStylesheets: read(disk, roots.repoRoot, filesUnder(disk, roots.builtRoot, (path) => path.endsWith(STYLESHEET_EXTENSION))),
    templates: read(disk, roots.repoRoot, filesUnder(disk, roots.sourceRoot, (path) => path.endsWith(TEMPLATE_EXTENSION))),
    hostSources: read(disk, roots.repoRoot, [
      ...filesUnder(disk, roots.sourceRoot, (path) => path.endsWith(HOST_SOURCE_EXTENSION) && !UNIT_SPEC.test(path)),
      ...packageScripts,
    ]),
  };
}
