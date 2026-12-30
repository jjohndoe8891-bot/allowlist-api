#!/bin/bash
# Run by xtest on each system: install with Node 24 and Yarn 1.22.22, then the named tests, then the whole suite (its result is shown only).
N="npx --yes -p node@24 -p yarn@1.22.22"
$N yarn install --frozen-lockfile --ignore-scripts --registry=https://registry.npmjs.org/ --silent || exit 9
$N node --version
$N node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --verbose $1; R=$?
$N node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --silent
exit $R
