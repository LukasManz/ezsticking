---
title: Install, update and remove
nav_order: 2
---

# Install, update and remove

You copy six files into a folder, then switch the plugin on in MuseScore.

**Will it work for me?** EzSticking needs MuseScore Studio 4.7 or later. It was tested only with version 4.7.8 on macOS. Windows, Linux and other versions are untested. More in [Known limits](limits.md).

## Install

1. Open [the EzSticking page on GitHub](https://github.com/LukasManz/ezsticking). Click the green **Code** button, then **Download ZIP**.
2. Open the ZIP file to unpack it.
3. In MuseScore, open **Preferences → Folders** and look at **Plugins**. This is your plugins folder.
4. In that folder, make a new folder named `EzSticking`.
5. Copy these six files from the download into it. You do not need the rest.
   - `EzSticking.qml`
   - `Batch.js`
   - `Natural.js`
   - `Scan.js`
   - `Styles.js`
   - `Turbo.js`
6. In MuseScore, open **Home → Plugins** and click **Reload plugins**.
7. Under **Disabled**, click the **EzSticking** card, then **Enable**.

![The Plugins page in MuseScore with the EzSticking card open, showing the version, Edit shortcut, Remove and Enable](assets/images/enable-plugin.png){: width="700" }

To open it, go to a score and choose **Plugins → Composing/arranging tools → EzSticking**. Next: the [quick start](quick-start.md).

## EzSticking is not in the menu

Check these in order:

1. Look inside **Plugins → Composing/arranging tools**, not directly under **Plugins**.
2. Open **Plugins → Manage plugins…**. This is the same page as **Home → Plugins**. If EzSticking is under **Disabled**, click its card and then **Enable**.
3. If there is no EzSticking card, check that all six files are together in the `EzSticking` folder, inside the folder shown in **Preferences → Folders → Plugins**. Then click **Reload plugins**.

If the entry is there but nothing opens, MuseScore is probably showing its **Home** tab. Go to your score and look for the EzSticking window at the top left. If it is not there, choose EzSticking again. Choosing it twice does not open a second window.

## Update

1. Close the EzSticking window.
2. Download the ZIP file again, as in step 1 above.
3. Copy the same six files into your existing `EzSticking` folder and replace the old ones. Replace all six, and do not make a second folder.
4. In **Home → Plugins**, click **Reload plugins**.
5. Click the **EzSticking** card. It shows the version, which is 0.7.0 for these docs. The plugin stays enabled.

## Turn it off

In **Home → Plugins**, click the **EzSticking** card, then **Disable**. The files stay, and **Enable** brings it back.

## Remove

To uninstall EzSticking, remove it in MuseScore and delete its folder. Your stickings are safe. They are normal MuseScore text and stay in your scores without the plugin.

1. Close the EzSticking window.
2. In **Home → Plugins**, click the **EzSticking** card, then **Remove**. MuseScore does not ask you to confirm.
3. Delete the `EzSticking` folder from your plugins folder. **Remove** deletes only `EzSticking.qml` and leaves the other five files there.
