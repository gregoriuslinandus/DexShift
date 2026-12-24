# DexShift

Copy your MangaDex follows and reading statuses between accounts with a local JSON backup. DexShift 1.2 runs in Tampermonkey.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) and enable userscripts in your browser.
2. Open [DexShift.user.js](./DexShift.user.js) and click **Raw**. Review the script and choose **Install**. If you see plain text, copy it into a new Tampermonkey script and save.
3. Refresh [MangaDex](https://mangadex.org/). Look for the panel near the top right or select **Open DexShift 1.2** in Tampermonkey.

## Transfer a library

1. Sign in to the source account. Click **Export Library** and check your Downloads folder for the JSON backup.
2. Sign out, sign in to the destination account and refresh the page.
3. Select **Import Library** and choose your backup. Leave **Copy missing reading statuses** checked to include statuses even for titles you don't follow.
4. Check the destination username and counts before confirming. Keep the tab open until the import finishes.
5. Refresh and verify your library. If interrupted, import the same backup again. Existing follows and statuses are skipped.

DexShift leaves the source account unchanged. It does not copy chapter history, ratings or custom lists. Each new follow and each missing status takes a separate request. Allow about 18 minutes per 1,000 changes, plus time for retries.
After you're done with the transfer, feel free to disable the script through Tampermonkey.

## Privacy

DexShift uses your signed-in MangaDex session to contact the MangaDex API. The backup contains your account ID, manga IDs, follows and reading statuses. Keep it private. Never attach backups, cookies, authentication headers or tokens to issue reports.

## Troubleshooting

If MangaDex asks for verification, refresh the site, complete any check and open your library before retrying. Changes to MangaDex authentication or API behavior may affect compatibility.

## Development
DexShift was developed using ChatGPT for code generation, with human-directed feature design, testing, and debugging.

Independent project, unaffiliated with MangaDex. See [MIT license](./LICENSE).
