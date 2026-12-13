import { execSync, ExecSyncOptions } from 'child_process';

export const PACKAGES = ['ngx-formly-kendo-extras'];

export function exec(cmd: string, options: ExecSyncOptions = { stdio: 'inherit' }) {
  return execSync(cmd, options);
}
