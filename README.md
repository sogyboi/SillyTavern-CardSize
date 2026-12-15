# SillyTavern Card Size

Sort your character library by actual card file size. The character list shows each size beside the name and the full library total above the page controls.

## Install

1. Open **Extensions → Install extension** in SillyTavern.
2. Paste `https://github.com/sogyboi/SillyTavern-CardSize` and install.
3. Reload SillyTavern. Open **Character Management** and select **Largest file first** or **Smallest file first** from the usual sorting menu.

## How it works

The extension asks your own server for each card's Content-Length with a HEAD request, up to four at once. It keeps measurements in memory and uses the built-in sort before pagination. Large collections may take a while to scan. Use **Rescan** after editing or replacing a file under the same name, or to retry failed measurements.

Sizes include the picture and embedded data. Chats, thumbnails, groups and separate assets are excluded. Filters do not change the library total. Missing measurements appear last in either file sort and are excluded from the measured subtotal. A proxy that blocks HEAD or strips Content-Length can prevent measurement.

Tested on SillyTavern 1.19.1 (82b64a4) in a mobile-sized Edge browser. No server plugin required. Switch to A-Z before uninstalling to reset the saved sort.
