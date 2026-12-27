/**
 * Regenerates the screenshots and the demo GIF in docs/images from the running
 * playgrounds, so the pictures in the READMEs never drift from the real UI.
 *
 *   yarn dev            # in one terminal
 *   yarn docs:media     # in another
 *
 * Needs Google Chrome (driven through playwright-core, nothing is downloaded)
 * and ffmpeg on the PATH for the GIF.
 *
 * The GIF is built from one sharp screenshot per keystroke or click rather than
 * from a screen recording: every frame is pixel-exact, and the file stays small
 * because only a handful of frames are stored, each shown for as long as needed.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright-core';

const IMAGES = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'images');

const APPS = [
    { name: 'grid-column-responsiveness', port: 3001 },
    { name: 'grid-spacing', port: 3002 },
    { name: 'grid-alignment', port: 3003 },
    { name: 'table', port: 3004 },
];

// Hides the playground's heading and toolbar: the pictures show the editor and its JSON only
const BARE_PLAYGROUND = `
    main > :not(:last-child) { display: none !important; }
    main { padding: 16px !important; min-height: 0 !important; }
    main > :last-child { margin-top: 0 !important; }
    #demo-cursor {
        position: fixed; z-index: 9999; width: 22px; height: 22px; margin: -11px 0 0 -11px;
        border-radius: 50%; background: rgb(3 111 227 / 35%); border: 2px solid rgb(3 111 227 / 80%);
        pointer-events: none; display: none;
    }
`;

const open = async (page, port) => {
    try {
        await page.goto(`http://localhost:${port}/`);
    } catch {
        throw new Error(`Nothing is listening on port ${port}. Start the apps first: yarn dev`);
    }

    await page.getByRole('button', { name: 'Empty the field' }).waitFor();
};

const expandEditor = async (page) => {
    await page.locator('section[aria-label="Editor"] button[aria-expanded]').click();
    await page.waitForTimeout(600); // the accordion's opening animation
};

async function captureScreenshot(browser, { name, port }) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });

    await open(page, port);
    await page.getByRole('button', { name: /^Load:/ }).click();
    await expandEditor(page);
    await page.addStyleTag({ content: BARE_PLAYGROUND });
    await page.locator('main').screenshot({ path: join(IMAGES, `${name}.png`) });
    await page.close();
    console.log(`docs/images/${name}.png`);
}

async function captureTableDemo(browser) {
    // Wide enough for the playground to keep the editor and its JSON side by side
    const size = { width: 1180, height: 440 };
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 });
    const frames = mkdtempSync(join(tmpdir(), 'table-demo-'));
    const list = [];

    /** Stores the current screen as one frame, shown for `seconds`. */
    const frame = async (seconds) => {
        const file = join(frames, `${String(list.length).padStart(4, '0')}.png`);

        await page.screenshot({ path: file });
        list.push({ file, seconds });
    };

    const cursor = (x, y) =>
        page.evaluate(
            ([left, top]) => {
                const dot =
                    document.getElementById('demo-cursor') ?? document.body.appendChild(document.createElement('div'));

                dot.id = 'demo-cursor';
                dot.style.cssText = `display: block; left: ${left}px; top: ${top}px;`;
            },
            [x, y],
        );

    /** Shows the pointer on the target, clicks it, and shows the result. */
    const click = async (locator) => {
        const box = await locator.boundingBox();

        await cursor(box.x + box.width / 2, box.y + box.height / 2);
        await frame(0.45);
        await locator.click();
        await frame(0.5);
    };

    const type = async (label, text) => {
        await click(page.getByLabel(label, { exact: true }));

        for (const character of text) {
            await page.keyboard.type(character);
            await frame(0.09);
        }

        await frame(0.3);
    };

    try {
        await open(page, 3004);
        await page.getByRole('button', { name: 'Empty the field' }).click();
        await expandEditor(page);
        await page.addStyleTag({ content: BARE_PLAYGROUND });

        await frame(1);
        await click(page.getByRole('button', { name: 'Add row' }));
        await click(page.getByRole('button', { name: 'Add column' }));
        await type('Row 1, column 1', 'Plan');
        await type('Row 1, column 2', 'Price');
        await click(page.getByRole('button', { name: 'Add row' }));
        await type('Row 2, column 1', 'Starter');
        await type('Row 2, column 2', 'Free');
        await click(page.getByRole('button', { name: 'Duplicate row 2' }));
        await type('Row 3, column 1', ' Plus');
        await click(page.getByText('First row is a header'));
        await frame(2.5);

        // ffmpeg's concat format needs the last file listed twice for its duration to count
        const last = list.at(-1);
        const concat = [...list, last].map(({ file, seconds }) => `file '${file}'\nduration ${seconds}`).join('\n');

        writeFileSync(join(frames, 'frames.txt'), concat);
        execFileSync(
            'ffmpeg',
            [
                '-y',
                '-loglevel',
                'error',
                '-f',
                'concat',
                '-safe',
                '0',
                '-i',
                join(frames, 'frames.txt'),
                '-fps_mode',
                'vfr',
                // One palette for the whole clip, no dithering: flat UI colours stay flat
                '-vf',
                'split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
                '-loop',
                '0',
                join(IMAGES, 'table-demo.gif'),
            ],
            { stdio: 'inherit' },
        );
        console.log(`docs/images/table-demo.gif (${list.length} frames)`);
    } finally {
        rmSync(frames, { recursive: true, force: true });
        await page.close();
    }
}

mkdirSync(IMAGES, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });

try {
    for (const app of APPS) {
        await captureScreenshot(browser, app);
    }

    await captureTableDemo(browser);
} finally {
    await browser.close();
}
