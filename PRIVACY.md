# Privacy policy for No More YT translation

This policy covers version 1.0.0 of the independent desktop browser extension. The extension helps you see original video titles and hear original audio on www.youtube.com. You can turn either feature off in the extension popup. Both are on by default.

## What happens in your browser

The extension reads the current YouTube video ID, video links and titles on the page, and player metadata. It uses audio track information and detects player menu selections to choose the original track and respect manual changes. The popup checks the active tab for the extension’s status.

The browser stores your two on/off preferences locally until you change them or remove the extension. Video IDs and titles are cached in memory in the tab to avoid repeated requests. The cache holds up to 500 entries. Turning off Original titles clears that cache. Closing the tab discards its in-memory state. The extension does not save a persistent viewing history.

## When data goes to YouTube

With Original titles enabled, the extension may request titles from YouTube’s [oEmbed endpoint](https://www.youtube.com/oembed) for the current video and for visible video cards, including videos you have not played. Each request includes the video URL with its ID. These requests omit account cookies and the referring page. YouTube receives normal network information such as your IP address. [Google’s privacy policy](https://policies.google.com/privacy) describes how Google processes data.

Disabling Original titles stops these extra lookups. Original audio uses YouTube’s own player to select a track. YouTube’s normal playback and site requests continue independently of the extension.

## Limited use

The extension uses data only to provide the features above, in accordance with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use), including its Limited Use requirements. The developer receives no browsing data. The extension does not sell data, use it for advertising or analytics, or send it to any service other than YouTube.
