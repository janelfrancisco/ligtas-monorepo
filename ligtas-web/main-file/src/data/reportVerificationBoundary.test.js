import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

function sources(directory) {
  return readdirSync(directory).flatMap(name => {
    const file = join(directory, name);
    if (statSync(file).isDirectory()) return sources(file);
    return /\.(jsx?|tsx?|html)$/.test(name) && !/\.test\./.test(name) ? [file] : [];
  });
}

test('all Web production source including legacy report components lacks verification actions', () => {
  const forbidden = /Verify\s*(?:&|and|&amp;)\s*Group|Verify Report Only|Approve Report|Deny Report|Reject Report|\b(?:onApprove|onVerify|onDeny|approveReport|verifyReport|rejectReport|denyReport|verifiedBy)\s*[:=(]|\bstatus\s*:\s*['"]Verified['"]|\baction\s*:\s*['"]report_(?:verified|rejected)['"]/i;
  const files = [...sources(join(process.cwd(), 'src')), ...sources(join(process.cwd(), 'public'))];
  const found = files.filter(file => forbidden.test(readFileSync(file, 'utf8')));
  expect(found).toEqual([]);
});
