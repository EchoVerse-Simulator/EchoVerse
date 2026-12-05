# Signing and distributing for free

You said you cannot pay and the project earns nothing. Good news: everything below is free. Terms change, so check each linked page.

## Android
- **The signing key is free.** You create it yourself on your computer with one command (`keytool`, included with Java). Nobody sells it. **Back it up in two safe places and never share or upload it**: if you lose it you can never update the app for existing users.
  `keytool -genkeypair -v -keystore echoverse-release.jks -alias echoverse -keyalg RSA -keysize 2048 -validity 10000`
- **Distribution, free options:**
  1. **GitHub Releases:** upload the signed APK and its SHA-256 checksum. Users download and install it ("allow install from this source"). Free, immediate.
  2. **F-Droid** (free app store for free software): it builds from your public source code and signs the app; it only accepts free-software apps whose assets also have valid free licences. Read its policy first: https://f-droid.org/docs/Inclusion_Policy/. This is a good long-term home once the app has real content.
  3. **Google Play** charges a one-time registration fee, so it is not part of the free plan.

## Windows
- **Unsigned is allowed but users will see a "Windows protected your PC" (SmartScreen) warning.** They can choose "More info → Run anyway". Publish SHA-256 checksums and say plainly in the download page that the warning is expected for an unsigned free app.
- **Free signing routes:**
  1. **Microsoft Store:** Microsoft made registration free for individual developers (announced September 2025): https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/. Apps in the Store are signed by Microsoft. It needs identity verification and an MSIX/appx package; electron-builder can produce one (not configured yet).
  2. **SignPath Foundation:** free code signing for open-source projects that meet its conditions (public repository, an open-source licence, automated builds, a project reputation). It can say no to very new projects, so apply after the first public release. https://signpath.org/
- Until one of these is in place, the unsigned installer with checksums is the honest, free choice.

## Recommended order for you
1. Publish the code on GitHub under an open-source licence (the app code and the content have different licences: keep content in its own folder with its own licence file).
2. Release an **unsigned Windows installer** and a **signed Android APK** on GitHub Releases, with checksums.
3. Apply to **SignPath Foundation** and/or the **Microsoft Store**, and to **F-Droid**, once real content exists.
