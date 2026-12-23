# Club setup

Two DJ players and a four channel mixer that run in a browser or as a Windows app.

**This is an alpha.** It works, but expect rough edges and changes.

- **Windows 11:** [download the installer](https://github.com/Syleris/club-setup/releases/latest/download/Club_Setup_Installer.exe) (about 110 MB), then follow the steps below.
- **iPad, Mac or any browser:** open https://syleris.github.io/club-setup/

Music files stay on your own device. Nothing is uploaded. Tracks you add are kept in the app's own storage, so your library, cue points, playlists and recordings are there next time.

**USB DJ controllers** work in the Windows app and in Chrome or Edge on a computer. Press **Controller**, choose **Set up controls**, click a control on the screen, then move the matching one on your controller. If you installed the Windows app before v0.09, run the newest installer once to turn this on.

## Install on Windows

1. Click [Club_Setup_Installer.exe](https://github.com/Syleris/club-setup/releases/latest/download/Club_Setup_Installer.exe). It saves to your Downloads folder.
2. If your browser says the file isn't commonly downloaded, open the **...** menu beside it, choose **Keep**, then **Show more** and **Keep anyway**.
3. Open the file. If you see "Windows protected your PC", click **More info**, then **Run anyway**. This appears because the app isn't signed with a paid certificate.
4. It installs by itself, opens, and leaves a **Club Setup** shortcut on your desktop.
5. Click **Load demo set** to try it right away, or **Add music** to use your own tracks.

If there is no **Run anyway** button, Smart App Control or a work computer's security is blocking it. Leave that turned on and use the browser version instead.

### Updates

You only install once. When a new version is out, the app offers it the next time you open it online. Click **Install**. Your cue points and settings are kept. You can also use **Updates > Check for updates** at any time.

### Remove it

Open Windows **Settings > Apps > Installed apps**, find **Club Setup**, and choose **Uninstall**.

This is an original project. It is not affiliated with or endorsed by any equipment manufacturer.

## Files

- `index.html` is the current web version.
- `decks/` holds each version of the deck.
- `latest.json` tells the Windows app which version is newest.
- `windows-app/` is the source of the Windows app.
