#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use tauri::{WebviewUrl, WebviewWindowBuilder};

fn main() -> tauri::Result<()> {
    // The trial is portable and uses its own WebView data. Never consult the
    // Electron profile, modify OS file associations or replace installed files.
    let mode = match std::env::args().nth(1).as_deref() {
        Some("--rust") => "rust",
        Some("--fallback") => "fallback",
        _ => "js",
    };
    tauri::Builder::default()
        .setup(move |app| {
            let folder = std::env::current_exe()?.with_file_name("rox-webview");
            // The automated check opens this exact binary with its own profile
            // and an invisible window. Normal starts always show the editor.
            let hidden = std::env::var("ROX_LAB_HIDDEN").as_deref() == Ok("1");
            let path = PathBuf::from(format!("index.html#rox={mode}"));
            WebviewWindowBuilder::new(app, "editor", WebviewUrl::App(path))
                .title(format!("MappoStudio · ROX Lab ({mode})"))
                .visible(!hidden)
                .focused(!hidden)
                .data_directory(folder)
                .disable_drag_drop_handler()
                .inner_size(1366., 800.)
                .min_inner_size(900., 620.)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
}
