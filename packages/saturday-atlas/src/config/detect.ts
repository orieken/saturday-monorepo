import { callsTestExtend } from '../scan/dependencies';
import { collectDeclaredClasses, extendsChainOf } from '../scan/class-index';
import { SourceFile } from '../scan/source-files';
import { PresetName, saturdayBaseClassNames } from './presets';

export interface Detection {
  preset: PresetName;
  reason: string;
}

/**
 * Chooses a preset with no config file and no `--preset` flag: `saturday` when a class extends a
 * Saturday base class; else `playwright-fixtures` when a file calls `test.extend`; else
 * `page-object` when a class name ends in `Page`; else `saturday`. Reuses the saturday preset's
 * own extends-rules and dependencies.ts's `test.extend` detector, rather than a second copy of
 * either — detection and resolution must never silently diverge.
 */
export function detectPreset(files: SourceFile[]): Detection {
  const classes = collectDeclaredClasses(files);
  const byName = new Map(classes.map((declared) => [declared.name, declared]));
  const baseClassNames = new Set(saturdayBaseClassNames());
  const saturdayClasses = classes.filter((declared) => extendsChainOf(declared.name, byName).some((name) => baseClassNames.has(name)));
  if (saturdayClasses.length > 0) {
    return { preset: 'saturday', reason: `${saturdayClasses.length} class(es) extend a Saturday base class` };
  }
  const fixtureFiles = files.filter(callsTestExtend);
  if (fixtureFiles.length > 0) {
    return { preset: 'playwright-fixtures', reason: `${fixtureFiles.length} file(s) call test.extend` };
  }
  const pageClasses = classes.filter((declared) => declared.name.endsWith('Page'));
  if (pageClasses.length > 0) {
    return { preset: 'page-object', reason: `${pageClasses.length} classes named *Page` };
  }
  return { preset: 'saturday', reason: 'default' };
}
