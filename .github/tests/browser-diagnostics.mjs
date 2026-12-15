// Routine PR runs retain assertions but omit successful visual artifacts.
// Manual and local reviews retain the original full visual output.
import fs from 'node:fs/promises';
import path from 'node:path';

export const visualArtifacts = (env = process.env) => env.BROWSER_VISUAL_ARTIFACTS !== '0';

// Diagnostics are best-effort: a failed capture must not replace the test error.
export async function captureFailure(page, directory, name) {
  try {
    if (!page || page.isClosed()) return false;
    await fs.mkdir(directory, {recursive:true});
    await page.screenshot({path:path.join(directory,name+'.png'),animations:'disabled',fullPage:false,timeout:5000});
    return true;
  } catch (error) {
    console.warn('Unable to capture failure screenshot:', error.message);
    return false;
  }
}

export async function captureOpenPages(browser, directory, prefix) {
  if (!browser) return;
  try {
    let n = 0;
    for (const context of browser.contexts()) {
      for (const page of context.pages()) {
        await captureFailure(page,directory,prefix+'-failure-'+(++n));
      }
    }
  } catch (error) {
    console.warn('Unable to collect browser diagnostics:', error.message);
  }
}
