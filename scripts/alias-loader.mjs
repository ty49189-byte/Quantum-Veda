import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const webappSrc = path.resolve('webapp/src');
const mockFirestorePath = path.resolve('scripts/mock-firestore.mjs');

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'firebase/firestore') {
    return nextResolve(pathToFileURL(mockFirestorePath).href, context);
  }

  if (specifier.startsWith('@/')) {
    const subPath = specifier.slice(2);
    let target = path.resolve(webappSrc, subPath);
    if (!fs.existsSync(target)) {
      if (fs.existsSync(target + '.ts')) target = target + '.ts';
      else if (fs.existsSync(target + '.tsx')) target = target + '.tsx';
      else if (fs.existsSync(target + '.js')) target = target + '.js';
    }
    return nextResolve(pathToFileURL(target).href, context);
  }

  return nextResolve(specifier, context);
}
