import * as fs from 'fs';
import { PACKAGES, exec } from './util';

const mainPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const distDir = 'dist/@luizfbicalho';

// cleanup
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const name of PACKAGES) {
  // build package
  exec(`ng build --configuration production @luizfbicalho/${name}`);

  const pkgDir = `${distDir}/${name}`;
  fs.copyFileSync('README.md', `${pkgDir}/README.md`);

  // update `FORMLY-VERSION` in package.json for all sub-packages
  const pkgPath = `${pkgDir}/package.json`;
  const pkgJson = {
    ...JSON.parse(fs.readFileSync(pkgPath, 'utf8')),
    version: mainPkg.version,
    homepage: mainPkg.homepage,
    description: mainPkg.description,
    repository: mainPkg.repository,
    bugs: mainPkg.bugs,
  };

  //if (pkgJson.peerDependencies && pkgJson.peerDependencies['@ngx-formly/core']) {
  //  pkgJson.peerDependencies['@ngx-formly/core'] = mainPkg.version;
  //}

  fs.writeFileSync(pkgPath, JSON.stringify(pkgJson, null, 2));
}
