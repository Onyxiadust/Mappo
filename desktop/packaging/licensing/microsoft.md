# Microsoft runtime distribution review for Windows x64

**Hold public distribution.** The legacy shader compiler matches a Microsoft redistributable. Confirm the publisher's SDK rights, copyright display and distribution terms. The RST-16C package includes the separate notices for Dawn’s compiler. See the [internal terms draft](terms-review.md) for outstanding decisions.

## What ships

Five DLLs in the Windows ZIP match the [pinned Electron 45.8.2 archive](../runtime.cjs) byte for byte. The sixth, `ffmpeg.dll`, matches the [separate Chromium FFmpeg archive](../ffmpeg.json). Two have Microsoft company information in their Windows version resources.

| File | Version and description | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `d3dcompiler_47.dll` | 10.0.28000.2270, Direct3D HLSL Compiler for Redistribution | 4,753,864 | `f5c95e919b4ffa1ac71049cd45b9f986d2965e6888395ca2806337985334fa56` |
| `dxcompiler.dll` | 1.9.2609.0, DirectX Compiler - Google Dawn Custom Build | 25,784,320 | `c1a1c8f26b93f7ad453c7b3ffbdf9ebb48c6f695f0665095f41eb502eaa7147e` |

The remaining DLLs are `electron_wer.dll`, `ffmpeg.dll`, `vk_swiftshader.dll` and `vulkan-1.dll`. The package contains no separate `dxil.dll`, Visual C++ runtime DLLs or VC redistributable installer. Do not add these based on SDK file lists alone. Recheck if prerequisites or depot contents change. This inventory covers separately shipped files. Embedded code and Windows components loaded from the OS need different evidence.

## Legacy compiler under Windows SDK terms

The official [Microsoft.Windows.SDK.CPP 10.0.28000.2270](https://www.nuget.org/packages/Microsoft.Windows.SDK.CPP/10.0.28000.2270) [NuGet archive](https://api.nuget.org/v3-flatcontainer/microsoft.windows.sdk.cpp/10.0.28000.2270/microsoft.windows.sdk.cpp.10.0.28000.2270.nupkg) had SHA-256 `0a4887a64d1b17128f9ffd80032f20debabf943f34eea927aac00cc46cb32879`. Hashing the decompressed `c/Redist/D3D/x64/d3dcompiler_47.dll` produced the exact digest above. The same SDK's `c/bin/10.0.28000.0/x64` copy differs. Keep the verified DLL unchanged beside the executable as [Microsoft describes](https://learn.microsoft.com/en-us/windows/win32/directx-sdk--august-2009-). Never install it into a system directory.

The package manifest requires license acceptance and points to the [Windows SDK license](https://aka.ms/WinSDKLicenseURL). The [reviewed RTF](https://download.microsoft.com/download/0/F/F/0FF2B061-47DD-4F55-89B6-FD1D8C44F14D/sdk_license.rtf) had SHA-256 `dd07eb178e00c6bba4148457fc00ff77cd4887eb521d504186fe59c9ec8bbe62`. Section 2(a) references Microsoft's [redistribution list](https://learn.microsoft.com/en-us/legal/windows-sdk/redist), which includes this x64 Redist path. This supports Windows app-local distribution through distributors subject to the applicable license. The hash comparison establishes file identity only.

Before public distribution under these terms, the publisher should record the following evidence.

1. Confirm the publishing entity holds the applicable SDK license and accepts the obligations, including defense and indemnity. Retain the applicable terms and evidence of acceptance.
2. The owner confirmed “Copyright © 2026 Jeremy Europe”. The executable's LegalCopyright field and START-HERE.txt display it. Confirm installed visibility and legal sufficiency separately.
3. Verify that the Steam distributor agreement and accepted end-user terms protect the SDK code at least as strongly as required. Obtain review of any gaps, including how acceptance is recorded. A text notice alone cannot demonstrate assent. Scope terms to respect the separate [FFmpeg obligations](ffmpeg.md).
4. Keep the unmodified binary with the Windows editor, which supplies substantial independent functionality. Preserve attribution and other proprietary notices, avoid implying Microsoft endorsement and respect the platform and licensing restrictions in section 2(a). Reassess before changing targets, installers or distribution channels.

## Dawn's DirectX Shader Compiler

[Electron's dependency file](https://raw.githubusercontent.com/electron/electron/v45.8.2/DEPS) pins Chromium 156.0.8078.159. [Chromium](https://raw.githubusercontent.com/chromium/chromium/156.0.8078.159/DEPS) pins Dawn `6987b361e971a3bb1af25b2c6580192ad5944204`. [Dawn's DEPS](https://dawn.googlesource.com/dawn/+/6987b361e971a3bb1af25b2c6580192ad5944204/DEPS) selects DirectXShaderCompiler `f869e9f3ec345874890bd724d6ecb518a8a522cb`. Use that checkout for review. The [metadata file](https://dawn.googlesource.com/dawn/+/6987b361e971a3bb1af25b2c6580192ad5944204/third_party/directx-shader-compiler/README.chromium) lists a different revision. [Dawn's build rules](https://dawn.googlesource.com/dawn/+/6987b361e971a3bb1af25b2c6580192ad5944204/third_party/directx-shader-compiler/BUILD.gn) include Clang and regex sources. The DLL contains Dawn source paths. These are build-input and version checks. No reproducible rebuild was performed. The SDK redistribution list also names a stock `dxcompiler.dll`, but its unmodified-file grant cannot establish coverage of this custom build.

The [compiler README](https://chromium.googlesource.com/external/github.com/microsoft/DirectXShaderCompiler/+/f869e9f3ec345874890bd724d6ecb518a8a522cb/README.md) points to two files.

- [LICENSE.TXT](https://chromium.googlesource.com/external/github.com/microsoft/DirectXShaderCompiler/+/f869e9f3ec345874890bd724d6ecb518a8a522cb/LICENSE.TXT) matches the packaged `DirectX-Shader-Compiler` entry after decoding HTML, normalizing line endings and trimming outer whitespace. Keep `LICENSES.chromium.html` intact. The Illinois/NCSA terms require binary distributions to retain the copyright, conditions and disclaimers in accompanying materials and restrict endorsements.
- [ThirdPartyNotices.txt](https://chromium.googlesource.com/external/github.com/microsoft/DirectXShaderCompiler/+/f869e9f3ec345874890bd724d6ecb518a8a522cb/ThirdPartyNotices.txt) includes additional notices, including the 2007–2015 Clang copyright and eXtensible Systems attribution. Neither appeared verbatim in the packaged Chromium credits. The exact set retained by the linker has yet to be proven.

**Implemented in RST-16C.** Windows packages include the complete upstream [DXC-ThirdPartyNotices.txt](../../DXC-ThirdPartyNotices.txt). The notice index points to it and the Windows package verifier checks its digest. Repeat the check against the final Steam depot. The [base64 source](https://chromium.googlesource.com/external/github.com/microsoft/DirectXShaderCompiler/+/f869e9f3ec345874890bd724d6ecb518a8a522cb/ThirdPartyNotices.txt?format=TEXT) decodes to 11,256 bytes with SHA-256 `19512a5d0a015ef16d167272c164da49a604614a786206212a80ad486ed0be6d`. Preserve those bytes. Review the final notices against the selected build inputs and repeat the review when the runtime changes.
