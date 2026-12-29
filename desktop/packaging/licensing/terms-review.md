# Windows distribution terms for publisher review

**Internal draft.** The following text is proposed for review against the [Windows SDK terms, section 2(a)](https://aka.ms/WinSDKLicenseURL) and the actual Steam distribution and customer agreements. It has not been accepted, added to a store or imposed on customers.

## Proposed component-specific wording

> MappoStudio includes a Microsoft Direct3D shader compiler, d3dcompiler_47.dll, for use with this application on Windows. Keep the component with the application and retain its copyright, trademark and patent notices. You may use it as part of MappoStudio. This permission grants no separate right to distribute, modify, rent, lend, host or sublicense the Microsoft component, or to reverse engineer, decompile or disassemble it, except as permitted by applicable law or a separate applicable license. Microsoft does not endorse MappoStudio.
>
> These restrictions apply only to that Microsoft component. They do not restrict separate rights in other components. In particular, you may modify the application for your own use and reverse engineer it to debug modifications as permitted under the GNU Lesser General Public License. You may use a compatible modified FFmpeg library. The included third-party notices identify the relevant licenses. Your rights to use finished maps are described in MAP-USAGE.txt.

## Publisher decisions

1. **SDK agreement.** Confirm the applicable licensing route and authority to accept it. If relying on the SDK grant, retain the accepted version and evidence of coverage, including indemnity. Reconcile any conflicts with platform terms. Do not assume that downloading a package or adding text constitutes acceptance.
2. **Distributor and customer terms.** Compare the accepted Steam agreement and proposed end-user agreement against the SDK obligations. Review how additional terms would be presented and accepted before use. Record the exact versions and evidence of acceptance. No agreement or consent screen has been activated.
3. **Copyright.** The owner supplied “Copyright © 2026 Jeremy Europe” for the Windows program and guide. Check visibility in the installed product. Contributor permissions, authority for CC0 material and publisher identity for contracting purposes require their own evidence.
4. **Codecs.** Review territories, channel and use with qualified counsel. The shipped Electron DLL includes H.264 and AAC. Electron's separate [Chromium build](https://raw.githubusercontent.com/electron/electron/v45.8.2/build/args/ffmpeg.gn) omits those FFmpeg decoders. Its exports matched statically. Test a change separately, refresh the source and license evidence and preserve the upstream archive checks. No alternative DLL is in this distribution.

Record the date, scope, reviewer, decision and private evidence location for each issue. Keep agreements outside the customer bundle. See the [Microsoft inventory](microsoft.md) and [FFmpeg source record](ffmpeg/README.md).
