# No More YT translation

Restore original video titles and play the original audio on desktop YouTube. The two features work independently and are on by default. Your menu language and subtitle preferences stay the same.

## Install

1. [Download the extension](https://github.com/auarteqa/No-More-YT-translation/archive/refs/heads/main.zip) and extract it to a permanent folder.
2. Open `chrome://extensions` in Chrome or `brave://extensions` in Brave.
3. Enable **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`.
4. Refresh any open YouTube tabs. Keep the folder where it is while the extension is installed.

Open the extension from the browser’s puzzle-piece menu to change either switch. To remove it, use **Remove** on the extensions page.

## What to expect

- **Original titles** uses the video's player metadata and YouTube's own oEmbed service for visible video cards. Switching it off restores YouTube's wording. Some restricted videos and new page layouts may keep a translated title.
- **Original audio** chooses the track marked original, including when YouTube has selected a creator-supplied dub. If you choose another track in the player's settings afterward, that choice stays for that video. Turning this option off leaves the playing track alone.
- A translated title or dubbed audio may appear briefly as YouTube loads. The extension leaves videos alone when it cannot identify a suitable track or title. It does not translate anything itself.
- Designed for www.youtube.com in a desktop tab. Embedded players on other sites, YouTube Music and the mobile apps are outside its scope. YouTube may change its player or layouts.

## Privacy

The extension stores the two switches locally. The title cache stays in memory in the tab. Title lookups send video IDs to www.youtube.com without account cookies or a referring page. No API key, analytics, external server, or build step is required.

See the [privacy policy](PRIVACY.md) for details on video ID lookups, local storage and controls.

This is an independent project. It is not affiliated with or endorsed by YouTube or Google.

## License

[MIT License](LICENSE) © 2026 auarteqa
